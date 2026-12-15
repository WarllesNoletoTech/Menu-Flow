const dir = process.env.EVIDENCE_DIR;
if (!dir || !require('node:path').isAbsolute(dir))
  throw Error('Defina EVIDENCE_DIR absoluto e privado fora do projeto.');
const { chromium } = require('playwright-core'),
  users = require(dir + '/mock.json'),
  assert = require('node:assert/strict');
const url = 'http://localhost:' + (process.argv[2] || 3202);
const pages = {
  SUPER_ADMIN: '/admin',
  RESTAURANT_ADMIN: '/empresa/pedidos',
  STOCK: '/funcionario/estoque',
  CUSTOMER: '/#explorar',
  KITCHEN: '/funcionario/mesas',
  D00: '/entregador',
  BAR: '/funcionario/mesas',
  CASHIER: '/funcionario/mesas',
  ATTENDANT: '/funcionario/pedidos',
  WAITER: '/funcionario/mesas',
  MANAGER: '/funcionario',
};
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_BIN || '/usr/bin/chromium',
  });
  let failures = 0,
    attempts = 0;
  try {
    for (const [role, path] of Object.entries(pages)) {
      if (process.argv[3] && !process.argv[3].split(',').includes(role)) continue;
      if (++attempts === 11) await new Promise((resolve) => setTimeout(resolve, 61000));
      const width =
        role === 'SUPER_ADMIN' || role === 'KITCHEN' ? 1280 : role === 'ATTENDANT' ? 360 : 390;
      const ctx = await browser.newContext({ viewport: { width, height: 840 } });
      const page = await ctx.newPage();
      page.setDefaultTimeout(7500);
      page.on('pageerror', (e) => {
        console.log(role, 'error', e.message.slice(0, 140));
        failures++;
      });
      page.on('response', (r) => {
        if (r.status() >= 400) console.log(role, r.status(), new URL(r.url()).pathname);
      });
      async function snap(name) {
        await page.waitForTimeout(600);
        const size = await page.evaluate(() => document.documentElement.scrollWidth);
        console.log(
          name,
          size,
          name === 'offline'
            ? 'offline'
            : await page.locator('link[rel=manifest]').getAttribute('href'),
          (await page.innerText('body')).trim().replace(/\s+/g, ' ').slice(-104),
        );
        await page.screenshot({ path: dir + '/' + name + '.png' });
        assert.ok(size <= width);
      }
      try {
        // Exercise all standalone login entry points without increasing the
        // real HTTP login rate. No page can choose the user's role.
        const entry = ['SUPER_ADMIN','CUSTOMER','D00','WAITER'].includes(role)
          ? '/cliente/login' : role === 'RESTAURANT_ADMIN' ? '/cantina-login-check/login' : '/login';
        await page.goto(url + entry);
        await page.waitForTimeout(300);
        await page.locator('input[type=email]').fill(users[role].email);
        await page.locator('input[type=password]').fill(users[role].password);
        await page.locator('button[type=submit]').first().click();
        await page.waitForURL(url + path, { timeout: 10000 });
        await snap(role);
        if (role === 'RESTAURANT_ADMIN') {
          await page.goto(url + '/empresa');
          await snap('company');
          await page.goto(url + '/empresa/funcionarios');
          await page.waitForTimeout(650);
          await page
            .getByRole('button', {
              name: /Novo funcionário|Cadastrar funcionário|Adicionar funcionário/,
            })
            .first()
            .click();
          await page.locator('form select').first().selectOption('STOCK');
          await page.getByRole('searchbox', { name: /Pesquisar permiss/ }).fill('Estoque');
          await snap('team');
        }
        if (role === 'SUPER_ADMIN') {
          await page.getByText('Verificar serviço').click();
          await page.getByText('API e banco respondendo').waitFor();
        }
        if (role === 'MANAGER') {
          await page.route('**/auth/me', (r) =>
            r.fulfill({ status: 401, json: { message: 'Sessão encerrada' } }),
          );
          await page.evaluate(() => window.dispatchEvent(new Event('online')));
          await page.waitForURL(url + '/login**', { timeout: 8000 });
        }
        if (role === 'CUSTOMER') {
          await page.goto(url + '/cliente/pedidos');
          await snap('history');
          await page.getByText('Repetir pedido').first().click();
          await page.waitForURL('**/cantina-*');
          await snap('reorder');
          await page.getByRole('button', { name: /Favoritar Ravioli/ }).click();
          await page.reload();
          await page.waitForSelector('[aria-pressed=true]');
          await snap('favorites');
        }
        if (role === 'STOCK') {
          await page.goto(url + '/funcionario/pedidos');
          await page.waitForURL(url + path);
          await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
          await ctx.setOffline(true);
          await page.goto(url + '/funcionario/conta');
          await snap('offline');
          await page.getByText('Você está sem conexão').waitFor();
          assert.doesNotMatch(await page.innerText('body'), /Cantina|Estoque/);
          await ctx.setOffline(false);
          await page.getByRole('button', { name: 'Tentar novamente' }).click();
          await page.waitForURL(url + '/funcionario/conta');
          await page.waitForSelector('link[rel=manifest]', { state: 'attached' });
          const second = await ctx.newPage();
          await second.goto(url + '/login');
          await second.evaluate(() => localStorage.removeItem('menu-flow.auth-session.staff.v1'));
          await page.waitForURL(url + '/login**', { timeout: 8000 });
        }
      } catch (e) {
        failures++;
        console.log(role, e.message.slice(0, 176), (await page.innerText('body')).slice(-165));
        await page.screenshot({ path: dir + '/' + role + 'err.png' });
      } finally {
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
  }
  console.log('failures', failures);
  if (failures) process.exitCode = 1;
})();
