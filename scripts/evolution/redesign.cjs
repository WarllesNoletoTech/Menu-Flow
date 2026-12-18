const assert = require('node:assert/strict');
const path = require('node:path');
const dir = process.env.EVIDENCE_DIR;
if (!dir || !path.isAbsolute(dir)) throw Error('EVIDENCE_DIR must be private and absolute');
const { chromium } = require('playwright-core');
const users = require(path.join(dir, 'mock.json'));
const url = 'http://localhost:3202';

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_BIN });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    async function snap(name, width) {
      await page.waitForTimeout(500);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= width, name + ': horizontal overflow');
      await page.screenshot({ path: path.join(dir, name + '.png') });
    }
    await page.goto(url+'/login');
    await snap('login-desktop',1440);
    await page.locator('input[type=email]').fill(users.RESTAURANT_ADMIN.email);
    await page.locator('input[type=password]').fill(users.RESTAURANT_ADMIN.password);
    await page.locator('button[type=submit]').first().click();
    await page.waitForURL(url+'/empresa/pedidos');
    await page.goto(url+'/empresa');
    await page.getByRole('heading',{name:'Visão geral',exact:true}).waitFor();
    const drawer=page.locator('#menu-painel');
    await snap('owner-desktop',1440);
    const group=drawer.getByRole('button',{name:'Cardápios',exact:true});
    if (await group.getAttribute('aria-expanded') !== 'true') await group.click();
    await drawer.getByRole('link',{name:'iFood',exact:true}).click();
    await page.waitForURL('**/empresa/cardapio?tab=ifood');
    await page.reload();
    await drawer.getByRole('link',{name:'iFood',exact:true}).waitFor();
    assert.equal(await group.getAttribute('aria-expanded'),'true');
    await drawer.getByRole('link',{name:'Menu Flow',exact:true}).click();
    await page.getByRole('button',{name:'Categorias',exact:true}).click();
    await page.waitForURL('**/empresa/cardapio?tab=categories');
    await page.getByRole('button',{name:'Recolher menu'}).click();
    await page.getByRole('button',{name:'Expandir menu'}).waitFor();
    await page.reload();
    await page.getByRole('button',{name:'Expandir menu'}).waitFor();
    await page.getByRole('button',{name:'Expandir menu'}).click();
    const delivery=drawer.getByRole('button',{name:'Entregas',exact:true});
    if (await delivery.getAttribute('aria-expanded') !== 'true') await delivery.click();
    await drawer.getByRole('link',{name:'Repasses e pagamentos'}).click();
    await page.waitForURL('**/empresa/entregadores?aba=financeiro');
    const sections=page.getByRole('navigation',{name:'Central de entregas'});
    await sections.getByRole('button',{name:'Financeiro',exact:true}).waitFor();
    assert.equal(await sections.getByRole('button',{name:'Financeiro',exact:true}).getAttribute('aria-current'),'page');
    await snap('owner-delivery-desktop',1440);
    await page.setViewportSize({width:768,height:1024});
    await page.goto(url+'/empresa');
    await page.getByRole('button',{name:'Abrir menu'}).click();
    await snap('owner-tablet-menu',768);
    await page.keyboard.press('Escape');
    await page.getByRole('button',{name:'Abrir menu'}).waitFor();
    await page.getByRole('button',{name:'Ativar tema escuro'}).click();
    await snap('owner-tablet-dark',768);
    await page.setViewportSize({width:360,height:800});
    await snap('owner-mobile-360',360);
    assert.deepEqual(errors,[]);
    console.log('Redesign browser: desktop 1440, tablet 768, mobile 360, navigation/persistence, catalog/delivery tabs, dark mode; no page errors');
  } finally { await browser.close(); }
})().catch(error=> { console.error(error); process.exitCode=1; });
