"""Tests isolated CSS contracts, not React pages. Requires Python playwright + Chromium."""
from pathlib import Path
import json, os
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]; D=ROOT/'docs/rc3'; E=D/'evidencias'; E.mkdir(exist_ok=True)
SIZES=[(320,568),(360,640),(360,800),(375,667),(375,812),(390,844),(393,852),(412,915),(414,896),(430,932),(600,960),(768,1024),(820,1180),(1024,768),(1024,1366),(1024,600),(1280,720),(1366,768),(1440,900),(1536,864),(1600,900),(1920,1080),(2560,1440),(3440,1440),(3840,2160),(568,320),(844,390),(667,375),(540,720),(280,653),(640,360)]
css=(ROOT/'Menu-Flow-frontend/app/globals.css').read_text(); html=(D/'layout-fixture.html').read_text().replace('</head>','<style>'+css+'</style></head>')
results=[]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 for w,h in SIZES:
  page=browser.new_page(viewport={'width':w,'height':h},has_touch=w<1024)
  page.set_content(html)
  overflow=page.evaluate('document.documentElement.scrollWidth > innerWidth + 1')
  table=page.locator('.mf-table-scroll').evaluate('(e)=>e.scrollWidth>=e.clientWidth && e.getBoundingClientRect().right<=innerWidth+1')
  page.locator('#details').click(); box=page.locator('#dialog').bounding_box(); modal=box['width']<=w+1 and box['height']<=h+1 and box['x']>=-1 and box['y']>=-1
  if (w,h)==(320,568): page.screenshot(path=str(E/'ensaio-dialogo-320x568.png'))
  page.keyboard.press('Escape'); escape=not page.locator('#dialog').is_visible()
  page.locator('#toggle').click(); dark=page.locator('#theme').get_attribute('data-theme')=='dark'
  dark_overflow=page.evaluate('document.documentElement.scrollWidth > innerWidth + 1')
  page.locator('input.field').first.fill('Valor preservado'); page.set_viewport_size({'width':h,'height':w}); preserved=page.locator('input.field').first.input_value()=='Valor preservado'; page.set_viewport_size({'width':w,'height':h})
  if w<1024:
   page.locator('#open').click(); drawer=page.locator('#drawer nav').evaluate('(e)=>e.scrollHeight>e.clientHeight'); page.locator('#close').click(); drawer=drawer and not page.locator('#drawer').is_visible()
  else: drawer=True
  page.evaluate("window.scrollTo({top:0,behavior:'instant'})")
  if (w,h) in [(320,568),(390,844),(768,1024),(1366,768),(3440,1440)]: page.screenshot(path=str(E/f'ensaio-{w}x{h}.png'))
  checks={'documento_sem_overflow':not overflow,'tabela_localizada':table,'dialogo_na_viewport':modal,'escape':escape,'tema':dark,'tema_sem_overflow':not dark_overflow,'campo_preservado_ao_girar':preserved,'menu_fixture':drawer}
  results.append({'viewport':[w,h], 'checks':checks,'ok':all(checks.values())}); page.close()
 browser.close()
(D/'resultados-css-isolado.json').write_text(json.dumps(results,indent=2,ensure_ascii=False)); print(f'{sum(r["ok"] for r in results)}/{len(results)} cenários CSS isolados; {sum(sum(r["checks"].values()) for r in results)}/{sum(len(r["checks"]) for r in results)} verificações'); print([r for r in results if not r['ok']]); raise SystemExit(0 if all(r['ok'] for r in results) else 1)
