"""Read-only route matrix on an isolated staging environment, NOT production.
Provide Playwright storage_state JSON per profile outside repository. No passwords logged.
Does not submit orders, payments, WhatsApp messages, or modify existing records.
"""
import os, json, re, sys
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]; BASE=os.environ.get('MF_STAGING_URL','').rstrip('/')
if not BASE or os.environ.get('MF_TEST_ENV_CONFIRMED')!='1':
 print('NÃO EXECUTADO: configure MF_STAGING_URL e MF_TEST_ENV_CONFIRMED=1 em ambiente isolado.');sys.exit(2)
if urlparse(BASE).hostname in ('menuflowapps.com','www.menuflowapps.com'): sys.exit('Produção bloqueada.')
SIZES=[(320,568),(360,640),(360,800),(375,667),(375,812),(390,844),(393,852),(412,915),(414,896),(430,932),(600,960),(768,1024),(820,1180),(1024,768),(1024,1366),(1024,600),(1280,720),(1366,768),(1440,900),(1536,864),(1600,900),(1920,1080),(2560,1440),(3440,1440),(3840,2160),(568,320),(844,390),(540,720),(280,653)]
D=Path(os.environ.get('MF_TEST_OUTPUT','responsive-results')); D.mkdir(parents=True,exist_ok=True)
rows=json.loads((ROOT/'docs/rc3/inventario-original.json').read_text()); routes=[r['rota'] for r in rows if r['rota']]; groups={
 'admin':[r for r in routes if r.startswith('/admin')], 'lojista':[r for r in routes if r.startswith('/empresa')],
 'garcom':[r for r in routes if r.startswith('/funcionario')], 'cozinha':[r for r in routes if r.startswith('/funcionario')], 'caixa':[r for r in routes if r.startswith('/funcionario')],
 'cliente':[r for r in routes if r.startswith('/cliente') and r!='/cliente/login']+['/[slug]'],
 'visitante':[r for r in routes if not r.startswith(('/admin','/empresa','/funcionario','/cliente'))]+['/cliente/login']}
slug=os.environ.get('MF_TEST_SLUG'); restaurant=os.environ.get('MF_TEST_RESTAURANT_ID'); track=os.environ.get('MF_TEST_TRACKING_PATH'); results=[]
with sync_playwright() as p:
 for engine in os.environ.get('MF_BROWSERS','chromium').split(','):
  try:
   browser=getattr(p,engine).launch(**({'executable_path':os.environ['CHROMIUM_PATH']} if engine=='chromium' and 'CHROMIUM_PATH' in os.environ else {}))
  except Exception as e: results.append({'browser':engine,'status':'não executado','reason':str(e)});continue
  for profile,paths in groups.items():
   state=os.environ.get('MF_STATE_'+profile.upper())
   if profile!='visitante' and (not state or not Path(state).is_file()): results.append({'browser':engine,'perfil':profile,'status':'não executado','reason':'storage_state ausente'});continue
   for w,h in SIZES:
    context=browser.new_context(viewport={'width':w,'height':h},has_touch=w<1024,**({'storage_state':state} if state else {})); page=context.new_page()
    for route in paths:
     path=route
     if '[slug]' in path:
      if not slug: results.append({'browser':engine,'perfil':profile,'rota':route,'viewport':[w,h],'status':'não executado','reason':'slug ausente'});continue
      path=path.replace('[slug]',slug)
     if '[id]' in path:
      if not restaurant: results.append({'browser':engine,'perfil':profile,'rota':route,'viewport':[w,h],'status':'não executado','reason':'ID ausente'});continue
      path=path.replace('[id]',restaurant)
     if '[orderNumber]' in path:
      if not track or not track.startswith('/acompanhar/'): results.append({'browser':engine,'perfil':profile,'rota':route,'viewport':[w,h],'status':'não executado','reason':'tracking ausente'});continue
      path=track
     errors=[]; listener=lambda error:errors.append(str(error)); page.on('pageerror',listener)
     try:
      response=page.goto(BASE+path,wait_until='domcontentloaded',timeout=20000)
      if profile not in ('visitante','cliente') or route.startswith('/cliente') and route!='/cliente/login': page.locator('#conteudo-painel').wait_for(timeout=12000)
      else: page.locator('main').first.wait_for(timeout=12000)
      page.wait_for_timeout(750)
      actual=urlparse(page.url).path.rstrip('/') or '/'; expected=urlparse(BASE+path).path.rstrip('/') or '/'
      overflow=page.evaluate('document.documentElement.scrollWidth-innerWidth')
      checks={'http':bool(response and response.ok),'rota':actual==expected,'sem_overflow':overflow<=1,'sem_pageerror':not errors}
      if w<1024 and page.get_by_role('button',name='Abrir menu',exact=True).count():
       page.get_by_role('button',name='Abrir menu',exact=True).click();checks['menu_abre']=page.locator('#menu-painel').is_visible();page.keyboard.press('Escape');checks['menu_fecha']=page.get_by_role('button',name='Abrir menu',exact=True).get_attribute('aria-expanded')=='false'
      if (w,h) in [(320,568),(390,844),(768,1024),(1366,768),(3440,1440)]: page.screenshot(path=str(D/f'{engine}-{profile}-{re.sub(r"[^a-zA-Z0-9_-]","_",route)}-{w}x{h}.png'))
      results.append({'browser':engine,'perfil':profile,'rota':route,'viewport':[w,h],'status':'aprovado' if all(checks.values()) else 'reprovado','checks':checks,'overflow_px':overflow})
     except Exception as e:results.append({'browser':engine,'perfil':profile,'rota':route,'viewport':[w,h],'status':'reprovado','reason':type(e).__name__})
     finally:page.remove_listener('pageerror',listener)
    context.close()
  browser.close()
(D/'results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2));print({s:sum(r['status']==s for r in results) for s in ('aprovado','reprovado','não executado')});sys.exit(1 if any(r['status']!='aprovado' for r in results) else 0)
