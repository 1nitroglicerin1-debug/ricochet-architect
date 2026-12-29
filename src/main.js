import { RAD, MIN_ANGLE, MAX_ANGLE } from './core/constants.mjs?v=16'
import { levels } from './core/levels.mjs?v=16'
import { initialState, simulateShot, isMob } from './core/sim.mjs?v=16'
import { endlessUnlocked, generateWave, newRun, nextWave } from './core/endless.mjs?v=16'
import { today, generateDaily, completeDaily } from './core/daily.mjs?v=16'
import { styleUnlocked } from './core/styles.mjs?v=16'
import { Platform, readSave, writeSave } from './sdk/yandex.js?v=16'
import { Sound } from './audio/sound.js?v=16'
import { AssetManager } from './render/assets.js?v=16'
import { Renderer } from './render/renderer.js?v=16'
import { Playback, FINISH_TIME, FINISH_RATE } from './render/playback.js?v=16'
import { Hud } from './ui/hud.js?v=16'
import { translate, languages } from './ui/i18n.js?v=16'
import { requestAngle } from './ui/hint.js?v=16'

const canvas=document.querySelector('#arena')
const assets=new AssetManager(),sound=new Sound(),sdk=new Platform(),save=readSave()
const renderer=new Renderer(canvas,document.querySelector('#scene'),assets)
const hud=new Hud(assets,action)
const history=[]
let lang=save.language ?? 'ru', txt=translate(lang), last=0
let drag=null, away=false, advertising=false, previousMenu=null, platformPaused=false
// Interstitials live only in the pauses between levels and never back to back.
const INTERSTITIAL_COOLDOWN_MS=90000
const REWARD_GUARD_MS=45000
const INTERSTITIAL_KEY='ricochet-architect-interstitial'
const REWARD_KEY='ricochet-architect-reward'
let lastRewardedAt=readClock(REWARD_KEY), interstitialBusy=false, lastInterstitialAt=readClock(INTERSTITIAL_KEY)
function readClock(key){
  try {return Number(sessionStorage.getItem(key))||0} catch {return 0}
}
function markInterstitial(){
  lastInterstitialAt=Date.now()
  try {sessionStorage.setItem(INTERSTITIAL_KEY,String(lastInterstitialAt))} catch {}
}
const model={
  mode:null, checkDateAt:0, busy:false, superBall:false, lastShotAngle:null,
  // A hybrid laptop can have touch points while the primary pointer is a mouse.
  touch:matchMedia('(pointer:coarse)').matches ||
    (navigator.maxTouchPoints>0 && !matchMedia('(pointer:fine)').matches),
  get orbStyle(){return save.orbStyle},
  get pressed(){return drag?.target.id},
  get mouseHeld(){return drag?.mouse},
  get canUndo(){return history.length>0},
  get locked(){return !!(drag || this.busy || this.flight || this.victoryPending)}
}
function refresh(){
  hud.update(model,save,txt,lang)
  canvas.dataset.level=model.state.id
  canvas.dataset.wave=model.state.wave ?? ''
  canvas.dataset.balls=model.state.balls
  canvas.dataset.aim=!!model.aim
  canvas.dataset.hint=!!model.hint
  canvas.dataset.flight=!!model.flight
  canvas.dataset.victoryPending=!!model.victoryPending
  canvas.dataset.prisms=model.state.prisms.length
  sync()
}
function sync(){
  const blocked=away || document.hidden || advertising || platformPaused
  sound.mute(save.userMute || blocked || (!!model.mode && model.mode!=='win'))
  sdk.gameplay(!blocked && !model.mode)
}

// A platform ad pause must also silence flight and effects in the frame loop.
function isPaused(){return away || document.hidden || advertising || platformPaused}

// Sticky banner only where it cannot squeeze the board: narrow landscape phones lose it.
function layoutBanner(){
  if(innerHeight>=520)sdk.showBanner()
  else sdk.hideBanner()
}

// Close the panel and let the ad block the screen before the flow continues.
async function breakFlow(show,next){
  model.mode=null;previousMenu=null;refresh()
  await show()
  next()
}

// Interstitial at a real break, guarded by a cooldown and a rewarded-video pause.
async function maybeShowInterstitial(trigger){
  if(interstitialBusy)return false
  const now=Date.now()
  if(now-lastInterstitialAt<INTERSTITIAL_COOLDOWN_MS)return false
  if(now-lastRewardedAt<REWARD_GUARD_MS)return false
  interstitialBusy=true
  advertising=true;model.busy=true;sync()
  try {
    return await sdk.fullscreen(()=>{markInterstitial();sync()})
  } finally {
    interstitialBusy=false
    advertising=false;model.busy=false;sync();refresh()
  }
}
function language(l){
  lang=languages.includes(l)?l:'en'
  txt=translate(lang)
  refresh()
}
function guide(){
  model.guide=null
  if(model.aim || model.hint || model.locked || model.mode)return
  if(model.state.id===1 && !model.superBall){
    const side=model.state.prisms.find(p=>p.id==='16:R' || p.id==='56:L')
    model.angle=(side?(side.id==='16:R'?117:63):model.state.hintAngle)*RAD
  } else if(!model.touch){
    return
  }
  // Keep the default trajectory distinct from an angle chosen by the player.
  model.guide=simulateShot(model.state,model.angle,{superBall:model.superBall})
}
async function loadArt(){
  if(await assets.load(model.state)){
    renderer.invalidate()
    refresh()
  }
}
window.addEventListener('resize',()=>{
  if(model.mode==='map' || model.mode==='styles')refresh()
  loadArt()
})
function rememberShot(shot){
  model.lastShotAngle=shot?.events[0].angleRad ?? null
  model.lastShotLength=shot?.segments[0]?.length ?? 0
  // A split shot can place several prisms. Suppress every new diamond and
  // any existing reflector at the first contact of the remembered ray.
  model.lastShotFaces=new Set()
  for(const e of shot?.events ?? []){
    if(e.type==='PRISM_PLACED' || (e.type==='BOUNCE' && e.ballId===0 && e.distance===model.lastShotLength))
      model.lastShotFaces.add(e.id)
  }
}
function loadState(state,lastShot){
  rememberShot(lastShot)
  renderer.effects.clear()
  previousMenu=null
  Object.assign(model,{state,aim:null,hint:null,flight:null,
    mode:state.status==='playing'?null:state.status,victoryPending:null,superBall:false,angle:Math.PI/2})
  guide();refresh()
  loadArt()
}
function enter(id){
  history.length=0
  if(save.playingEndless || save.dailyRun){
    save.playingEndless=false
    save.dailyRun=null
    writeSave(save)
  }
  loadState(initialState(levels[id-1]))
}
function startRun(run=newRun(crypto.getRandomValues(new Uint32Array(1))[0])){
  history.length=0
  let state=initialState(generateWave(run.seed,run.wave,run.generator))
  // Replay inputs instead of trusting a serialized board or collision state.
  if(run.continued)state.balls++
  let lastShot
  for(const {angle,superBall} of run.shots){
    if(state.status!=='playing')return startRun({...newRun(run.seed),wave:run.wave})
    history.push({state,angle,superBall})
    lastShot=simulateShot(state,angle,{superBall})
    state=lastShot.nextState
  }
  save.dailyRun=null
  save.playingEndless=true
  save.endlessRun=run
  if(state.status==='win')recordWave(state.wave)
  writeSave(save)
  loadState(state,lastShot)
}
function startDaily(run={date:today(),shots:[]}){
  history.length=0
  let state=initialState(generateDaily(run.date)),lastShot
  for(const {angle,superBall} of run.shots){
    if(state.status!=='playing')return startDaily()
    history.push({state,angle,superBall})
    lastShot=simulateShot(state,angle,{superBall})
    state=lastShot.nextState
  }
  save.playingEndless=false
  save.dailyRun=run
  if(state.status==='win')completeDaily(save,run.date)
  writeSave(save)
  loadState(state,lastShot)
}

// Keep the menu paused until the platform has closed the interstitial.
async function dailyBreak(next){
  if(history.length)await maybeShowInterstitial('daily')
  next()
}
function recordWave(wave){
  if(wave<=save.endlessBestWave)return
  save.endlessBestWave=wave
  // A reload can replay the winning shot just before SDK initialization.
  queueMicrotask(()=>sdk.submitEndless(wave))
}
async function continueWave(){
  if(model.mode!=='lose' || !model.state.wave || save.endlessRun.continued)return
  model.busy=true
  const granted=await reward()
  model.busy=false
  if(!granted)return
  save.endlessRun.continued=true
  startRun(save.endlessRun)
}
function advanceWave(){
  const run=nextWave(save.endlessRun)
  if(run.wave>=3)breakFlow(()=>maybeShowInterstitial('wave'),()=>startRun(run))
  else startRun(run)
}
function undo(){
  if(!history.length)return
  const lastShot=history.pop()
  if(model.state.wave || model.state.dailyDate){
    const run=model.state.wave?save.endlessRun:save.dailyRun
    run.shots.pop()
    if(lastShot.superBall)save.stock=Math.min(2,save.stock+1)
  }else save.stock=lastShot.stock
  writeSave(save)
  renderer.effects.clear()
  rememberShot(null)
  Object.assign(model,{...lastShot,mode:null,aim:null,hint:null})
  if(model.touch)preview(lastShot.angle)
  guide();refresh()
}
async function reward(){
  advertising=true;sync()
  try {
    const ok=await sdk.reward(()=>{advertising=true;sync()})
    if(ok){
      lastRewardedAt=Date.now()
      try {sessionStorage.setItem(REWARD_KEY,String(lastRewardedAt))} catch {}
    }else hud.toast(txt.noAd)
    return ok
  } finally {advertising=false;sync()}
}
async function unlockSolar(){
  if(model.mode!=='styles' || styleUnlocked(save,'solar'))return
  model.busy=true
  try{
    if(!await reward())return
    save.prismAdViews++
    if(save.prismAdViews===2)save.orbStyle='solar'
    writeSave(save)
    refresh()
  } finally {model.busy=false}
}
async function bonus(key){
  model.busy=true;refresh()
  try {
    if(key==='hint'){
      if(!await reward())return
      const angle=await requestAngle(model.state,model.superBall)
      if(angle===null){hud.toast(txt.noHint);return}
      if(!model.aim)model.angle=angle*RAD
      model.hint=simulateShot(model.state,angle*RAD,{superBall:model.superBall})
    } else {
      if(!save.stock){
        if(!await reward())return
        save.stock=1; writeSave(save)
      }
      model.superBall=!model.superBall
      if(model.aim)model.aim=simulateShot(model.state,model.angle,{superBall:model.superBall})
      if(model.hint)model.hint=simulateShot(model.state,model.hint.events[0].angleRad,{superBall:model.superBall})
    }
  } finally {model.busy=false;guide();refresh()}
}

function action(key,value){
  if(isPaused() || model.busy || drag)return
  sound.unlock()
  if((model.flight || model.victoryPending) && !['pause','resume','map','chapter','endless','daily','styles','chooseStyle','unlockSolar','closeStyles','select','back','language','sound'].includes(key))return
  switch(key){
    case 'aimLeft':
    case 'aimRight':
      if(!model.mode){model.guide=null;nudge(key,.1)}
      return
    case 'fire': {
      const shot=model.aim || model.hint || model.guide
      if(shot && !model.mode && !isPaused())fire(shot)
      return
    }
    case 'pause': if(!model.mode)model.mode='pause';break
    case 'resume': model.mode=null;break
    case 'sound': save.userMute=!save.userMute;writeSave(save);break
    case 'language': save.language=value;writeSave(save);language(value);break
    case 'map': {
      const open=()=>{
        previousMenu=model.mode
        const n=model.state.wave || model.state.dailyDate?save.unlockedLevel:model.state.id
        model.mapChapter=Math.floor((n-1)/8)
        model.mode='map'
        refresh()
      }
      if(model.state.dailyDate && model.mode!=='pause')dailyBreak(open)
      else open()
      return
    }
    case 'styles': model.mode='styles';break
    case 'closeStyles': model.mode='map';break
    case 'chooseStyle':
      if(model.mode!=='styles' || !styleUnlocked(save,value))return
      save.orbStyle=value
      writeSave(save)
      break
    case 'unlockSolar': unlockSolar();return
    case 'daily':
      if(model.state.dailyDate===today() && previousMenu==='pause'){
        model.mode=null;guide();refresh()
      }else startDaily()
      return
    case 'chapter': model.mapChapter=value;break
    case 'back': model.mode=previousMenu==='pause'?null:previousMenu;break
    case 'endless':
      if(!endlessUnlocked(save))return
      if(model.state.dailyDate && previousMenu==='pause')dailyBreak(()=>startRun(save.endlessRun ?? undefined))
      else if(!model.state.wave)startRun(save.endlessRun ?? undefined)
      else if(previousMenu==='win')advanceWave()
      else {model.mode=previousMenu==='lose'?'lose':null;guide();refresh()}
      return
    case 'continueWave': continueWave();return
    case 'select':
      if(value<=save.unlockedLevel){
        if(model.state.dailyDate && previousMenu==='pause')dailyBreak(()=>enter(value))
        else enter(value)
      }
      return
    case 'next': {
      if(model.state.wave){advanceWave();return}
      const target=model.state.id+1
      // No ad after the very first level: the player is still learning the rules.
      if(target>=3)breakFlow(()=>maybeShowInterstitial('next'),()=>enter(target))
      else enter(target)
      return
    }
    case 'retry':
    case 'restart': {
      if(model.state.dailyDate){dailyBreak(()=>startDaily());return}
      if(model.state.wave){
        breakFlow(()=>maybeShowInterstitial('restartRun'),()=>startRun())
        return
      }
      const id=model.state.id
      // A stray restart click before the first shot must not trigger an ad.
      if(id>=2 && history.length)breakFlow(()=>maybeShowInterstitial(key),()=>enter(id))
      else enter(id)
      return
    }
    case 'retryUndo':
    case 'undo': undo();return
    case 'hint':
    case 'super': bonus(key);return
  }
  guide();refresh()
}
function fire(shot){
  const {state,superBall}=model,angle=shot.events[0].angleRad
  history.push({state,angle,superBall,stock:save.stock})
  if(superBall)save.stock--
  const run=state.wave?save.endlessRun:state.dailyDate?save.dailyRun:null
  if(run)run.shots.push({angle,superBall})
  if(run || superBall)writeSave(save)
  model.state={...state,balls:state.balls-1}
  rememberShot(shot)
  model.flight=new Playback(shot)
  model.aim=model.guide=model.hint=null
  refresh()
}
function beginVictory(s){
  model.victoryPending={elapsed:0,quiet:0}
  if(s.dailyDate)completeDaily(save,s.dailyDate)
  else if(s.wave)recordWave(s.wave)
  else {
    save.stars[s.id-1]=Math.max(save.stars[s.id-1],3-Math.max(0,s.maxBalls-s.balls-s.par))
    save.unlockedLevel=Math.max(save.unlockedLevel,Math.min(levels.length,s.id+1))
  }
  writeSave(save)
  refresh()
}
function settleVictory(dt){
  const pending=model.victoryPending
  pending.elapsed+=dt
  // Keep playing any remaining flight events, including chained explosions.
  if(model.flight || (pending.elapsed<1.6 && (renderer.effects.active || sound.playing)))return
  pending.quiet+=dt
  if(pending.quiet<.2)return
  model.victoryPending=null
  model.mode='win'
  refresh()
  sound.play('LEVEL_WIN')
}
function playEvent(e){
  if(e.type==='LEVEL_WIN')return
  const {flight:f,state}=model
  const item=state.items.find(i=>i.id===e.id)
  const placed=e.type==='PRISM_PLACED'
  const metal=(placed || e.type==='BOUNCE') && (e.id.endsWith(':D') ||
    item?.type==='anemone_bumper' || item?.type==='clock_gear')
  const kill=e.type==='MOB_HIT'
  const blast=e.type==='BOMB_EXPLODE' || e.type==='SPORE_BURST'
  if(kill)f.kills++
  if(blast)f.bursts++
  const heavy=blast || e.type==='BALL_SPLIT' || e.type==='SHIELD_BLOCK' ||
    (kill && (item.shieldDir!=null || item.type!=='mob_1' || f.kills>=2))
  const finish=kill && f.shot.nextState.status==='win' && !state.items.some(i=>i!==item && isMob(i))
  if(heavy)f.impact()
  if(finish)f.slow=FINISH_TIME
  sound.play(e.type,metal)
  const incoming=(heavy || placed) && f.tracks.get(e.ballId)?.find(s=>
    Math.abs(s.distance+s.length-e.distance)<1e-7)
  const contact=incoming && placed?{...e,x:incoming.x2,y:incoming.y2}:e
  renderer.effects.emit(contact,{metal,heavy,incoming,finish})
  if(['BOUNCE','ORB_BOOST','PAD_BOOST','GATE_PASS'].includes(e.type))
    renderer.effects.label(e,txt.mult(e.mult))
  if((blast && f.bursts===2) || (kill && f.kills>=2)){
    const perfect=finish && f.shot.nextState.maxBalls-f.shot.nextState.balls<=state.par
    const chain=blast || e.blast || f.kills>2
    renderer.effects.label(e,perfect?txt.perfect:chain?txt.chain:txt.double,true)
  }
  if(e.type==='RELAY_TURN')state.items=state.items.map(i=>i.id===e.id?{...i,angle:e.angle}:i)
  if(e.type==='PHASE_SHIFT')state.tick=e.tick
  if(placed)state.prisms=[...state.prisms,e]
  if(e.type==='PRISM_EVICTED')state.prisms=state.prisms.filter(p=>p.id!==e.id)
  if(kill || blast || e.type==='ORB_BOOST')state.items=state.items.filter(i=>i.id!==e.id)
  if(e.type==='BLOCK_CRACK')state.tiles=state.tiles.filter(t=>t.id!==e.id)
  if(finish)beginVictory(f.shot.nextState)
}
function play(dt){
  const f=model.flight
  if(!f.advance(dt,playEvent))return
  const s=model.state=f.shot.nextState
  model.superBall=false
  model.flight=null
  if(s.status==='lose' && !model.victoryPending){
    renderer.effects.clear()
    model.mode=s.status
  }
  guide();refresh()
}

function preview(angle){
  const next=Math.min(MAX_ANGLE*RAD,Math.max(MIN_ANGLE*RAD,angle))
  if(model.aim && model.angle===next)return
  if(!model.aim)renderer.effects.startAim()
  model.angle=next
  model.aim=simulateShot(model.state,next,{superBall:model.superBall})
  if(model.touch)hud.showAngle(next/RAD)
  canvas.dataset.aim='true'
}
function adjust(degrees){
  preview(Math.round(degrees*10)/10*RAD)
}
function nudge(key,step){
  adjust(model.angle/RAD+(key==='aimLeft'?step:-step))
}
function repeatNudge(count=0){
  const step=count<8 ? .1 : count<20 ? .5 : 1
  nudge(model.pressed,step)
  drag.timer=setTimeout(()=>repeatNudge(count+1),count?55:330)
}
function start(e){
  if(isPaused() || model.locked || model.mode || e.currentTarget.disabled || e.button!==0 || !e.isPrimary)return
  const target=e.currentTarget
  const mouse=target===canvas && e.pointerType==='mouse'
  if(!mouse && !model.touch){model.touch=true;refresh()}
  target.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,target,mouse,x:e.clientX,angle:model.angle,aim:model.aim}
  if(target.id!=='fire')model.guide=null
  if(target===canvas)aim(e)
  if(target.id==='aimLeft' || target.id==='aimRight')repeatNudge()
  hud.updateInput(model)
  sound.unlock()
}
function aim(e){
  if(e.pointerId!==drag?.id || drag.target!==canvas)return
  // Ignore finger jitter and preserve keyboard corrections on a stationary mouse.
  if(drag.lastX!==undefined){
    const moved=Math.hypot(e.clientX-drag.lastX,e.clientY-drag.lastY)
    if(drag.mouse ? moved===0 : moved<3)return
  }
  drag.lastX=e.clientX
  drag.lastY=e.clientY
  const {x,y}=renderer.fromCannon(e.clientX,e.clientY)
  if(y>=0 && Math.hypot(x,y)>(drag.mouse ? .32 : .55)){
    const angle=Math.atan2(y,x)
    return drag.mouse?preview(angle):adjust(angle/RAD)
  }
  if(!drag.mouse)return
  model.aim=null
  canvas.dataset.aim='false'
}
function finish(restore){
  if(!drag)return
  const {id,angle,aim,target,timer}=drag
  clearTimeout(timer)
  drag=null
  if(restore){model.angle=angle;model.aim=aim}
  if(target.hasPointerCapture(id))target.releasePointerCapture(id)
  guide()
  canvas.dataset.aim=!!model.aim
  hud.updateInput(model)
}
function cancel(){finish(true)}
canvas.addEventListener('pointermove',aim)
document.querySelector('#angle').addEventListener('pointermove',e=>{
  if(e.pointerId===drag?.id && drag.target===e.currentTarget){
    adjust(drag.angle/RAD+(drag.x-e.clientX)*.1)
  }
})
for(const target of [canvas,...document.querySelectorAll('#controls button,#angle')]){
  target.addEventListener('pointerdown',start)
  target.addEventListener('pointerup',e=>{
    if(drag?.id!==e.pointerId || drag.target!==target)return
    if(target.id==='fire'){
      const inside=document.elementFromPoint(e.clientX,e.clientY)===target
      finish(false)
      if(inside)action('fire')
      return
    }
    // Touch keeps the last visible trajectory. Only the fire button spends a ball.
    if(!drag.mouse){finish(false);return}
    aim(e)
    if(!model.aim){cancel();return}
    drag=null;fire(model.aim)
  })
  for(const type of ['pointercancel','lostpointercapture'])target.addEventListener(type,e=>{
    if(e.pointerId===drag?.id)cancel()
  })
}
window.addEventListener('resize',cancel)
document.addEventListener('contextmenu',e=>e.preventDefault())
document.addEventListener('keydown',e=>{
  if(e.altKey || e.ctrlKey || e.metaKey || e.isComposing)return
  const key=e.code, confirm=key==='Space' || key==='Enter' || key==='NumpadEnter'
  if(isPaused() || model.busy || ((model.mode==='pause' || model.mode==='map') && confirm)){
    if(confirm)e.preventDefault()
    return
  }
  if(drag?.mouse && model.aim && (key==='ArrowLeft' || key==='ArrowRight')){
    e.preventDefault()
    preview(model.angle+(key==='ArrowLeft' ? .1 : -.1)*RAD)
    return
  }
  if(confirm && (model.mode==='win' || model.mode==='lose')){
    e.preventDefault()
    if(!e.repeat){
      if(model.mode==='win' && model.state.dailyDate)action('map')
      else action(model.mode==='win' && (model.state.wave || model.state.id<levels.length)?'next':'retry')
    }
    return
  }
  if(key==='Escape' || (key==='Space' && !model.mode)){
    e.preventDefault()
    if(e.repeat)return
    if(drag){cancel();return}
    if(!model.mode)action('pause')
    else if(model.mode==='pause')action('resume')
    else if(model.mode==='styles')action('closeStyles')
    else if(model.mode==='map')action('back')
  } else if(!e.repeat && !model.mode && !model.locked){
    if(key==='KeyZ')action('undo')
    if(key==='KeyR')action('restart')
  }
})
function focusChange(){
  last=0
  if(isPaused())cancel()
  sync()
}
window.addEventListener('blur',()=>{away=true;focusChange()})
window.addEventListener('focus',()=>{away=false;focusChange()})
window.addEventListener('pagehide',()=>{away=true;focusChange()})
window.addEventListener('pageshow',()=>{away=false;focusChange()})
document.addEventListener('visibilitychange',focusChange)

function frame(now){
  const dt=last?Math.max(0,Math.min(.05,(now-last)/1000)):0
  last=now
  const active=!isPaused() && !model.mode
  if(active){
    const finishing=model.victoryPending?.elapsed<FINISH_TIME
    renderer.effects.advance(dt,finishing ? FINISH_RATE : 1)
    if(model.flight)play(dt)
    if(model.victoryPending)settleVictory(dt)
  }
  if(model.mode==='styles' && !isPaused())hud.previewStyles(dt)
  if(model.mode==='map' && now>=model.checkDateAt){
    model.checkDateAt=now+1000
    if(model.mapDate!==today())refresh()
  }
  renderer.draw(model,active?dt:0,txt)
  requestAnimationFrame(frame)
}
if(save.dailyRun?.date===today())startDaily(save.dailyRun)
else if(save.playingEndless && save.endlessRun && endlessUnlocked(save))startRun(save.endlessRun)
else enter(1)
frame(performance.now())
layoutBanner()
window.addEventListener('resize',layoutBanner)
window.addEventListener('orientationchange',layoutBanner)
sdk.init(l=>{if(!save.language)language(l)},paused=>{platformPaused=paused;focusChange()})
