import { RAD, MIN_ANGLE, MAX_ANGLE } from './core/constants.mjs?v=6'
import { levels } from './core/levels.mjs?v=6'
import { initialState, simulateShot, isMob } from './core/sim.mjs?v=6'
import { Platform, readSave, writeSave } from './sdk/yandex.js?v=6'
import { Sound } from './audio/sound.js?v=6'
import { AssetManager } from './render/assets.js?v=6'
import { Renderer } from './render/renderer.js?v=6'
import { Hud } from './ui/hud.js?v=6'
import { translate, languages } from './ui/i18n.js?v=6'
import { requestAngle } from './ui/hint.js?v=6'

const canvas=document.querySelector('#arena')
const assets=new AssetManager(),sound=new Sound(),sdk=new Platform(),save=readSave()
const renderer=new Renderer(canvas,document.querySelector('#scene'),assets)
const hud=new Hud(assets,action)
const history=[]
let lang=save.language ?? 'ru', txt=translate(lang), last=0
let drag=null, away=false, advertising=false, previousMenu=null
const model={
  mode:null, busy:false, superBall:false,
  get mouseHeld(){return drag?.mouse},
  get canUndo(){return history.length>0},
  get locked(){return !!(drag || this.busy || this.flight || this.victoryPending)}
}
function refresh(){
  hud.update(model,save,txt,lang)
  canvas.dataset.level=model.state.id
  canvas.dataset.balls=model.state.balls
  canvas.dataset.aim=!!model.aim
  canvas.dataset.hint=!!model.hint
  canvas.dataset.flight=!!model.flight
  canvas.dataset.victoryPending=!!model.victoryPending
  canvas.dataset.prisms=model.state.prisms.length
  sync()
}
function sync(){
  const blocked=away || document.hidden || advertising
  sound.mute(save.userMute || blocked || (!!model.mode && model.mode!=='win'))
  sdk.gameplay(!blocked && !model.mode)
}
function language(l){
  lang=languages.includes(l)?l:'en'
  txt=translate(lang)
  refresh()
}
function guide(){
  model.guide=null
  if(model.state.id!==1 || model.superBall || model.hint || drag || model.flight || model.victoryPending || model.mode)return
  const side=model.state.prisms.find(p=>p.id==='16:R' || p.id==='56:L')
  model.angle=(side?(side.id==='16:R'?117:63):model.state.hintAngle)*RAD
  model.guide=simulateShot(model.state,model.angle)
}
async function loadArt(){
  if(await assets.load(model.state)){
    renderer.invalidate()
    refresh()
  }
}
window.addEventListener('resize',loadArt)
function enter(id){
  history.length=0
  renderer.effects.clear()
  Object.assign(model,{state:initialState(levels[id-1]),aim:null,hint:null,flight:null,
    mode:null,victoryPending:null,superBall:false,angle:Math.PI/2})
  guide();refresh()
  loadArt()
}
function undo(){
  if(!history.length)return
  const lastShot=history.pop()
  save.stock=lastShot.stock;writeSave(save)
  renderer.effects.clear()
  Object.assign(model,{...lastShot,mode:null,aim:null,hint:null})
  guide();refresh()
}
async function reward(){
  advertising=true;sync()
  try {
    const ok=await sdk.reward(()=>{advertising=true;sync()})
    if(!ok)hud.toast(txt.noAd)
    return ok
  } finally {advertising=false;sync()}
}
async function bonus(key){
  model.busy=true;refresh()
  try {
    if(key==='hint'){
      if(!await reward())return
      const angle=await requestAngle(model.state,model.superBall)
      if(angle===null){hud.toast(txt.noHint);return}
      model.angle=angle*RAD
      model.hint=simulateShot(model.state,model.angle,{superBall:model.superBall})
    } else {
      if(!save.stock){
        if(!await reward())return
        save.stock=1; writeSave(save)
      }
      model.superBall=!model.superBall
      if(model.hint)model.hint=simulateShot(model.state,model.hint.events[0].angleRad,{superBall:model.superBall})
    }
  } finally {model.busy=false;guide();refresh()}
}

function action(key,value){
  sound.unlock()
  if(model.busy || drag)return
  if((model.flight || model.victoryPending) && !['pause','resume','map','select','back','language','sound'].includes(key))return
  switch(key){
    case 'pause': if(!model.mode)model.mode='pause';break
    case 'resume': model.mode=null;break
    case 'sound': save.userMute=!save.userMute;writeSave(save);break
    case 'language': save.language=value;writeSave(save);language(value);break
    case 'map': previousMenu=model.mode;model.mode='map';break
    case 'back': model.mode=previousMenu;break
    case 'select': if(value<=save.unlockedLevel)enter(value);return
    case 'next': enter(model.state.id+1);return
    case 'retry':
    case 'restart': enter(model.state.id);return
    case 'retryUndo':
    case 'undo': undo();return
    case 'hint':
    case 'super': bonus(key);return
  }
  guide();refresh()
}
function fire(shot){
  const {state,angle,superBall}=model
  history.push({state,angle,superBall,stock:save.stock})
  if(superBall){save.stock--;writeSave(save)}
  model.state={...state,balls:state.balls-1}
  model.flight={shot,distance:0,index:0,freeze:0}
  model.aim=model.guide=model.hint=null
  refresh()
}
function beginVictory(s){
  model.victoryPending={elapsed:0,quiet:0}
  save.stars[s.id-1]=Math.max(save.stars[s.id-1],3-Math.max(0,s.maxBalls-s.balls-s.par))
  save.unlockedLevel=Math.max(save.unlockedLevel,Math.min(32,s.id+1))
  writeSave(save)
  refresh()
}
function settleVictory(dt){
  const pending=model.victoryPending
  pending.elapsed+=dt
  // Keep playing any remaining flight events, including chained explosions.
  if(pending.elapsed<1.6 && (model.flight || renderer.effects.active || sound.playing))return
  pending.quiet+=dt
  if(pending.quiet<.2)return
  if(model.flight){
    model.state=model.flight.shot.nextState
    model.flight=null
    model.superBall=false
  }
  model.victoryPending=null
  model.mode='win'
  refresh()
  sound.play('LEVEL_WIN')
}
function play(dt){
  const f=model.flight
  if(f.freeze>0){f.freeze-=dt;return}
  f.distance+=dt*18
  const events=f.shot.events
  while(f.index<events.length && events[f.index].distance<=f.distance){
    const e=events[f.index++]
    if(e.type==='LEVEL_WIN')continue
    sound.play(e.type);renderer.effects.emit(e)
    if(['MOB_HIT','BOMB_EXPLODE','ORB_BOOST'].includes(e.type)){
      model.state.items=model.state.items.filter(i=>i.id!==e.id)
      if(e.type==='MOB_HIT' && !model.state.items.some(isMob))beginVictory(f.shot.nextState)
    }
    if(e.type==='BLOCK_CRACK')model.state.tiles=model.state.tiles.filter(t=>t.id!==e.id)
    if(['MOB_HIT','BOMB_EXPLODE','SHIELD_BLOCK'].includes(e.type)){
      f.distance=e.distance; f.freeze=.03
      return
    }
  }
  const end=f.shot.segments.at(-1)
  if(end && f.distance<end.distance+end.length)return
  const s=model.state=f.shot.nextState
  model.superBall=false
  model.flight=null
  if(s.status==='lose' && !model.victoryPending){
    renderer.effects.clear()
    model.mode=s.status
  }
  guide();refresh()
}

canvas.addEventListener('pointerdown',e=>{
  if(model.locked || model.mode || e.button!==0 || !e.isPrimary)return
  const mouse=e.pointerType==='mouse'
  if(!mouse && renderer.fromCannon(e.clientX,e.clientY).y<0)return
  canvas.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,mouse,x:e.clientX,y:e.clientY,angle:model.angle}
  guide()
  if(mouse)aim(e)
  refresh()
  sound.unlock()
})
function preview(angle){
  const next=Math.min(MAX_ANGLE*RAD,Math.max(MIN_ANGLE*RAD,angle))
  if(model.aim && model.angle===next)return
  model.angle=next
  model.aim=simulateShot(model.state,next,{superBall:model.superBall})
  canvas.dataset.aim='true'
}
function aim(e){
  if(e.pointerId!==drag?.id)return
  const offset=renderer.fromCannon(e.clientX,e.clientY)
  if(drag.mouse){
    // Keep fine adjustments until the cursor actually moves, including on release.
    if(drag.lastX===e.clientX && drag.lastY===e.clientY)return
    drag.lastX=e.clientX
    drag.lastY=e.clientY
    const {x,y}=offset
    if(y>=0 && Math.hypot(x,y)>.32)return preview(Math.atan2(y,x))
    // At the pivot the angle is undefined. Keep the barrel steady until re-entry.
  } else {
    const x=e.clientX-drag.x, y=drag.y-e.clientY
    if(offset.y>=0 && y>0 && Math.hypot(x,y)>=18)return preview(Math.atan2(y,x))
    model.angle=drag.angle
  }
  model.aim=null
  canvas.dataset.aim='false'
}
function cancel(){
  if(!drag)return
  const {id,angle}=drag
  drag=null;model.angle=angle;model.aim=null
  if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)
  guide();refresh()
}
canvas.addEventListener('pointermove',aim)
canvas.addEventListener('pointerup',e=>{
  if(drag?.id!==e.pointerId)return
  aim(e)
  if(!model.aim){cancel();return}
  drag=null;fire(model.aim)
})
for(const type of ['pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{
  if(e.pointerId===drag?.id)cancel()
})
document.addEventListener('contextmenu',e=>e.preventDefault())
document.addEventListener('keydown',e=>{
  if(e.altKey || e.ctrlKey || e.metaKey)return
  if(drag?.mouse && model.aim && (e.code==='ArrowLeft' || e.code==='ArrowRight')){
    e.preventDefault()
    preview(model.angle+(e.code==='ArrowLeft' ? .1 : -.1)*RAD)
    return
  }
  if(e.repeat)return
  if(e.code==='Escape' || e.code==='Space'){
    e.preventDefault()
    if(drag){cancel();return}
    if(!model.mode)action('pause')
    else if(model.mode==='pause')action('resume')
    else if(model.mode==='map')action('back')
  } else if(!model.mode && !model.locked){
    if(e.code==='KeyZ')action('undo')
    if(e.code==='KeyR')action('restart')
  }
})
function focusChange(){
  last=0
  if(away || document.hidden)cancel()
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
  const active=!document.hidden && !away && !advertising && !model.mode
  if(active){
    renderer.effects.advance(dt)
    if(model.flight)play(dt)
    if(model.victoryPending)settleVictory(dt)
  }
  renderer.draw(model,active?dt:0,txt)
  requestAnimationFrame(frame)
}
enter(1)
frame(performance.now())
sdk.init(l=>{if(!save.language)language(l)})
