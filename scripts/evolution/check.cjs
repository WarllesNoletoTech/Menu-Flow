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
        if (name !== 'offline') {
          assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--mf-motion-normal').trim()), '200ms');
        }
        if (name === 'SUPER_ADMIN') {
          await page.emulateMedia({ reducedMotion: 'reduce' });
          const safe = await page.evaluate(() => {
            const card = document.querySelector('.mf-card, .mf-panel');
            return !!card && getComputedStyle(card).transitionDuration.split(',').every(v => parseFloat(v) < .01);
          });
          assert.ok(safe, 'Reduced motion must disable animated transitions');
          await page.emulateMedia({ reducedMotion: 'no-preference' });
        }
      }
      try {
        // Exercise all standalone login entry points without increasing the
        // real HTTP login rate. No page can choose the user's role.
        const entry = ['SUPER_ADMIN','CUSTOMER','D00','WAITER'].includes(role)
          ? '/cliente/login' : role === 'RESTAURANT_ADMIN' ? '/cantina-login-check/login' : '/login';
        // Keep the disposable database empty of real charges. Exercise the
        // authenticated API, then simulate two overdue entries until settlement.
        let settled = false, weeklySettled = false;
        if (role === 'RESTAURANT_ADMIN') {
          await page.route('**/billing/me/overdue', async route => {
            if (route.request().method() !== 'GET' || settled) return route.continue();
            const response = await route.fetch();
            const summary = await response.json();
            assert.equal(response.status(),200);
            assert.deepEqual(summary.charges,[]);
            assert.equal(summary.payment,null);
            await route.fulfill({response,json:{...summary,
              payment:{pixReceiverName:'Loja Teste',pixKey:'pix@example.test'},
              charges:[
                {id:'a'.repeat(24),kind:'monthly',period:'2025-01',amountCents:5000,due:'2025-02-06T02:59:59Z'},
                ...(weeklySettled ? [] : [{id:'b'.repeat(24),kind:'weekly',period:'2025-02-04',amountCents:1234,due:'2025-02-12T02:59:59Z'}]),
              ],
            }});
          });
        }
        await page.goto(url + entry);
        await page.waitForTimeout(300);
        await page.locator('input[type=email]').fill(users[role].email);
        await page.locator('input[type=password]').fill(users[role].password);
        await page.locator('button[type=submit]').first().click();
        await page.waitForURL(url + path, { timeout: 10000 });
        if (role === 'RESTAURANT_ADMIN') {
          const dialog = page.getByRole('dialog',{name:'2 cobranças vencidas'});
          await dialog.getByRole('img',{name:/QR Code Pix de .*50,00/}).waitFor();
          await snap('overdue-monthly');
          await dialog.getByRole('button',{name:/Taxa de desenvolvimento/}).click();
          await dialog.getByRole('img',{name:/QR Code Pix de .*12,34/}).waitFor();
          assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth));
          await dialog.getByRole('button',{name:'Continuar no painel'}).click();
          const banner=page.getByRole('button',{name:/2 cobranças vencidas.*Ver Pix/});
          await banner.click();
          await dialog.getByRole('img',{name:/QR Code Pix de .*12,34/}).waitFor();
          weeklySettled=true;
          await dialog.getByRole('button',{name:'Atualizar situação'}).click();
          await page.getByRole('dialog',{name:'1 cobrança vencida'}).getByRole('img',{name:/QR Code Pix de .*50,00/}).waitFor();
          settled=true;
          await page.getByRole('dialog',{name:'1 cobrança vencida'}).getByRole('button',{name:'Atualizar situação'}).click();
          await dialog.waitFor({state:'detached'});
          await banner.waitFor({state:'detached'});
          await page.getByRole('button',{name:/1 cobrança vencida.*Ver Pix/}).waitFor({state:'detached'});
        }
        await snap(role);
        if (role === 'SUPER_ADMIN' || role === 'RESTAURANT_ADMIN' || role === 'STOCK') {
          const search = page.getByRole('button', { name: 'Buscar funcionalidades' });
          await search.click();
          const modal = page.getByRole('dialog', { name: 'Buscar funcionalidades' });
          const input = modal.getByRole('searchbox');
          await input.fill(role === 'STOCK' ? 'pedidos' : role === 'SUPER_ADMIN' ? 'integrações' : 'pausar loja');
          if (role === 'STOCK') await modal.getByText('Nenhuma funcionalidade encontrada').waitFor();
          else await modal.getByRole('link', { name: role === 'SUPER_ADMIN' ? /Integrações/ : /Pedidos/ }).first().waitFor();
          await page.keyboard.press('Escape');
          await modal.waitFor({state:'detached'});
          if (role === 'RESTAURANT_ADMIN') {
            await page.getByRole('button',{name:'Abrir menu'}).click();
            const drawer=page.locator('#menu-painel');
            const catalog=drawer.getByRole('button',{name:'Cardápios',exact:true});
            if (await catalog.getAttribute('aria-expanded') !== 'true') await catalog.click();
            await drawer.getByRole('link',{name:'iFood',exact:true}).click();
            await page.waitForURL('**/empresa/cardapio?tab=ifood');
            await page.getByRole('navigation',{name:'Canal do cardápio'}).waitFor();
            await page.goto(url+path);
            await page.getByRole('button',{name:'Buscar funcionalidades'}).waitFor();
            // Browser event simulation, not a deployment or real device install.
            await page.evaluate(()=> {
              const event=new Event('beforeinstallprompt',{cancelable:true});
              Object.assign(event,{prompt:async()=>{},userChoice:Promise.resolve({outcome:'accepted'})});
              window.dispatchEvent(event);
            });
            const install=page.getByRole('region',{name:'Instalar Menu Flow Lojista'});
            await install.waitFor();
            await snap('install-notice');
            await install.getByRole('button',{name:'Instalar',exact:true}).click();
            await install.waitFor({state:'detached'});
          }
        }

        // Optional extended visual sweep in the disposable seeded environment.
        // Only navigate internal menu links; do not trigger operational actions.
        if (process.env.MF_VISUAL_FULL_AUDIT === '1' && ['SUPER_ADMIN','RESTAURANT_ADMIN','MANAGER','CUSTOMER'].includes(role)) {
          if (role === 'CUSTOMER') await page.goto(url + '/cliente');
          await page.locator('#conteudo-painel').waitFor({state:'attached'});
          const routes = await page.locator('#menu-painel nav a').evaluateAll(links => links.map(a=>a.getAttribute('href')).filter(Boolean));
          const prefix = {SUPER_ADMIN:'/admin',RESTAURANT_ADMIN:'/empresa',MANAGER:'/funcionario',CUSTOMER:'/cliente'}[role];
          for (const route of new Set(routes.filter(href=>href===prefix||href.startsWith(prefix+'/')))) {
            await page.goto(url + route);
            await page.locator('#conteudo-painel').waitFor({state:'attached'});
            await snap(role + '-visual-' + route.replace(/[^a-zA-Z0-9-]/g,'_'));
          }
          await page.goto(url + path);
        }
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
          const form = page.locator('form').filter({ hasText: 'Revisar e ajustar acessos' });
          await form.locator('summary').filter({ hasText: 'Revisar e ajustar acessos' }).click();
          const pause = form.getByRole('checkbox', { name: /Pausar e reativar a loja/ });
          const orders = form.getByRole('checkbox', { name: 'Consultar pedidos' });
          assert.equal(await pause.isChecked(), false);
          assert.equal(await orders.isChecked(), false);
          await pause.check();
          assert.equal(await orders.isChecked(), true);
          await orders.uncheck();
          assert.equal(await pause.isChecked(), false);
          await form.getByRole('searchbox', { name: /Pesquisar permiss/ }).fill('Estoque');
          assert.ok(await form.getByRole('checkbox', { name: 'Consultar saldo e mínimo' }).isChecked());
          assert.equal(await pause.count(), 0);
          await snap('team');
        }
        if (role === 'SUPER_ADMIN') {
          await page.getByText('Verificar serviço').click();
          await page.getByText('API e banco respondendo').waitFor();
          await page.goto(url+'/admin/cobrancas/mensalidades');
          await page.getByRole('button',{name:'Todas as competências'}).waitFor();
          assert.equal(await page.getByRole('button',{name:'Todas as competências'}).getAttribute('aria-pressed'),'true');
          const monthly = page.locator('section.mf-panel').filter({has:page.getByRole('heading',{name:'Histórico de mensalidades'})});
          await page.getByText('Cantina 1',{exact:true}).first().waitFor();
          assert.equal(await page.getByText('Cantina 1',{exact:true}).count(),2);
          await monthly.locator('article').getByText('Vencida',{exact:true}).waitFor();
          await snap('admin-billing-history');
          await page.goto(url+'/admin/restaurantes');
          await page.getByRole('link',{name:/1 mensalidade\(s\) vencida/}).waitFor();
          await page.getByRole('link',{name:/1 mensalidade\(s\) vencida/}).click();
          await page.waitForURL('**/admin/cobrancas/mensalidades?restaurantId=*');
          await page.getByRole('link',{name:'Ver todas as lojas'}).waitFor();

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
