"""Run from any directory with Python + Playwright Chromium installed."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import math
import os
from pathlib import Path
import tempfile
import threading
import time
from zipfile import ZipFile
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
FILES = set(json.loads((ROOT / 'assets/manifest.json').read_text())['files'])
BIOMES = ['forest', 'lava', 'glacier', 'desert', 'sunken', 'mushroom', 'crystal', 'clockwork']
MOCK = b"""
window.sdkTime=performance.now()
window.counts={ready:0,start:0,stop:0,ad:0}
window.YaGames={init:async()=>({
  environment:{i18n:{lang:'en'}},
  features:{
    LoadingAPI:{ready(){counts.ready++;window.atReady=window.checkStartup?.()}},
    GameplayAPI:{start(){counts.start++},stop(){counts.stop++}}
  },
  adv:{showRewardedVideo({callbacks:c}){
    counts.ad++; c.onOpen()
    if(window.failAd){c.onError();return}
    c.onRewarded(); c.onClose()
  }}
})}
"""


class Server(SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def log_message(self, *args):
        pass

    def do_GET(self):
        if self.path != '/sdk.js':
            return super().do_GET()
        time.sleep(1.5)
        self.send_response(200)
        self.send_header('Content-type', 'text/javascript')
        self.send_header('Content-Length', str(len(MOCK)))
        self.end_headers()
        self.wfile.write(MOCK)


def check_hud(page):
    w,h = page.viewport_size['width'],page.viewport_size['height']
    assert not page.locator('#controls,#dial,#aimLeft,#aimRight,#angle,#fire').count()
    buttons = page.locator('main button:visible').evaluate_all(
        'els=>els.map(e=>[e.id,e.getBoundingClientRect()])')
    assert [key for key,_ in buttons] == ['pause','undo','hint','super','restart']
    for key,r in buttons:
        assert min(r['width'],r['height']) >= 44, (key,r)
    rack = page.locator('#actions').bounding_box()
    assert rack['y'] + rack['height'] <= h-(60 if h>w else 0), rack
    board = page.locator('#arena').bounding_box()
    assert board['height'] >= {(360,640):430,(360,580):370}.get((w,h),1), board


def target(page, angle=90, distance=0):
    # Use the real canvas backing store, including fractional CSS scaling.
    return page.locator('#arena').evaluate("""(c,[a,d])=>{
      const r=c.getBoundingClientRect(), u=Math.min(c.width/7.64,c.height/10.64)
      return [r.x+r.width*(.5+d*Math.cos(a)*u/c.width),
              r.y+r.height*(.5+(4.35-d*Math.sin(a))*u/c.height)]
    }""", [math.radians(angle), distance])


def launch_hint(page, angle=None):
    page.tap('#hint')
    page.wait_for_selector('#arena[data-hint="true"][data-aim="false"]')
    if angle is not None:
        page.wait_for_function('a=>Math.abs(window.barrel-a)<1e-8',arg=angle)
    page.touchscreen.tap(*target(page))
    page.wait_for_selector('#arena[data-flight="true"][data-hint="false"]')
    page.wait_for_selector('#arena[data-flight="false"]')


def smoke(browser, url, w, h, out):
    mobile = w < 1000
    ctx = browser.new_context(viewport=dict(width=w, height=h), has_touch=mobile,
                              is_mobile=mobile, device_scale_factor=3 if mobile else 1)
    page = ctx.new_page()
    page.set_default_timeout(4500)
    errors = []
    requests = []
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('requestfailed', lambda r: errors.append(r.url))
    page.on('request', lambda r: requests.append(r.url))
    page.on('response', lambda r: errors.append(str(r.status)+' '+r.url) if r.status >= 400 else None)
    page.add_init_script("localStorage.setItem('ricochet-architect', JSON.stringify({unlockedLevel:64}))")
    page.add_init_script("""
      window.decoded = new Set()
      const images=new Map(), backgrounds=[]
      let firstFrame=null, grain=0
      const context=CanvasRenderingContext2D.prototype, pixels=context.createImageData
      context.createImageData=function(...args){
        if(args[0]===476 && args[1]===680)grain++
        return pixels.apply(this,args)
      }
      const clear=context.clearRect
      context.clearRect=function(...args){
        if(this.canvas.id==='arena' && !firstFrame)
          firstFrame={bg:window.background,decoded:decoded.size}
        return clear.apply(this,args)
      }
      window.checkStartup=()=>({
        hidden:document.querySelector('#loading').hidden, firstFrame, backgrounds:[...backgrounds],
        grain, loaded:[...images].filter(([k,img])=>img.complete && img.naturalWidth>0).map(([k])=>k)
      })
      window.decoding = 0
      const decode = Image.prototype.decode
      Image.prototype.decode = async function(){
        window.decoding++
        try {
          await decode.call(this)
          const file=new URL(this.src).pathname.slice('/assets/'.length)
          images.set(file,this)
          decoded.add(file)
        } finally {
          window.decoding--
        }
      }
      const draw = CanvasRenderingContext2D.prototype.drawImage
      CanvasRenderingContext2D.prototype.drawImage = function(img,...args){
        draw.call(this,img,...args)
        if(this.canvas.id==='arena' && img.src?.includes('/cannons/barrel_')){
          const {a,b}=this.getTransform()
          window.barrelAngle=90-Math.atan2(b,a)*180/Math.PI
        }
        if(this.canvas.id==='scene' && img.src){
          window.background=new URL(img.src).pathname
          backgrounds.push(window.background)
        }
      }
    """)
    page.goto(url, wait_until='domcontentloaded')
    board = page.locator('#arena')
    page.wait_for_function("document.querySelector('#arena').dataset.painted")
    assert page.evaluate('document.documentElement.lang') == 'ru'
    assert page.evaluate('!window.sdkTime')
    first = float(board.get_attribute('data-painted'))
    assert board.evaluate("""c=>c.width<=2*c.clientWidth+1 &&
      c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data[3]===255""")
    page.wait_for_function("document.documentElement.lang==='en' && counts.ready===1")
    sdk = page.evaluate('window.sdkTime')
    assert first < sdk
    assert page.evaluate('counts.ready===1 && counts.start===1 && !counts.stop')
    startup=page.evaluate('atReady')
    bg='/assets/bg/bg_forest'+('_mobile' if h>w else '')+'.webp'
    assert startup['hidden'] and startup['firstFrame']==dict(bg=bg,decoded=17), startup
    assert startup['backgrounds']==[bg] and not startup['grain'], startup
    assert not any('manifest.json' in r for r in requests)
    check_hud(page)
    # Observe the actual outgoing segment independently of the drawn barrel.
    page.evaluate("""async ()=>{
      const {Playback}=await import('./src/render/playback.js?v=18')
      const {Renderer}=await import('./src/render/renderer.js?v=18')
      const render=Renderer.prototype.draw
      Renderer.prototype.draw=function(model,...args){
        render.call(this,model,...args)
        window.rendered=model
        window.effects=this.effects
      }
      const advance=Playback.prototype.advance
      window.shots=[]
      Playback.prototype.advance=function(...args){
        if(!this.age){
          const s=this.shot.segments[0]
          shots.push(Math.atan2(s.y-s.y2,s.x2-s.x)*180/Math.PI)
        }
        return advance.apply(this,args)
      }
    }""")

    def layout():
        check_hud(page)
        overflow = page.evaluate("""() => {
          const d=document.documentElement
          return [d.scrollWidth-innerWidth,d.scrollHeight-innerHeight,
           [...document.querySelectorAll('main button,#arena,#status,#actions')].filter(e=>{
            const b=e.getBoundingClientRect()
            return b.x<0 || b.y<0 || b.right>innerWidth || b.bottom>innerHeight ||
                   e.scrollWidth>e.clientWidth+1 || e.scrollHeight>e.clientHeight+1
           }).map(e=>e.id)]
        }""")
        assert overflow == [0, 0, []], overflow

    def wait(key, val):
        page.wait_for_function("([k,v])=>document.querySelector('#arena').dataset[k]===v",
                               arg=[key, str(val)])

    def click(key):
        page.locator('#'+key).click()

    def art(n):
        biome = BIOMES[(n-1)//8]
        bg = f'bg/bg_{biome}{"_mobile" if h>w else ""}.webp'
        try:
            page.wait_for_function("bg=>!window.decoding && window.background==='/assets/'+bg", arg=bg)
        except Exception:
            print('Art unavailable', n, bg, errors, page.evaluate('[window.background,window.decoding]'),
                  set(webps()) - set(page.evaluate('[...decoded]')))
            raise
        page.evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))')
        if w in (360, 1280):
            page.screenshot(path=out / f'biome{n}-{w}.png', scale='css')

    def webps():
        return [urlparse(u).path[len('/assets/'):] for u in requests if urlparse(u).path.endswith('.webp')]

    art(1)
    initial = webps()
    assert len(initial) == 20 and all(k.startswith('ui/') or 'forest' in k for k in initial), initial
    later={'mobs/forest_2.webp','mobs/forest_3.webp','tiles/forest_wedge.webp'}
    assert set(initial)-later <= set(startup['loaded']) and page.evaluate('checkStartup().backgrounds')==[bg]
    size = sum((ROOT / 'assets' / k).stat().st_size for k in initial)
    layout()
    box = board.bounding_box()
    x, y = box['x']+box['width']*.45, box['y']+box['height']*.68
    session = ctx.new_cdp_session(page) if mobile else None
    cx,cy = target(page)

    def pointer(kind, a=x, b=y, timestamp=None):
        if mobile:
            points = [] if kind in ('End','Cancel') else [dict(x=a, y=b)]
            session.send('Input.dispatchTouchEvent', dict(type='touch'+kind,
                         touchPoints=points, timestamp=timestamp if timestamp is not None else time.time()))
        else:
            page.mouse.move(a, b)
            if kind == 'Start':
                page.mouse.down()
            if kind == 'End':
                page.mouse.up()

    def check_angle(degrees, tolerance=.2):
        page.wait_for_function('([d,t])=>Math.abs(window.barrelAngle-d)<t',
                               arg=[degrees, tolerance])

    def no_shot():
        assert board.evaluate("""c=>['aim','cancel','flight'].every(k=>c.dataset[k]==='false')
            && c.dataset.balls==='4' && !document.querySelector('#restart').disabled""")

    def flight(expected):
        wait('flight','true')
        wait('aim','false')
        wait('flight','false')
        angle = page.evaluate('shots.at(-1)')
        assert abs(angle-expected)<1e-8, (angle,expected)

    def gesture(cancel=False, degrees=63, snapped=None):
        a,b = target(page,degrees,3)
        expected = degrees if snapped is None else snapped
        pointer('Start')
        pointer('Move', a, b)
        wait('aim', 'true')
        assert page.locator('#actions button:disabled').count() == 4
        check_angle(expected,1e-8 if mobile or snapped is not None else .2)
        if cancel:
            a,b = target(page,-45,.8)
            pointer('Move', a, b)
            wait('aim', 'false')
            wait('cancel','true')
        pointer('End', a, b)
        if cancel:
            no_shot()
        elif mobile or snapped is not None:
            flight(expected)
        else:
            wait('flight','true')
            wait('flight','false')

    if mobile:
        # A zero-motion tap and an interrupted preview both cost nothing.
        t = time.time()
        pointer('Start',cx,cy-100,t)
        pointer('End',timestamp=t+.035)
        no_shot()
        pointer('Start',cx-60,cy-60)
        check_angle(135,.5)
        pointer('Cancel')
        no_shot()
        gesture(cancel=True)

        # Start in the free margin. Cancel at the axle and resume above it.
        pointer('Start',box['x']-6,cy-90)
        wait('aim','true')
        pointer('Move',cx,cy)
        wait('cancel','true')
        wait('aim','false')
        pointer('Move',cx,cy-110)
        wait('cancel','false')
        wait('aim','true')
        check_angle(90)
        pointer('Cancel')
        no_shot()

        # CDP timestamps isolate lift-off from rendering and host scheduling.
        t = time.time()
        pointer('Start',cx-60,cy-110,t)
        pointer('Move',cx,cy-110,t+.020)
        check_angle(90,1e-8)
        page.wait_for_timeout(100)
        pointer('Move',cx+8,cy-110,t+.120)
        check_angle(90-math.degrees(math.atan2(8,110)))
        pointer('End',timestamp=t+.138)
        flight(90)
        click('undo')
        no_shot()

        # A deliberate stationary hold also shoots.
        pointer('Start',cx,cy-110)
        page.wait_for_timeout(155)
        pointer('End')
        flight(90)
        click('undo')
        no_shot()
        for active in (True,False):
            page.locator('#super').tap()
            assert ('active' in page.locator('#super').get_attribute('class')) == active
        click('pause')
        click('resume')
        no_shot()
    else:
        # Press without moving. Cross the original press point in both directions.
        pointer('Start', cx, cy-200)
        wait('aim', 'true')
        check_angle(90)
        pointer('Move', cx+1, cy-199)
        check_angle(89.71)
        pointer('Move', cx-100, cy-100)
        check_angle(135)
        pointer('Move', cx, cy)
        wait('aim', 'false')
        pointer('Move', cx+box['width'], cy-10)
        check_angle(12)
        pointer('Move', cx-box['width'], cy-10)
        check_angle(168)
        pointer('Move', cx, cy-200)
        check_angle(90)
        page.keyboard.press('ArrowLeft')
        check_angle(90.1, .05)
        page.keyboard.press('Escape')
        page.mouse.up()
        wait('aim', 'false')
        wait('balls', 4)
        pointer('Start', cx, cy+5)
        pointer('Move', cx+100, cy-100)
        check_angle(45)
        page.evaluate("window.dispatchEvent(new Event('blur'))")
        page.mouse.up()
        page.evaluate("window.dispatchEvent(new Event('focus'))")
        wait('aim', 'false')
        wait('balls', 4)
        pointer('Start', cx, cy-200)
        page.keyboard.press('ArrowRight')
        check_angle(89.9, .05)
        page.mouse.up()
        wait('flight', 'true')
        check_angle(89.9, .05)
        wait('flight', 'false')
        wait('balls', 3)
        click('undo')
        wait('balls', 4)
        gesture(cancel=True)
    wait('balls', 4)
    gesture()
    wait('balls', 3)
    wait('prisms', 1)
    # Wait for the impact sparks to disappear before sampling the crystal body.
    page.wait_for_function('!rendered.flight && !effects.active')
    crystal=board.evaluate("""c=>{
      const p=rendered.state.prisms.find(p=>p.id==='56:L')
      if(!p || rendered.state.id!==1 || rendered.aim || rendered.hint)return 0
      const u=Math.min(c.width/7.64,c.height/10.64)
      const x=c.width/2+(p.x-3.5)*u, y=c.height/2+(p.y-5)*u
      const data=c.getContext('2d').getImageData(x-.24*u,y-.26*u,.27*u,.52*u).data
      let cyan=0
      for(let i=0;i<data.length;i+=4)
        if(data[i]<70 && data[i+1]>210 && data[i+2]>195 && data[i+3]===255)cyan++
      return cyan/(u*u)
    }""")
    assert crystal>.01, ('missing crystal 56:L',crystal)
    click('hint')
    wait('hint', 'true')
    click('undo')
    wait('balls', 4)
    wait('prisms', 0)
    click('hint')
    wait('hint', 'true')
    wait('aim','false')
    hint = page.evaluate("""async ()=> (await import('./src/core/levels.mjs?v=18')).levels[0].hintAngle""")
    check_angle(hint,1e-8)
    gesture(degrees=hint+2.5,snapped=hint)
    wait('hint', 'false')
    click('restart')
    wait('balls', 4)
    wait('prisms', 0)
    click('super')
    assert 'active' in page.locator('#super').get_attribute('class')
    gesture()
    wait('victoryPending', 'true')
    assert page.locator('#overlay').is_hidden()
    assert page.locator('#actions button:disabled').count() == 4
    page.keyboard.press('z')
    wait('balls', 3)
    page.locator('#next').wait_for()
    wait('victoryPending', 'false')
    if mobile:
        click('next')
    else:
        page.keyboard.press('Enter' if w == 1280 else 'Space')
    wait('level', 2)
    assert page.evaluate('counts.ad===2')
    page.evaluate('window.failAd=true')
    click('hint')
    page.locator('#toast').wait_for()
    wait('hint', 'false')
    page.evaluate('window.failAd=false')
    click('pause')
    click('sound')
    assert page.evaluate("JSON.parse(localStorage.getItem('ricochet-architect')).userMute")
    for lang in ['tr','en','ru']:
        page.get_by_role('button', name=lang.upper(), exact=True).click()
        assert page.evaluate('document.documentElement.lang') == lang
        layout()
    click('resume')
    for n in [9, 10, 12, 16, 17, 19, 20, 24, 25, 29, 32, 33, 35, 41, 43, 49, 51, 57, 60, 64, 1]:
        click('pause')
        click('map')
        assert page.locator('button[data-chapter]').count() == 8
        assert page.locator('.atlas header b').inner_text().endswith(' / 192')
        page.locator(f'button[data-chapter="{(n-1)//8+1}"]').click()
        page.locator(f'button[data-level="{n}"]').click()
        wait('level', n)
        art(n)
        if n in [33, 35, 41, 43, 49, 51, 57]:
            lesson = page.locator('#lesson')
            assert lesson.is_visible()
            assert lesson.evaluate('e=>e.getBoundingClientRect().left>=0 && e.getBoundingClientRect().right<=innerWidth')
        if mobile and n in (1, 9, 17, 25, 33, 41, 49, 57):
            gesture(degrees=90)
        layout()
    expected = {k for k in FILES if not k.startswith('bg/') or k.endswith('_mobile.webp') == (h>w)}
    assert set(webps()) == expected and len(webps()) == len(expected), (expected-set(webps()), webps())
    decoded = set(page.evaluate('[...decoded]'))
    assert decoded == expected, expected-decoded
    if w == 1280:
        page.evaluate('window.Worker=undefined')
        gesture()
        click('hint')
        wait('hint', 'true')
        page.keyboard.press('z')
        wait('balls', 4)
        gesture()
        page.keyboard.press('r')
        wait('balls', 4)
    page.keyboard.press('Space')
    page.locator('#resume').wait_for()
    page.keyboard.press('Escape')
    page.locator('#resume').wait_for(state='hidden')
    assert page.evaluate('counts.ready===1 && counts.start===counts.stop+1')
    if w == 360:
        page.set_viewport_size(dict(width=h, height=w))
        page.wait_for_function("window.background==='/assets/bg/bg_forest.webp'")
        page.set_viewport_size(dict(width=w, height=h))
        page.wait_for_function("window.background==='/assets/bg/bg_forest_mobile.webp'")
        assert webps()[len(expected):] == ['bg/bg_forest.webp']
        layout()
    page.evaluate("window.dispatchEvent(new Event('blur'))")
    assert page.evaluate('counts.start===counts.stop')
    assert all(r.startswith(url) for r in requests)
    version = json.loads((ROOT / 'assets/manifest.json').read_text())['version']
    for request in requests:
        resource = urlparse(request)
        if resource.path.startswith(('/src/', '/assets/')) or resource.path == '/style.css':
            assert resource.query == f'v={version}', request
    assert not errors, errors
    print(f'PASS {w}x{h} frame={first:.1f}ms SDK={sdk:.1f}ms initial={len(initial)}/{size}B '
          f'decoded={len(decoded)} sprites@ready=OK prism56:L={crystal:.3f} '
          f'errors=0 overflow=0 failed=0 HTTP>=400=0 external=0', flush=True)
    ctx.close()
    return decoded


def offline(browser, url):
    ctx = browser.new_context()
    page = ctx.new_page()
    page.set_default_timeout(5000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.route('**/sdk.js', lambda r: r.fulfill(
        status=200, content_type='text/javascript',
        body="window.YaGames={init:()=>new Promise(()=>{})}"))
    page.on('requestfailed', lambda r: errors.append(r.url))
    page.on('request', lambda r: errors.append(r.url) if not r.url.startswith(url) else None)
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script("localStorage.setItem('ricochet-architect','{')")
    page.goto(url)
    page.locator('#pause').click()
    page.locator('#map').click()
    assert page.locator('button[data-level]:enabled').count() == 1
    page.locator('button[data-level="1"]').click()
    page.locator('#hint').click()
    page.wait_for_function("document.querySelector('#arena').dataset.hint==='true'")
    elapsed = page.evaluate('performance.now()')
    assert 2990 <= elapsed < 4800, elapsed
    assert not errors, errors
    print(f'PASS timeout mock={elapsed:.0f}ms, corrupt storage, only level 1 open')
    ctx.close()


def legacy_campaign(browser, url):
    ctx = browser.new_context(viewport=dict(width=360,height=580), is_mobile=True, has_touch=True)
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.on('request', lambda r: errors.append(r.url) if not r.url.startswith(url) else None)
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on('requestfailed', lambda r: errors.append(r.url))
    page.route('**/sdk.js', lambda r: r.fulfill(body=MOCK, content_type='text/javascript'))
    page.add_init_script("""localStorage.setItem('ricochet-architect',JSON.stringify({
      stars:Array(32).fill(3),unlockedLevel:32,language:'ru',stock:1,userMute:true}))""")
    page.goto(url)
    page.wait_for_function('counts.ready===1 && document.querySelector("#loading").hidden')
    check_hud(page)
    page.tap('#pause')
    page.tap('#map')
    assert page.locator('.atlas header b').inner_text() == '96 / 192'
    page.tap('[data-chapter="5"]')
    assert page.locator('button[data-level]:enabled').count() == 1
    page.tap('button[data-level="33"]')
    for _ in range(2):
        launch_hint(page)
    page.wait_for_selector('#next')
    save = page.evaluate("JSON.parse(localStorage.getItem('ricochet-architect'))")
    assert save['stars'] == [3]*33+[0]*31 and save['unlockedLevel'] == 34
    assert save['stock'] == 1 and save['userMute']
    assert not errors, errors
    ctx.close()
    print('PASS legacy save 32 -> 33 -> 34, 99/192 stars')


def release_root(target):
    archive = ROOT / 'ricochet-architect.zip'
    if not archive.exists():
        return ROOT
    expected = {'index.html','style.css','assets/manifest.json'} | {'assets/'+k for k in FILES}
    expected.update(p.relative_to(ROOT).as_posix() for p in (ROOT / 'src').rglob('*.mjs'))
    expected.update(p.relative_to(ROOT).as_posix() for p in (ROOT / 'src').rglob('*.js'))
    with ZipFile(archive) as z:
        assert z.testzip() is None and set(z.namelist()) == expected and len(z.namelist()) == len(expected)
        for name in expected:
            assert z.read(name) == (ROOT / name).read_bytes(), 'Rebuild ZIP for '+name
        z.extractall(target)
    print('PASS unpacked ZIP matches working files, testing extracted build')
    return target


def main():
    out = Path(tempfile.gettempdir())
    if out.name != 'astra_ra_cartoon':
        out = out / 'astra_ra_cartoon'
    out.mkdir(exist_ok=True)
    os.environ['TEMP'] = os.environ['TMP'] = str(out)
    with tempfile.TemporaryDirectory(dir=out) as folder:
        test_build(release_root(Path(folder)), out)


def test_build(root, out):
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Server, directory=str(root)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            decoded = set()
            for w,h in [(360,580), (360,640), (390,844), (740,360), (1280,720), (1920,1080)]:
                decoded.update(smoke(browser, f'http://127.0.0.1:{server.server_port}/', w,h,out))
            assert decoded == FILES and len(decoded) == 112
            print('PASS 112/112 WebP, portrait and landscape backgrounds')
            print('PASS 15/15 language layouts + 360x580, 8 chapters')
            from verify_map import meta
            meta(browser, f'http://127.0.0.1:{server.server_port}/', [])
            legacy_campaign(browser, f'http://127.0.0.1:{server.server_port}/')
            offline(browser, f'http://127.0.0.1:{server.server_port}/')
            browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == '__main__':
    main()
