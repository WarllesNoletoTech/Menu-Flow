'use strict';

// Tests the built Next.js UI in Chromium against an isolated, simulated API.
// No real customer account, order, WhatsApp message or external provider is used.
// Build with NEXT_PUBLIC_API_URL=http://127.0.0.1:3001 before running this script.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');

const root = path.resolve(__dirname, '../..');
const output = process.env.CHECKOUT_BROWSER_EVIDENCE || path.join(root, 'docs/checkout-conta/browser');
const ids = { customer: '000000000000000000000101', other: '000000000000000000000102',
  restaurant: '000000000000000000000201', product: '000000000000000000000301',
  category: '000000000000000000000401', session: '000000000000000000000501' };
const slug = 'teste-checkout';
const qrToken = 'abcdefghijklmnopqrstuvwx';
const authStorage = 'menu-flow.auth-session.customer.v1';
const staffStorage = 'menu-flow.auth-session.staff.v1';
const customer = { id: ids.customer, name: 'Cliente do teste', email: 'cliente@example.test', phone: '11999999999', role: 'CUSTOMER' };
const other = { ...customer, id: ids.other, name: 'Outro cliente', email: 'outro@example.test' };
const staff = { id: '000000000000000000000901', name: 'Lojista do teste', role: 'RESTAURANT_ADMIN', restaurantId: ids.restaurant };
const restaurant = { _id: ids.restaurant, slug, name: 'Loja de validação', tradeName: 'Loja de validação',
  city: 'Redenção', state: 'PA', timezone: 'America/Sao_Paulo', address: 'Rua de teste, 10',
  orderWhatsapp: '5511999999999', pickupEnabled: true, deliveryEnabled: false, deliveryAvailable: false,
  minimumOrderCents: 0, customerServiceFeeCents: 0, developmentFeeCents: 0, businessHours: [],
  openingStatus: { status: 'OPEN', isOpen: true }, acceptingOrders: true, canAcceptOrdersNow: true,
  deliveryZones: [], paymentMethods: [{ _id: 'pix', name: 'Pix', method: 'PIX', active: true }] };
const product = { _id: ids.product, name: 'Pizza de teste', description: 'Produto fictício para validação', price: 40, categoryId: ids.category, available: true, addonGroups: [] };
const quote = { subtotalCents: 4000, deliveryFeeCents: 0, discountCents: 0, customerServiceFeeCents: 0, developmentFeeCents: 0, totalCents: 4000 };
const normalBody = { customerName: customer.name, phone: customer.phone, fulfillment: 'PICKUP', paymentMethod: 'PIX', needsChange: false,
  items: [{ productId: ids.product, quantity: 1, addons: [], observation: '' }], confirmedPricing: { developmentFeeCents: 0, totalCents: 4000 } };
let state;
let orderCounter = 0;
const results = [];
const serverErrors = [];
const reset = (mode = 'normal') => { state = { mode, requests: [], orders: new Map(), failed: false, quoteChanged: false, registrations: 0, logins: 0 }; };
const currentQuote = () => state.quoteChanged ? { ...quote, subtotalCents: 4500, totalCents: 4500 } : quote;
reset();

function json(res, status, body, origin) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': origin || '*',
    'Access-Control-Allow-Headers': 'authorization,content-type,idempotency-key',
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,OPTIONS', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

const api = http.createServer(async (req, res) => {
  try {
    if (req.method === 'OPTIONS') return json(res, 204, undefined, req.headers.origin);
    const url = new URL(req.url, 'http://127.0.0.1:3001');
    let raw = '';
    for await (const part of req) raw += part;
    const body = raw ? JSON.parse(raw) : undefined;
    const auth = req.headers.authorization;
    state.requests.push({ method: req.method, path: url.pathname, auth, key: req.headers['idempotency-key'], raw, body });
    const send = (status, value) => json(res, status, value, req.headers.origin);
    if (url.pathname === `/restaurants/${slug}`) return send(200, restaurant);
    if (url.pathname === `/restaurants/${ids.restaurant}/menu`) return send(200, { categories: [{ _id: ids.category, name: 'Pizzas' }], products: [product] });
    if (url.pathname === `/restaurants/${ids.restaurant}/table-qr/${qrToken}`) return send(200, { tableName: 'Mesa 7', sessionId: ids.session, requiresApproval: true });
    if (url.pathname === '/auth/me') return send(200, auth === 'Bearer staff-token' ? staff : auth === 'Bearer other-token' ? other : customer);
    if (url.pathname === '/customer/me') return send(200, { ...customer, addresses: [] });
    if (url.pathname === '/auth/login' || url.pathname === '/auth/customer/register') {
      state[url.pathname.endsWith('/register') ? 'registrations' : 'logins']++;
      const user = body.email === other.email ? other : body.email === 'lojista@example.test' ? staff : customer;
      return send(200, { accessToken: user === other ? 'other-token' : user === staff ? 'staff-token' : 'customer-token', user });
    }
    if (url.pathname.endsWith('/orders/quote')) return send(200, currentQuote());
    if (req.method === 'POST' && url.pathname.endsWith('/orders')) {
      if (!auth || auth === 'Bearer staff-token') return send(401, { message: 'Entre na conta de cliente.' });
      if (['expired', 'quote-changed-after-expiry'].includes(state.mode) && !state.failed) { state.failed = true; return send(401, { message: 'Sessão expirada.' }); }
      if (state.mode === 'quote-changed-after-expiry' && !state.quoteChanged) {
        state.quoteChanged = true;
        return send(409, { code: 'CHECKOUT_QUOTE_CHANGED', message: 'O total mudou. Confira antes de confirmar.', quote: currentQuote() });
      }
      const key = req.headers['idempotency-key'];
      const existing = state.orders.get(key);
      if (existing && (existing.auth !== auth || existing.raw !== raw)) return send(409, { code: 'CHECKOUT_KEY_CONFLICT', message: 'Confirmação anterior.' });
      const isQr = url.pathname.includes('/table-qr/');
      const record = existing || { auth, raw, orderNumber: `MF-UI-${++orderCounter}`, status: isQr ? 'PENDING_TABLE_APPROVAL' : 'PENDING',
        fulfillment: isQr ? 'TABLE' : body.fulfillment, paymentMethod: isQr ? 'TABLE' : body.paymentMethod, publicToken: 'ui-test-token', needsChange: false,
        ...currentQuote(), items: [{ productName: product.name, quantity: 1, addons: [] }], restaurantId: restaurant };
      state.orders.set(key, record);
      if (state.mode === 'lost-response' && !state.failed) { state.failed = true; return send(503, { message: 'Resposta temporariamente indisponível.' }); }
      // The mock deliberately returns the legacy field to prove the UI cannot use it.
      return send(201, isQr ? { orderNumber: record.orderNumber, status: record.status } : { ...record,
        trackingUrl: `/acompanhar/${record.orderNumber}?token=ui-test-token`, whatsappUrl: 'https://wa.me/5511999999999?text=NAO_ENVIAR' });
    }
    if (url.pathname.startsWith('/track/orders/')) {
      const record = [...state.orders.values()].find(order => url.pathname.includes(order.orderNumber));
      return send(record ? 200 : 404, record || { message: 'Pedido não encontrado.' });
    }
    if (url.pathname === '/customer/orders') return send(200, [...state.orders.values()].map(record => ({ ...record, _id: record.orderNumber })));
    if (url.pathname.includes('/socket.io/')) return send(503, { message: 'Realtime is outside this UI simulation.' });
    return send(404, { message: 'Fixture route not configured.' });
  } catch (error) { serverErrors.push(String(error)); json(res, 500, { message: 'Fixture error.' }, req.headers.origin); }
});

async function freePort() {
  const server = http.createServer();
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}
async function ready(url, child) {
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error('Next.js exited before becoming ready.');
    try { if ((await fetch(url)).ok) return; } catch {}
    await new Promise(resolve => setTimeout(resolve, 150));
  }
  throw new Error('Next.js did not become ready.');
}

let browser;
let next;
let frontend;
let nextOutput = '';
const orderRequests = () => state.requests.filter(r => r.method === 'POST' && r.path.endsWith('/orders'));

async function scenario(name, options, run) {
  reset(options.mode);
  const context = await browser.newContext({ viewport: options.mobile ? { width: 390, height: 844 } : { width: 1365, height: 900 }, serviceWorkers: 'block' });
  const external = [];
  const errors = [];
  let popups = 0;
  const seed = options.seed || {};
  await context.addInitScript(({ seed, authStorage, staffStorage }) => {
    if (sessionStorage.getItem('menu-flow-ui-fixture-seeded')) return;
    sessionStorage.setItem('menu-flow-ui-fixture-seeded', 'true');
    if (seed.session) localStorage.setItem(authStorage, JSON.stringify(seed.session));
    if (seed.staff) localStorage.setItem(staffStorage, JSON.stringify(seed.staff));
    for (const [key, value] of Object.entries(seed.storage || {})) sessionStorage.setItem(key, JSON.stringify(value));
    // Avoid installation UI unrelated to checkout.
    localStorage.setItem('menu-flow-pwa-install-dismissed', 'true');
  }, { seed, authStorage, staffStorage });
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin === frontend || ['http://127.0.0.1:3001', 'http://localhost:3001'].includes(url.origin)) return route.continue();
    external.push(url.href); await route.abort();
  });
  const page = await context.newPage();
  page.on('popup', () => popups++);
  page.on('pageerror', error => errors.push(error.message));
  const began = Date.now();
  try {
    await page.goto(`${frontend}/${slug}${options.qr ? `/mesa/${qrToken}` : ''}`);
    await page.getByRole('heading', { name: restaurant.name, exact: true }).waitFor();
    await run(page);
    assert.equal(popups, 0, 'Checkout opened an additional window.');
    assert.equal(external.filter(url => /wa\.me|whatsapp/i.test(url)).length, 0, 'Checkout attempted a WhatsApp navigation.');
    assert.deepEqual(errors, [], 'Browser runtime errors.');
    assert.deepEqual(serverErrors, [], 'Fixture API errors.');
    const result = { name, passed: true, elapsedMs: Date.now() - began, orderRequests: orderRequests().length,
      recordedOrders: state.orders.size, registrations: state.registrations, logins: state.logins, popups, externalRequests: external };
    results.push(result); console.log(`PASS ${name}`);
    await page.screenshot({ path: path.join(output, `${name}.png`), fullPage: true });
  } catch (error) {
    results.push({ name, passed: false, error: String(error), url: page.url(), orderRequests: orderRequests(), runtimeErrors: errors });
    await page.screenshot({ path: path.join(output, `${name}-FAILED.png`), fullPage: true }).catch(() => {});
    await fs.writeFile(path.join(output, `${name}-FAILED.html`), await page.content()).catch(() => {});
    throw error;
  } finally { await context.close(); }
}

async function addAndCheckout(page) {
  await page.getByRole('button', { name: `Adicionar ${product.name}`, exact: true }).click();
  const productDialog = page.getByRole('dialog', { name: `Personalizar ${product.name}`, exact: true });
  await productDialog.locator('textarea').fill('Sem cebola, por favor');
  await productDialog.getByRole('button', { name: /^Adicionar ·/ }).click();
  await page.getByRole('button', { name: /Finalizar pedido|Ver sacola/ }).first().click();
}

async function login(page, register = false, email = customer.email) {
  if (register) await page.getByRole('button', { name: 'Criar uma conta de cliente', exact: true }).click();
  const form = page.locator('form').filter({ has: page.locator('input[name="email"]') });
  await form.locator('input[name="email"]').fill(email);
  await form.locator('input[name="password"]').fill('SenhaSomenteTeste123');
  if (register) {
    await form.locator('input[name="name"]').fill(customer.name);
    await form.locator('input[name="phone"]').fill(customer.phone);
  }
  await form.getByRole('button', { name: /^(Entrar|Criar conta) e continuar$/ }).click();
}

async function confirm(page) {
  const modal = page.getByRole('dialog', { name: 'Finalizar pedido', exact: true });
  await modal.getByRole('button', { name: /^Confirmar pedido/ }).click();
}

async function recorded(page) {
  await page.waitForURL(/\/acompanhar\/MF-UI-/);
  await page.getByRole('heading', { name: /Pedido #MF-UI-.* registrado/ }).waitFor();
  assert.equal(await page.locator('a[href*="wa.me"],a[href*="whatsapp"]').count(), 0);
  assert.equal(state.orders.size, 1);
  assert.ok(orderRequests().every(r => r.auth && r.key));
  assert.equal(await page.evaluate(key => sessionStorage.getItem(key), `menu-flow-checkout-attempt:${slug}`), null);
}

async function main() {
  await fs.mkdir(output, { recursive: true });
  api.listen(3001, '127.0.0.1'); await once(api, 'listening');
  const port = await freePort(); frontend = `http://127.0.0.1:${port}`;
  next = spawn(process.execPath, [path.join(root, 'node_modules/next/dist/bin/next'), 'start', '-p', String(port), '-H', '127.0.0.1'],
    { cwd: path.join(root, 'Menu-Flow-frontend'), env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1', MENU_FLOW_INTERNAL_API_URL: 'http://127.0.0.1:3001' }, stdio: ['ignore', 'pipe', 'pipe'] });
  next.stdout.on('data', chunk => { nextOutput += chunk; }); next.stderr.on('data', chunk => { nextOutput += chunk; });
  await ready(frontend + '/manifest.webmanifest', next);
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_BINARY || '/usr/bin/chromium', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });

  await scenario('guest-login-no-whatsapp', { seed: { staff: { accessToken: 'staff-token', user: staff } } }, async page => {
    await addAndCheckout(page);
    await page.locator('input[name="email"]').waitFor();
    assert.equal(orderRequests().length, 0, 'Guest order was sent before authentication.');
    await login(page);
    assert.equal(orderRequests().length, 0, 'Signing in must not place an unconfirmed new order.');
    await confirm(page); await recorded(page);
    assert.equal(JSON.parse(await page.evaluate(key => localStorage.getItem(key), staffStorage)).accessToken, 'staff-token');
    assert.equal(orderRequests()[0].body.items[0].observation, 'Sem cebola, por favor');
  });

  await scenario('guest-registration-mobile', { mobile: true }, async page => {
    await addAndCheckout(page); assert.equal(orderRequests().length, 0);
    await login(page, true); await confirm(page); await recorded(page);
    assert.equal(state.registrations, 1); assert.equal(orderRequests().length, 1);
  });

  await scenario('expired-session-reuses-confirmation', { mode: 'expired', seed: { session: { accessToken: 'expired-token', user: customer } } }, async page => {
    await addAndCheckout(page);
    const modal = page.getByRole('dialog', { name: 'Finalizar pedido', exact: true });
    await modal.locator('input[name="name"]').fill('Contato preservado');
    await confirm(page); await page.locator('input[name="email"]').waitFor();
    assert.equal(orderRequests().length, 1);
    await login(page);
    await page.getByRole('dialog', { name: 'Finalizar pedido', exact: true }).getByRole('button', { name: 'Retomar confirmação', exact: true }).click();
    await recorded(page);
    const requests = orderRequests(); assert.equal(requests.length, 2);
    assert.equal(requests[0].key, requests[1].key); assert.equal(requests[0].raw, requests[1].raw);
    assert.equal(requests[0].body.customerName, 'Contato preservado');
    assert.equal(requests[0].auth, 'Bearer expired-token');
    assert.equal(requests[1].auth, 'Bearer customer-token');
  });

  await scenario('lost-response-retry-does-not-duplicate', { mode: 'lost-response', seed: { session: { accessToken: 'customer-token', user: customer } } }, async page => {
    await addAndCheckout(page);
    const failedResponse = page.waitForResponse(response => response.request().method() === 'POST' && response.url().endsWith('/orders') && response.status() === 503);
    await confirm(page); await failedResponse;
    await page.getByRole('dialog', { name: 'Finalizar pedido', exact: true }).getByRole('button', { name: 'Retomar confirmação', exact: true }).waitFor();
    assert.equal(state.orders.size, 1);
    await page.reload();
    await page.getByRole('button', { name: 'Retomar confirmação', exact: true }).click();
    await recorded(page);
    const requests = orderRequests(); assert.equal(requests.length, 2);
    assert.equal(requests[0].key, requests[1].key); assert.equal(requests[0].raw, requests[1].raw);
  });

  await scenario('changed-price-after-reauth-needs-new-confirmation', { mode: 'quote-changed-after-expiry', seed: { session: { accessToken: 'expired-token', user: customer } } }, async page => {
    await addAndCheckout(page); await confirm(page);
    await page.locator('input[name="email"]').waitFor();
    await login(page);
    const modal = page.getByRole('dialog', { name: 'Finalizar pedido', exact: true });
    await modal.getByRole('button', { name: 'Retomar confirmação', exact: true }).click();
    const changedTotal = modal.getByRole('button', { name: /^Confirmar pedido.*45,00$/ });
    await changedTotal.waitFor();
    assert.equal(state.orders.size, 0, 'A price change must not create an unconfirmed order.');
    assert.equal(orderRequests().length, 2);
    await changedTotal.click(); await recorded(page);
    const requests = orderRequests(); assert.equal(requests.length, 3);
    assert.equal(requests[0].key, requests[1].key); assert.equal(requests[0].raw, requests[1].raw);
    assert.notEqual(requests[1].key, requests[2].key);
    assert.equal(requests[2].body.confirmedPricing.totalCents, 4500);
  });

  await scenario('qr-requires-customer-account', { qr: true }, async page => {
    await addAndCheckout(page); await page.locator('input[name="email"]').waitFor();
    assert.equal(orderRequests().length, 0); await login(page);
    await page.getByRole('button', { name: 'Enviar para aprovação', exact: true }).click();
    await page.getByText(/enviado para aprovação/i).waitFor();
    assert.equal(state.orders.size, 1); assert.equal(orderRequests().length, 1);
    assert.equal(orderRequests()[0].auth, 'Bearer customer-token');
    assert.equal(orderRequests()[0].body.sessionId, ids.session);
  });

  await scenario('wrong-customer-cannot-replay-pending-order', { seed: {
    session: { accessToken: 'other-token', user: other }, storage: {
      [`menu-flow-checkout-attempt:${slug}`]: { key: '00000000-0000-4000-8000-000000000601', restaurantId: ids.restaurant, customerId: ids.customer, body: JSON.stringify(normalBody) },
    } } }, async page => {
    await page.getByRole('button', { name: 'Retomar confirmação', exact: true }).click();
    await page.locator('input[name="email"]').waitFor();
    await login(page, false, other.email);
    await page.getByRole('alert').filter({ hasText: /mesma conta|outra conta/i }).waitFor();
    assert.equal(orderRequests().length, 0); assert.equal(state.orders.size, 0);
  });

  await scenario('staff-account-cannot-authorize-customer-order', {}, async page => {
    await addAndCheckout(page); await login(page, false, 'lojista@example.test');
    await page.waitForURL('**/empresa/pedidos');
    assert.equal(orderRequests().length, 0);
    assert.equal(await page.evaluate(key => localStorage.getItem(key), authStorage), null);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('menu-flow.auth-session.staff.v1')).user.role), 'RESTAURANT_ADMIN');
  });

  await scenario('legacy-guest-attempt-never-replayed', { seed: { storage: {
    [`menu-flow-checkout-attempt:${slug}`]: { key: '00000000-0000-4000-8000-000000000602', restaurantId: ids.restaurant, body: JSON.stringify(normalBody) },
  } } }, async page => {
    await page.getByRole('button', { name: 'Retomar confirmação', exact: true }).click();
    await page.getByRole('dialog', { name: 'Finalizar pedido', exact: true }).getByRole('button', { name: 'Já conferi: iniciar nova confirmação', exact: true }).waitFor();
    assert.equal(orderRequests().length, 0); assert.equal(state.orders.size, 0);
    assert.ok(await page.evaluate(key => sessionStorage.getItem(key), `menu-flow-checkout-attempt:${slug}`));
  });
}

main().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => {
  await browser?.close();
  if (next && next.exitCode === null) { next.kill('SIGTERM'); await once(next, 'exit').catch(() => {}); }
  if (api.listening) await new Promise(resolve => api.close(resolve));
  await fs.mkdir(output, { recursive: true });
  await fs.writeFile(path.join(output, 'results.json'), JSON.stringify({ simulatedApi: true, realBrowser: 'Chromium',
    realProductionFrontendBuild: true, realExternalProviders: false, results }, null, 2) + '\n');
  await fs.writeFile(path.join(output, 'next-server.log'), nextOutput);
});
