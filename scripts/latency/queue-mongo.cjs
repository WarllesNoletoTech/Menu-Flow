#!/usr/bin/env node
'use strict';

// Native worker timers + real, isolated MongoDB. AI and Meta are deterministic
// doubles. This measures scheduling, persistence and grouping, not live APIs.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { randomUUID, createHash } = require('node:crypto');
const { performance } = require('node:perf_hooks');
const mongoose = require('mongoose');
const args = Object.fromEntries(process.argv.slice(2).reduce((pairs, arg, index, all) => {
  if (arg.startsWith('--')) pairs.push([arg.slice(2), all[index + 1]]);
  return pairs;
}, []));
const dist = path.resolve(args.dist || 'Menu-Flow-backend/dist');
const tenantSlots = Number(args['tenant-slots'] ?? 3);
assert.ok(Number.isInteger(tenantSlots) && tenantSlots >= 1 && tenantSlots <= 12, 'Choose 1 to 12 tenant slots.');
const common = require(path.join(dist, 'common/schemas'));
const schemas = require(path.join(dist, 'whatsapp/whatsapp.schemas'));
const { WhatsappService } = require(path.join(dist, 'whatsapp/whatsapp.service'));
const { encryptToken } = require(path.join(dist, 'whatsapp/whatsapp.logic'));
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const rounded = value => Math.round(value * 100) / 100;
async function waitFor(predicate, label, timeout = 15000) {
  const until = performance.now() + timeout;
  while (!await predicate()) {
    if (performance.now() >= until) throw Error('Timed out: ' + label);
    await pause(10); // Observe only: never call tick or change application timers.
  }
}

Object.assign(process.env, {
  WHATSAPP_APP_SECRET: 'isolated-benchmark', WHATSAPP_VERIFY_TOKEN: 'isolated-benchmark',
  WHATSAPP_ENCRYPTION_KEY: 'ab'.repeat(32), WHATSAPP_GRAPH_VERSION: 'v25.0',
  WHATSAPP_PUBLIC_MENU_URL: 'https://example.test', WHATSAPP_AI_QUEUE_V2: 'true',
  WHATSAPP_QUEUE_TENANTS: String(tenantSlots), WHATSAPP_QUEUE_CONVERSATIONS: '4',
  WHATSAPP_AI_BURST_MS: '1800', WHATSAPP_AI_FIRST: 'true',
});
global.fetch = async () => { throw Error('External HTTP is disabled in this benchmark.'); };

async function fixture(options = {}) {
  const uri = process.env.WHATSAPP_TEST_MONGODB_URI;
  assert.match(uri || '', /^mongodb:\/\/127\.0\.0\.1:\d+\//, 'Use the local MongoDB wrapper.');
  const db = await mongoose.createConnection(uri, {
    dbName: 'mf_latency_' + randomUUID().replaceAll('-', ''), monitorCommands: true,
    serverSelectionTimeoutMS: 5000,
  }).asPromise();
  const models = Object.fromEntries(['Restaurant', 'RestaurantSettings', 'Order'].map(name => [name, db.model(name, common[name + 'Schema'])]));
  for (const name of ['WhatsappConnection', 'WhatsappConversation', 'WhatsappMessage']) models[name] = db.model(name, schemas[name + 'Schema']);
  await Promise.all(Object.values(models).map(model => model.init()));
  const { Restaurant, RestaurantSettings, Order, WhatsappConnection: Connections,
    WhatsappConversation: Chats, WhatsappMessage: Messages } = models;
  const now = new Date();
  const store = await Restaurant.create({ name: 'Synthetic latency store', slug: randomUUID(), open: true });
  const phoneNumberId = '100000000000001';
  await RestaurantSettings.create({ restaurantId: store._id, deliveryEnabled: true, pickupEnabled: true });
  await Connections.create({ restaurantId: store._id, phoneNumberId, enabled: true, verifiedAt: now,
    encryptedToken: encryptToken('synthetic-token', process.env.WHATSAPP_ENCRYPTION_KEY) });
  const state = { calls: [], sends: [], warnings: [], active: new Set(), peak: 0, duplicateExecution: 0,
    commands: {}, commandMs: 0, receipts: new Map(), slowFinishedAt: null, count: 0 };
  db.getClient().on('commandSucceeded', event => {
    state.commands[event.commandName] = (state.commands[event.commandName] || 0) + 1;
    state.commandMs += event.duration;
  });
  const ai = {
    enabled: async () => true, linkedOrders: async () => [],
    expectsNumber: async () => false, expectsConfirmation: async () => false,
    confirmationPromptKey: async () => undefined, recoverInterruptedOrder: async () => null,
    track: async () => 'Synthetic status.',
    async respond(c, message) {
      const cid = String(c._id), start = performance.now();
      if (state.active.has(cid)) state.duplicateExecution++;
      state.active.add(cid); state.peak = Math.max(state.peak, state.active.size);
      const call = { key: message.key, restaurant: String(c.restaurantId), phone: c.customerPhone, text: message.text, start, end: null };
      state.calls.push(call);
      try {
        await pause(message.text.includes('slow?') ? options.slowMs || 5000 : options.fastMs || 25);
        assert.equal(String(c.restaurantId), String(message.restaurantId));
        return { text: 'Synthetic reply: ' + message.text, source: 'RULE' };
      } finally {
        call.end = performance.now(); state.active.delete(cid);
        if (message.text.includes('slow?')) state.slowFinishedAt = call.end;
      }
    },
  };
  const service = new WhatsappService(Connections, Chats, Messages, Restaurant, RestaurantSettings, ai, Order);
  service.nextSessionSweep = Date.now() + 3600000; // Explicitly exclude housekeeping.
  service.logger = { warn: text => state.warnings.push(text), error: text => state.warnings.push(text), log() {} };
  service.graph = async (route, token, body) => {
    assert.ok(route.endsWith('/messages')); assert.equal(token, 'synthetic-token');
    await pause(10);
    state.sends.push({ sender: route.split('/')[0], phone: body.to, text: body.text?.body, at: performance.now() });
    return { messages: [{ id: 'synthetic-' + state.sends.length }] };
  };
  const phone = index => String(5594000000000 + index);
  async function receive(index, text, id = 'input-' + (++state.count)) {
    const at = performance.now();
    state.receipts.set(id, at);
    await service.receive({ object: 'whatsapp_business_account', entry: [{ changes: [{ field: 'messages', value: {
      metadata: { phone_number_id: phoneNumberId }, messages: [{ from: phone(index), id,
        timestamp: String(Math.floor(Date.now() / 1000)), type: 'text', text: { body: text } }],
    } }] }] });
    return at;
  }
  async function start() { await service.onModuleInit(); service.wakeQueue(); }
  async function drain() {
    await waitFor(async () => !await Messages.exists({ restaurantId: store._id, status: { $in: ['pending', 'sending'] } }), 'queue drain', 20000);
  }
  async function integrity() {
    const rows = await Messages.find({ restaurantId: store._id }).select('direction status key').lean();
    return {
      incoming: rows.filter(row => row.direction === 'IN').length,
      outgoing: rows.filter(row => row.direction === 'OUT').length,
      pending: rows.filter(row => ['pending', 'sending'].includes(row.status)).length,
      failedOrUnknown: rows.filter(row => ['failed', 'unknown'].includes(row.status)).length,
      duplicateExecution: state.duplicateExecution,
      duplicateKeys: rows.length - new Set(rows.map(row => row.key)).size,
      maxConcurrentConversations: state.peak,
    };
  }
  return { service, state, store, models, phone, receive, start, drain, integrity,
    async close() { await service.onModuleDestroy(); await db.dropDatabase(); await db.close(); } };
}

async function run(name, body) {
  const f = await fixture();
  const start = performance.now();
  try {
    const result = await body(f);
    await f.drain();
    const integrity = await f.integrity();
    assert.equal(integrity.pending, 0); assert.equal(integrity.failedOrUnknown, 0);
    assert.equal(integrity.duplicateExecution, 0); assert.equal(integrity.duplicateKeys, 0);
    assert.ok(integrity.maxConcurrentConversations <= 4);
    return { name, ...result, elapsedMs: rounded(performance.now() - start), integrity,
      mongo: { commands: f.state.commands, commandDurationSumMs: rounded(f.state.commandMs) },
      warnings: f.state.warnings.length };
  } finally { await f.close(); }
}

async function main() {
  const report = { label: args.label || 'current', node: process.version, generatedAt: new Date().toISOString(),
    serviceSha256: createHash('sha256').update(fs.readFileSync(path.join(dist, 'whatsapp/whatsapp.service.js'))).digest('hex'),
    configuration: { tenants: tenantSlots, conversationsPerTenant: 4, burstMs: 1800, slowAiMs: 5000, fastAiMs: 25, metaMs: 10, scheduler: 'native wake + 2000ms interval' },
    limitations: [
      'MongoDB is real and local, in a disposable replica set; remote network and production load are not measured.',
      'AI respond and Meta transport are injected doubles; no real model calls or WhatsApp sends occur.',
      'The real receive, scheduling, leases, turn journal, grouping and outbox are exercised.',
      'Session maintenance is deferred to isolate scheduling. Command duration sum is not wall time.',
      'Each scenario is one controlled sample, not a production percentile or a capacity estimate.',
    ], results: [] };
  const save = row => {
    report.results.push(row); console.log(JSON.stringify(row));
    if (args.out) { fs.mkdirSync(path.dirname(path.resolve(args.out)), { recursive: true }); fs.writeFileSync(args.out, JSON.stringify(report, null, 2) + '\n'); }
  };
  save(await run('late-arrival-same-store', async f => {
    await f.receive(0, 'slow?'); await f.receive(1, 'initial-fast?'); await f.start();
    await waitFor(() => f.state.sends.some(row => row.phone === f.phone(1)), 'initial fast reply');
    const at = await f.receive(2, 'late-fast?');
    await waitFor(() => f.state.sends.some(row => row.phone === f.phone(2)), 'late reply');
    const sent = f.state.sends.find(row => row.phone === f.phone(2));
    return { lateReplyMs: rounded(sent.at - at), repliedBeforeSlow: f.state.slowFinishedAt == null || sent.at < f.state.slowFinishedAt };
  }));
  save(await run('follow-up-same-store', async f => {
    await f.receive(0, 'slow?'); await f.receive(1, 'initial-fast?'); await f.start();
    await waitFor(() => f.state.sends.some(row => row.phone === f.phone(1)), 'first reply');
    const at = await f.receive(1, 'follow-up?');
    await waitFor(() => f.state.sends.filter(row => row.phone === f.phone(1)).length === 2, 'follow-up reply');
    const sent = f.state.sends.filter(row => row.phone === f.phone(1))[1];
    return { followUpReplyMs: rounded(sent.at - at), repliedBeforeSlow: f.state.slowFinishedAt == null || sent.at < f.state.slowFinishedAt };
  }));
  save(await run('sixty-five-conversations', async f => {
    const at = performance.now();
    for (let index = 0; index < 65; index++) await f.receive(index, index === 0 ? 'slow?' : 'fast-' + index + '?');
    await f.start();
    await waitFor(() => f.state.sends.some(row => row.phone === f.phone(64)), 'last fast reply');
    const sent = f.state.sends.find(row => row.phone === f.phone(64));
    return { lastFastFromBatchStartMs: rounded(sent.at - at), repliedBeforeSlow: f.state.slowFinishedAt == null || sent.at < f.state.slowFinishedAt };
  }));
  save(await run('manual-output-behind-retry', async f => {
    await f.receive(0, 'already interrupted?');
    const Chats = f.models.WhatsappConversation, Messages = f.models.WhatsappMessage;
    const chat = await Chats.findOne({ restaurantId: f.store._id }).lean();
    const dueAt = Date.now() + 4000;
    await Messages.updateOne({ restaurantId: f.store._id, direction: 'IN' }, { $set: {
      turnStartedAt: new Date(), turnRetryAt: new Date(dueAt), turnAttempts: 1, error: 'Synthetic interrupted turn.',
    } });
    const at = performance.now();
    await f.service.reply(String(f.store._id), String(chat._id), 'Manual answer.', randomUUID());
    await f.start();
    await waitFor(() => f.state.sends.some(row => row.text === 'Manual answer.'), 'manual reply');
    const sent = f.state.sends.find(row => row.text === 'Manual answer.');
    return { manualReplyMs: rounded(sent.at - at), repliedBeforeRetryDeadline: Date.now() < dueAt,
      automaticInterpretations: f.state.calls.length };
  }));
  for (const [name, pieces] of [['greeting-default-grouping', ['oi']], ['question-without-grouping', ['Qual o preço?']], ['two-fragments-default-grouping', ['quero uma pizza', 'grande']]]) {
    save(await run(name, async f => {
      await f.start();
      const first = await f.receive(0, pieces[0]); let last = first;
      for (const piece of pieces.slice(1)) { await pause(200); last = await f.receive(0, piece); }
      await waitFor(() => f.state.sends.length > 0, 'simple reply');
      const sent = f.state.sends[0];
      return { replyFromFirstFragmentMs: rounded(sent.at - first), replyFromLastFragmentMs: rounded(sent.at - last),
        interpretations: f.state.calls.length, interpretedText: f.state.calls[0]?.text };
    }));
  }
}
module.exports = { fixture, waitFor, tenantSlots };
if (require.main === module) main().catch(error => { console.error(error); process.exitCode = 1; });
