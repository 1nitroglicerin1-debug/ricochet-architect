"""Browser integration for the chapter map, Endless and SDK break points."""
import argparse
from functools import partial
from http.server import ThreadingHTTPServer
import json
import math
from pathlib import Path
import threading

from playwright.sync_api import sync_playwright
from smoke import Server, ROOT, check_hud, target, launch_hint

SDK = """
const draw=CanvasRenderingContext2D.prototype.drawImage
CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
  draw.call(this,img,...args)
  if(this.canvas.id==='arena' && img.src?.includes('/cannons/barrel_')){
    const {a,b}=this.getTransform()
    window.barrel=90-Math.atan2(b,a)*180/Math.PI
  }
}
window.log={start:0,stop:0,scores:[],ads:0,rewards:0}
window.events={}
window.shift=0
const now=Date.now.bind(Date)
Date.now=()=>now()+shift
window.YaGames={init:async()=>({
  features:{GameplayAPI:{start(){log.start++},stop(){log.stop++}}},
  on(name,cb){events[name]=cb},
  getPlayer:async()=>({isAuthorized:()=>true}),
  getLeaderboards:async()=>({setLeaderboardScore:(...args)=>log.scores.push(args)}),
  adv:{
    showFullscreenAdv({callbacks:c}){log.ads++; c.onOpen(); c.onClose(true)},
    showRewardedVideo({callbacks:c}){
      log.rewards++; c.onOpen()
      if(!window.rejectReward)c.onRewarded()
      c.onClose()
    }
  }
})}
"""
KEY = 'ricochet-architect'
SAVE = "JSON.parse(localStorage.getItem('ricochet-architect'))"


def open_game(browser, url, w, h, lang, unlocked, errors):
    mobile = w < 1000
    page = browser.new_page(viewport=dict(width=w, height=h), has_touch=mobile,
                            is_mobile=mobile, device_scale_factor=2 if mobile else 1)
    page.set_default_timeout(6000)
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('requestfailed', lambda r: errors.append(r.url))
    page.on('request', lambda r: errors.append(r.url) if not r.url.startswith(url) else None)
    page.on('response', lambda r: errors.append((r.status, r.url)) if r.status >= 400 else None)
    page.route('**/sdk.js', lambda r: r.fulfill(body=SDK, content_type='text/javascript'))
    old = dict(language=lang, userMute=True, unlockedLevel=unlocked, stock=0,
               stars=([3,3,2,1,3,3,3,3,2,1,3,2][:unlocked-1]+[0]*32)[:32])
    page.add_init_script(f"""if(!localStorage.getItem('{KEY}'))
        localStorage.setItem('{KEY}',JSON.stringify({json.dumps(old)}))""")
    page.goto(url)
    page.wait_for_function('window.log?.start===1')
    check_hud(page)
    return page, old


def layout(page):
    check_hud(page)
    problems = page.evaluate(r"""() => {
      const bad=[]
      const d=document.documentElement
      if(d.scrollWidth>innerWidth || d.scrollHeight>innerHeight)bad.push('document')
      if(d.lang!=='ru' && /\p{Script=Cyrillic}/u.test(document.body.innerText))bad.push('language')
      for(const e of document.querySelectorAll('button,#arena,#status,section,nav,header,.map-field')){
        const r=e.getBoundingClientRect()
        if(!r.width)continue
        if(r.left<0 || r.top<0 || r.right>innerWidth+1 || r.bottom>innerHeight+1 ||
          e.scrollWidth>e.clientWidth+1 || e.scrollHeight>e.clientHeight+1)
          bad.push([e.id,e.className,e.innerText,r,e.scrollWidth,e.clientWidth,e.scrollHeight,e.clientHeight])
        if(e.matches('.map-node') && document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)!==e)
          bad.push(e.innerText)
      }
      return bad
    }""")
    assert not problems, problems


def atlas(browser, url, out, errors):
    for w,h in [(1280,720),(360,640),(360,580),(640,360)]:
        for lang in ('ru','en','tr'):
            page,old = open_game(browser,url,w,h,lang,6 if lang=='ru' else 13,errors)
            click = page.tap if w<1000 else page.click
            click('#pause')
            click('#map')
            assert page.evaluate('log.start===log.stop && log.start===1')
            assert page.locator('.atlas header b').inner_text()==f"{sum(old['stars'])} / 192"
            assert page.locator('.atlas nav small').first.inner_text()==f"{sum(old['stars'][:8])} / 24"
            assert page.locator('.map-field .trail path').count()>=1
            if out and lang=='ru' and h in (720,640):
                page.wait_for_function("document.querySelector('.map-field>canvas').width>300")
                page.mouse.move(0,0)
                page.screenshot(path=out/('map_mobile.png' if w==360 else 'map_desktop.png'))
            assert page.locator('.atlas nav button').count()==8
            assert page.locator('#daily strong').inner_text()=='!'
            click('#styles')
            assert page.locator('canvas[data-trail]').count()==5
            layout(page)
            click('#closeStyles')
            for chapter in range(1,9):
                click(f'button[data-chapter="{chapter}"]')
                assert page.locator('button[data-level]').count()==8
                for n in range(8*chapter-7,8*chapter+1):
                    assert page.locator(f'button[data-level="{n}"]').is_enabled()==(n<=old['unlockedLevel'])
                layout(page)
            assert page.evaluate('log.start===log.stop && log.start===1')
            click('#back')
            assert page.evaluate('log.start===2 && log.stop===1')
            click('#pause')
            click('#map')
            n=old['unlockedLevel']
            click(f'button[data-chapter="{(n-1)//8+1}"]')
            click(f'button[data-level="{n}"]')
            page.wait_for_selector(f'#arena[data-level="{n}"]')
            assert page.evaluate('log.start===3 && log.stop===2')
            click('#pause')
            click('#map')
            click('#endless')
            page.wait_for_selector('#arena[data-wave="1"]')
            layout(page)
            assert not errors,errors
            page.context.close()
        print(f'PASS map {w}x{h} RU/EN/TR 8 chapters, API, launch, overflow=0',flush=True)


def meta(browser,url,errors):
    # A legacy, partially completed campaign. Earn a style, then exercise the
    # alternate unlock, a rejected reward, F5 and a full daily solution.
    page,old=open_game(browser,url,360,580,'tr',13,errors)
    tap=page.tap

    def menu():
        tap('#pause')
        tap('#map')
        layout(page)
        tap('#styles')
        layout(page)
        assert page.locator('[data-trail]').count()==5

    def reload():
        page.wait_for_load_state('networkidle')
        page.reload()
        page.wait_for_function('!!window.events?.game_api_pause && document.querySelector("#loading").hidden')

    menu()
    tap('[data-style="comet"] button')
    assert page.evaluate(SAVE+'.orbStyle')=='comet'
    page.evaluate('window.rejectReward=true')
    tap('#unlockSolar')
    assert page.evaluate(SAVE+'.prismAdViews')==0
    page.evaluate('window.rejectReward=false')
    tap('#unlockSolar')
    assert '1/2' in page.locator('#unlockSolar').inner_text()
    reload()
    menu()
    assert page.locator('[data-style="comet"].equipped').count()==1
    assert '1/2' in page.locator('#unlockSolar').inner_text()
    tap('#unlockSolar')
    assert page.evaluate(SAVE+'.prismAdViews')==2
    assert page.evaluate(SAVE+'.orbStyle')=='solar'
    assert page.locator('#unlockSolar').count()==0
    tap('#closeStyles')
    date=page.locator('#daily small').inner_text()
    assert page.locator('#daily strong').inner_text()=='!'
    tap('#daily')
    page.wait_for_selector('#arena[data-level="daily"]')
    layout(page)
    assert page.evaluate('log.start===log.stop+1')
    angles=page.evaluate("""async date=>{
      const {generateDaily}=await import('./src/core/daily.mjs?v=18')
      return generateDaily(date).solution
    }""",date)
    for i,angle in enumerate(angles):
        launch_hint(page,angle)
        run=page.evaluate(SAVE+'.dailyRun')
        assert abs(math.degrees(run['shots'][-1]['angle'])-angle)<1e-8
        if not i:
            reload()
            assert page.evaluate(SAVE+'.dailyRun')==run
            assert page.evaluate(SAVE+'.orbStyle')=='solar'
            page.wait_for_selector('#arena[data-level="daily"]')
    page.wait_for_selector('.streaks')
    assert page.evaluate('log.start===log.stop')
    layout(page)
    save=page.evaluate(SAVE)
    assert save['dailyCompletedDate']==date
    assert save['dailyStreak']==save['dailyBestStreak']==save['dailyTotalSolved']==1
    assert save['stars'][:32]==old['stars'] and save['unlockedLevel']==old['unlockedLevel']
    assert save['endlessBestWave']==0 and not save['endlessRun']
    tap('#map')
    assert page.evaluate('log.ads')==0
    assert page.locator('#daily strong').inner_text()=='✓ 1'
    layout(page)
    reload()
    page.wait_for_selector('.streaks')
    assert page.evaluate(SAVE+'.dailyTotalSolved')==1
    assert page.evaluate('log.start===log.stop')
    page.evaluate('shift+=91000')
    tap('#map')
    assert page.evaluate('log.ads')==1
    tap('button[data-level="13"]')
    assert page.evaluate('log.ads')==1
    assert page.evaluate(SAVE+'.dailyRun') is None
    page.wait_for_load_state('networkidle')
    page.context.close()
    assert not errors,errors
    print('PASS Daily, 0° drift, streak, F5, styles, rejected ad, 2 rewards, cooldowns, campaign unchanged',flush=True)


def endless(browser,url,errors):
    page,old=open_game(browser,url,360,640,'en',3,errors)
    tap=page.tap
    tap('#pause')
    tap('#map')
    assert page.locator('#endless').is_disabled()
    assert '3' in page.locator('#endless').inner_text()
    tap('button[data-level="3"]')
    cdp=page.context.new_cdp_session(page)

    def shoot(angle):
        x,y=target(page,angle,3)
        cx,cy=target(page)
        cdp.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[dict(x=cx-35,y=cy-45)]))
        cdp.send('Input.dispatchTouchEvent',dict(type='touchMove',touchPoints=[dict(x=x,y=y)]))
        page.wait_for_selector('#arena[data-aim="true"]')
        assert page.locator('#actions button:disabled').count()==4
        page.wait_for_function('a=>Math.abs(window.barrel-a)<1e-8',arg=angle)
        cdp.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
        page.wait_for_selector('#arena[data-flight="true"]')
        fired=page.evaluate(SAVE+'.endlessRun?.shots.at(-1)?.angle')
        if fired is not None:
            assert abs(math.degrees(fired)-angle)<1e-8
        page.wait_for_selector('#arena[data-flight="false"]')

    for a in [61.4,62.8,62.6]:
        shoot(a)
    page.wait_for_selector('#next')
    tap('#map')
    assert page.locator('#endless').is_enabled()
    tap('#endless')
    saved=page.evaluate(SAVE)
    assert saved['unlockedLevel']==4 and saved['stars'][:3]==[3,3,3]
    assert all(saved[k]==old[k] for k in ('stock','language','userMute'))
    for wave in (1,2):
        page.wait_for_selector(f'#arena[data-wave="{wave}"]')
        route=page.evaluate("""async run=>{
          const {generateWave}=await import('./src/core/endless.mjs?v=18')
          return generateWave(run.seed,run.wave).solution
        }""",page.evaluate(SAVE+'.endlessRun'))
        for i,a in enumerate(route):
            launch_hint(page,a)
            fired=page.evaluate(SAVE+'.endlessRun.shots.at(-1).angle')
            assert abs(math.degrees(fired)-a)<1e-8
            if wave==1 and i==0:
                shot=page.evaluate(SAVE+'.endlessRun')
                balls=page.locator('#arena').get_attribute('data-balls')
                page.reload()
                page.wait_for_selector('#arena[data-wave="1"]')
                assert page.evaluate(SAVE+'.endlessRun')==shot
                assert page.locator('#arena').get_attribute('data-balls')==balls
        page.wait_for_selector('#next')
        layout(page)
        assert page.evaluate(SAVE+'.endlessBestWave')==wave
        assert page.evaluate('log.scores.at(-1)')==['endless',wave]
        # The rewarded hint suppresses interstitials for the next 45 seconds.
        page.evaluate('shift+=46000')
        tap('#next')
        page.wait_for_selector(f'#arena[data-wave="{wave+1}"]')
        assert page.evaluate('log.ads')==wave-1
    assert page.evaluate("!!sessionStorage.getItem('ricochet-architect-interstitial')")
    elapsed=page.evaluate('shift')
    page.reload()
    page.evaluate('ms=>shift=ms',elapsed)
    page.wait_for_selector('#arena[data-wave="3"]')
    assert page.evaluate(SAVE+'.endlessBestWave')==2
    assert page.evaluate(SAVE+'.stars')==saved['stars']
    tap('#restart')
    assert page.evaluate('log.ads')==0
    page.evaluate('shift+=91000')
    tap('#restart')
    assert page.evaluate('log.ads')==1
    page.evaluate('shift+=91000')
    tap('#hint')
    page.wait_for_selector('#arena[data-hint="true"]')
    tap('#super')
    assert page.evaluate('log.rewards')==2
    tap('#restart')
    assert page.evaluate('log.ads')==1
    page.evaluate('shift+=46000')
    tap('#restart')
    assert page.evaluate('log.ads')==2
    for _ in range(int(page.locator('#arena').get_attribute('data-balls'))):
        shoot(12)
    page.wait_for_selector('#continueWave')
    layout(page)
    page.evaluate('window.rejectReward=true')
    tap('#continueWave')
    assert page.evaluate('log.rewards')==3
    assert page.locator('#continueWave').is_visible()
    page.evaluate('window.rejectReward=false')
    tap('#continueWave')
    page.wait_for_selector('#arena[data-balls="1"]')
    assert page.evaluate('log.rewards')==4
    page.reload()
    page.wait_for_selector('#arena[data-balls="1"]')
    shoot(12)
    page.wait_for_selector('#retry')
    assert not page.locator('#continueWave').count()
    tap('#retry')
    tap('#pause')
    tap('#map')
    tap('button[data-level="1"]')
    assert page.evaluate(SAVE+'.playingEndless') is False
    page.reload()
    page.wait_for_selector('#arena[data-level="1"]')
    page.wait_for_function('log.start===1')
    page.evaluate('events.game_api_pause()')
    for key in ['Escape', 'Space', 'r', 'h', 'z']:
        page.keyboard.press(key)
    assert page.locator('#overlay').is_hidden()
    assert page.evaluate('log.start===log.stop')
    page.evaluate('events.game_api_resume()')
    assert page.evaluate('log.start===log.stop+1')
    page.context.close()
    assert not errors,errors
    print('PASS old save, level 3 unlock, aim drift 0°, wave 1–3, F5, leaderboard, cooldowns, rewards, pause',flush=True)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--root',type=Path,default=ROOT)
    parser.add_argument('--preview',type=Path)
    args=parser.parse_args()
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Server,directory=str(args.root)))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    errors=[]
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch()
            url=f'http://127.0.0.1:{server.server_port}/'
            atlas(browser,url,args.preview,errors)
            meta(browser,url,errors)
            endless(browser,url,errors)
            browser.close()
            assert not errors,errors
            print('PASS console.error=0 pageerror=0 HTTP>=400=0 external=0')
    finally:
        server.shutdown()
        server.server_close()
