'use strict';
// Only use the fixture's disposable loopback replica set, synthetic tokens
// and blocked HTTP transport. Nothing here targets a deployed service.
const { fixture, waitFor, tenantSlots } = require('./queue-mongo.cjs');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { performance } = require('node:perf_hooks');
const { writeFileSync } = require('node:fs');
const round = value => Math.round(value * 100) / 100;
function percentiles(samples) {
  const sorted = samples.slice().sort((a,b) => a-b);
  const at = p => sorted.length ? round(sorted[Math.ceil(sorted.length*p/100)-1]) : null;
  return { n: sorted.length, p50: at(50), p95: at(95), p99: at(99) };
}
async function scenario(name, sizes, kind = 'normal') {
  const f = await fixture();
  const { Restaurant, RestaurantSettings, WhatsappConnection, WhatsappMessage, WhatsappConversation, Order } = f.models;
  const { service, state } = f;
  let maxRss = process.memoryUsage().rss;
  let peakActiveTenants = 0;
  let sample;
  try {
    const first = await WhatsappConnection.findOne({restaurantId:f.store._id}).select('+encryptedToken').lean();
    const extra = await Restaurant.insertMany(sizes.slice(1).map(() => ({name:'Synthetic',slug:randomUUID(),open:true})));
    const stores = [f.store, ...extra].map((store, i) => ({
      rid: String(store._id), phone: String(BigInt(first.phoneNumberId) + BigInt(i)), size: sizes[i],
    }));
    await RestaurantSettings.insertMany(stores.slice(1).map(({ rid }) => ({ restaurantId: rid, deliveryEnabled:true,pickupEnabled:true })));
    await WhatsappConnection.insertMany(stores.slice(1).map(({ rid, phone }) => ({
      restaurantId: rid, phoneNumberId: phone, enabled: true, verifiedAt: new Date(), encryptedToken: first.encryptedToken,
    })));
    const packets = stores.flatMap(({rid,phone,size},i) => Array.from({length:size},(_,j) => {
      const type = kind==='mixed' && j<2 ? 'audio' : 'text';
      const from = f.phone(kind==='normal' ? j : 0);
      const marker = 'loja'+i+'cliente'+from;
      const id = 'synthetic-'+i+'-'+j;
      const msg = {from,id,timestamp:String(Math.floor(Date.now()/1000)),type,
        ...(type==='audio' ? {audio:{id:'fake-'+id}} : {text:{body:marker+' parte '+j+(kind==='burst'?'':'?')}})};
      return {rid,phone,from,marker,id,body:{object:'whatsapp_business_account',entry:[{changes:[
        {field:'messages',value:{metadata:{phone_number_id:phone},messages:[msg]}}]}]}};
    }));
    state.commands = {};
    state.commandMs = 0;
    const cpu = process.cpuUsage();
    maxRss = process.memoryUsage().rss;
    sample = setInterval(() => {
      maxRss = Math.max(maxRss, process.memoryUsage().rss);
      peakActiveTenants = Math.max(peakActiveTenants, service.activeTenants.size);
    }, 50);
    await f.start();
    const start = performance.now();
    const requests = await Promise.allSettled(packets.map(async p => {
      p.started = performance.now();
      await service.receive(p.body);
      p.ack = performance.now();
    }));
    const errors = requests.filter(r => r.status==='rejected').length;
    assert.equal(errors,0);
    const drainTimeout = Math.max(120_000, stores.length * 1_200);
    let timedOut = false;
    try {
      await waitFor(async()=> !await WhatsappMessage.exists({status:{$in:['pending','sending']}}),'drain',drainTimeout);
    } catch (error) {
      if (error.message !== 'Timed out: drain') throw error;
      timedOut = true;
      await service.onModuleDestroy();
    }
    const elapsed = performance.now()-start;
    const rows = await WhatsappMessage.find({}).select('key status direction conversationId restaurantId transcriptionStatus').lean();
    const chats = await WhatsappConversation.find({}).lean();
    const inRows = rows.filter(row => row.direction==='IN');
    assert.equal(inRows.length,packets.length);
    assert.equal(new Set(rows.map(r=>r.key)).size,rows.length);
    assert.equal(state.duplicateExecution,0);
    assert.equal(await Order.countDocuments(),0);
    for (const p of packets) {
      const row = inRows.find(r=>r.key==='in:'+p.phone+':'+p.id);
      const chat = chats.find(c=>String(c._id)===String(row.conversationId));
      assert.equal(String(row.restaurantId),p.rid);
      assert.equal(String(chat.restaurantId),p.rid);
      assert.equal(chat.customerPhone,p.from);
    }
    const sent=[], queue=[];
    for (const msg of state.sends) {
      const p = packets.find(p=>p.phone===msg.sender && p.from===msg.phone);
      assert.ok(p);
      if (kind==='normal') assert.ok(msg.text.includes(p.marker));
      sent.push(msg.at-p.started);
    }
    for (const call of state.calls) {
      const p = packets.find(p=>p.rid===call.restaurant && p.from===call.phone);
      assert.ok(p && call.text.includes(p.marker));
      queue.push(call.start-p.started);
    }
    if (kind==='normal') {
      assert.equal(new Set(state.sends.map(s=>s.sender+':'+s.phone)).size,state.sends.length);
      if (!timedOut) assert.equal(state.sends.length,packets.length);
    }
    if (kind==='mixed') assert.equal(inRows.filter(row=>row.transcriptionStatus==='UNAVAILABLE').length,2);
    const usage=process.cpuUsage(cpu);
    return {name,tenants:stores.length,tenantSlots,peakActiveTenants,sizes,events:packets.length,errors,timedOut,
      pending:rows.filter(r=>['pending','sending'].includes(r.status)).length,
      failedOrUnknown:rows.filter(r=>['failed','unknown'].includes(r.status)).length,
      stored:inRows.length,chats:chats.length,responses:sent.length,simulatedAiCalls:queue.length,
      elapsedMs:round(elapsed),eventsPerSecond:round(packets.length*1000/elapsed),repliesPerSecond:round(sent.length*1000/elapsed),peakRssMiB:round(maxRss/1048576),
      nodeCpuMs:round((usage.user+usage.system)/1000), ackMs:percentiles(packets.map(p=>p.ack-p.started)),
      queueToAiMs:percentiles(queue),firstInputToSendMs:percentiles(sent),
      byStoreLastSendMs:stores.map(s=>round(Math.max(0,...state.sends.filter(m=>m.sender===s.phone).map(m=>m.at-start)))),
      commands:{...state.commands},mongoSumMs:state.commandMs,warnings:state.warnings.length,
      externalUsage: { calls: 0, billedTokens: 0, cost: 0 }};
  } finally {clearInterval(sample);await f.close();}
}
(async()=>{
  const scaleFlag = process.argv.find(arg => arg === '--tenant-scale' || arg.startsWith('--tenant-scale='));
  const counts = [10, 50, 100, 500];
  const requestedCount = scaleFlag?.split('=')[1];
  if (requestedCount !== undefined) assert.ok(counts.includes(Number(requestedCount)), 'Choose 10, 50, 100 or 500 tenants.');
  const selectedCounts = requestedCount === undefined ? counts : [Number(requestedCount)];
  const scale = !!scaleFlag;
  const scenarios = scale
    ? selectedCounts.map(tenants => [`tenants-${tenants}`, Array.from({ length: tenants }, (_, i) => 1 + i % 3)])
    : [['burst',[10],'burst'],['mixed',[5],'mixed'],['single',[50]],['multi',[25,25,25,25]],['hot',[400,25,25,25,25]]];
  const report = {node:process.version,scenario:scale?'tenant-scale':'traffic-patterns',results:[]};
  for (const args of scenarios) {
    const result = await scenario(...args);
    report.results.push(result);
    console.log(result.name,result.stored,result.responses,result.elapsedMs,result.failedOrUnknown,result.pending);
    if (process.env.AUDIT_OUT) writeFileSync(process.env.AUDIT_OUT,JSON.stringify(report,null,2)+'\n');
    if (result.timedOut || result.failedOrUnknown) process.exitCode = 1;
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
