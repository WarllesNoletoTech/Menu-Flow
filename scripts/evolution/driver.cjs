const dir = process.env.EVIDENCE_DIR;
if (!dir || !require('node:path').isAbsolute(dir))
  throw Error('Defina EVIDENCE_DIR absoluto e privado fora do projeto.');
const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_BIN || '/usr/bin/chromium',
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 375, height: 812 },
      serviceWorkers: 'block',
    });
    const user = {
      role: 'EMPLOYEE',
      employeePosition: 'COURIER',
      name: 'Luan Silva',
      id: '1',
      restaurantId: '2',
      permissions: [],
    };
    await page.addInitScript((user) => {
      window.io = () => ({
        on: (k, f) => {
          window[k] = f;
        },
        disconnect: () => {},
      });
      localStorage.setItem(
        'menu-flow.auth-session.staff.v1',
        JSON.stringify({ user, accessToken: 'local' }),
      );
    }, user);
    let reads = 0,
      writes = 0;
    const jobs = [1, 2].map((n) => ({
      id: '' + n,
      number: '123' + n,
      version: 1,
      stage: 'ARRIVED',
      ready: new Date().toISOString(),
      source: 'IFOOD',
      driver: '1',
      label: 'No destino',
      fee: 500,
      neighborhood: 'Centro',
      logistics: { step: 5, codeRequested: true },
      error: 'Código de entrega incorreto. Confira com o cliente e tente novamente.',
      destination: { address: 'Rua do Sal, 12', phone: '11999999999', payment: 'Já pago' },
    }));
    await page.route('http://localhost:3001/**', async (r) => {
      const path = new URL(r.request().url()).pathname;
      if (path === '/couriers') reads++;
      if (path.startsWith('/couriers/jobs')) {
        writes++;
        await new Promise((r) => setTimeout(r, 1300));
      }
      await r.fulfill({
        json:
          path === '/auth/me'
            ? user
            : path === '/couriers'
              ? {
                  store: 'Bistrô da Praça',
                  pickup: 'Rua das Flores, 12',
                  available: true,
                  jobs,
                  alerts: [],
                  entries: [],
                  people: [],
                  daily: 3,
                  gains: { day: 1500 },
                }
              : {},
      });
    });
    page.on('pageerror', (e) => console.error(e.message));
    await page.goto(
      'http://localhost:' + (process.argv[2] === 'base' ? '3200' : '3202') + '/entregador',
    );
    await page.waitForSelector('input[inputmode=numeric]', { timeout: 12000 });
    await page.waitForTimeout(450);
    const before = reads;
    await page.evaluate(() => {
      for (let i = 0; i < 20; i++) window['courier.updated']({});
    });
    await page.waitForTimeout(1200);
    console.log('burst', reads - before, 'initial', before);
    if (process.argv[2] !== 'base') {
      const field = page.locator('input[inputmode=numeric]').first();
      assert.equal(await field.getAttribute('aria-invalid'), 'true');
      const alert = page.locator('#' + (await field.getAttribute('aria-describedby')));
      assert.equal(
        (await alert.textContent()).trim(),
        'Código incorreto! Confira com o cliente e tente novamente.',
      );
      assert.match(await alert.getAttribute('class'), /text-danger/);
      await field.evaluate((el) => el.scrollIntoView({ block: 'center' }));
      await page.waitForTimeout(360);
      await page.screenshot({ path: dir + '/retry.png' });
    }
    await page.screenshot({
      path: dir + '/' + (process.argv[2] === 'base' ? 'base' : 'after') + '.png',
      fullPage: true,
    });
    await page.locator('input[inputmode=numeric]').first().fill('1234');
    await page.locator('form button').first().click({ timeout: 3000 });
    await page.waitForTimeout(200);
    console.log(
      'pending',
      writes,
      'disabled buttons',
      await page.locator('form button:disabled').count(),
    );
    if (process.argv[2] !== 'base') {
      assert.equal(await page.locator('form button:disabled').count(), 1);
      assert.equal(reads - before, 1);
      await page.waitForTimeout(1600);
      await page.context().setOffline(true);
      await page.waitForTimeout(200);
      assert.match(await page.innerText('body'), /Sem conexão/);
      await page.context().setOffline(false);
      await page.waitForTimeout(550);
      assert.equal(writes, 1);
    }
  } finally {
    await browser.close();
  }
})();
