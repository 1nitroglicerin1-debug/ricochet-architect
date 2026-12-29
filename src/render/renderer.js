import { isMob } from '../core/sim.mjs?v=18'
import { paintTrail } from './trails.js?v=18'
import { Effects } from './effects.js?v=18'
import { projectile } from './assets.js?v=18'
import { biomes } from '../themes/biomes.mjs?v=18'
import { surface,prism,entity,cannon,aimFeedback,badge,muzzle } from './art.js?v=18'
import { oval,poly,glow,spark } from './draw.js?v=18'
import { scenery } from './scenery.js?v=18'
import { WIDTH,HEIGHT,cannonX,cannonY } from '../core/constants.mjs?v=18'

const hue=(p,m)=>m===1?p.beam:m===2?'#29f1f0':m===3?'#fb75ff':'#fff352'

function ghostAim(c,angle,length,unit){
  if(length<=.85)return
  c.save()
  c.translate(cannonX,cannonY)
  c.rotate(-angle)
  c.globalAlpha=.22
  c.setLineDash([.14,.11])
  const line=[.86,0,length,0]
  poly(c,line,null,'#13152b',3.3/unit)
  poly(c,line,null,'#f3ffff',1.8/unit)
  c.restore()
}

const beamEnds=new WeakMap()
function beam(c,p,shot,hint,time,unit,txt,start) {
  c.save()
  if(hint)c.globalAlpha=.68+.25*Math.sin(time*5)
  let ends=beamEnds.get(shot)
  if(!ends){
    ends=[]
    for(const s of shot.segments)ends[s.ballId]=s
    beamEnds.set(shot,ends)
  }
  for(const s of shot.segments) {
    const trim=s.distance===0 && s.ballId===0 ? start/s.length : 0
    if(trim>1)continue
    const {x2:x,y2:y}=s
    const line=[s.x+(x-s.x)*trim,s.y+(y-s.y)*trim,x,y],color=s.shard?'#b6ff62':hue(p,s.mult)
    const w=s.shard?.035:.063+.018*Math.min(4,s.mult-1)
    poly(c,line,null,color+'39',w*1.6)
    c.setLineDash([.026,.219]); c.lineDashOffset=-time*.38
    poly(c,line,null,'#1c1b29a6',w*2.35)
    poly(c,line,null,color+'44',w*2.7)
    poly(c,line,null,color,w*1.5)
    poly(c,line,null,'#fffdeb',w*.63)
    c.setLineDash([])
    if(ends[s.ballId]===s){
      glow(c,x,y,.51,color+'c4')
      oval(c,x,y,.128,.128,'#1c1b29bf')
      oval(c,x,y,.09,.09,'white',color,.015)
    }
  }
  c.restore()
  for (const e of shot.events){
    if(e.type==='BALL_SPLIT' || e.type==='SPORE_BURST')spark(c,e.x,e.y,.17,'#fff9cd')
    if(['BOUNCE','ORB_BOOST','PAD_BOOST','GATE_PASS'].includes(e.type)) {
      oval(c,e.x,e.y,.112,.112,'#192030cb',hue(p,e.mult),.028)
      spark(c,e.x,e.y,.16,'#fff')
      badge(c,e.x+(e.nx||0)*.46,e.y+(e.ny||0)*.38-.24,txt.mult(e.mult),hue(p,e.mult),unit)
    }
    if(e.type==='PRISM_PLACED' && shot.nextState.prisms.some(p=>p.id===e.id))prism(c,e,true,false,time)
  }
}

// Sample by path length, independent of frame rate. Keep exact corners and
// cut the ribbon at portal exits, even when several balls share a clock.
function ribbon(c,p,track,distance,orb,superBall,start,style,time){
  let j=track.length-1
  while(j>=0 && track[j].distance>distance)j--
  if(j<0)return
  const head=track[j], {mult,shard}=head
  if(distance>head.distance+head.length+1e-8)return
  const min=head.ballId===0?start:0
  if(distance<min)return
  const points=[]
  const stride=shard?.075:.16
  let d=distance
  while(points.length<16 && j>=0){
    const s=track[j], t=Math.min(1,(d-s.distance)/s.length)
    points.push({x:s.x+(s.x2-s.x)*t,y:s.y+(s.y2-s.y)*t})
    if(d<=min)break
    if(d<=s.distance){
      const prev=track[--j]
      if(!prev || Math.hypot(s.x-prev.x2,s.y-prev.y2)>.001)break
    }
    d=Math.max(min,track[j].distance,d-stride)
  }
  paintTrail(c,points,{p,orb,style,time,mult,shard,superBall})
}

function tutorial(c,angle,time) {
  const phase=time%2.6, pull=Math.min(1,Math.max(0,(phase-.3)/1.15))
  const lift=Math.min(1,Math.max(0,(phase-1.65)/.54))
  const d=1.16+pull*pull*(3-2*pull)*1.45
  c.save(); c.translate(cannonX+Math.cos(angle)*d,cannonY-Math.sin(angle)*d)
  c.globalAlpha=Math.min(1,phase*5,1-lift)
  const radius=.24+lift*.43
  oval(c,0,0,radius,radius,'#ffffff2b','#fff7cc',.033)
  c.translate(.23*lift,-.5*lift)
  c.scale(1+.22*lift,1+.22*lift)
  c.rotate(-.43);c.scale(.69,.69)
  c.beginPath(); c.moveTo(-.12,.51); c.lineTo(-.12,.03)
  c.bezierCurveTo(-.12,-.19,.12,-.19,.12,.03); c.lineTo(.12,.33)
  for(let n=0;n<3;n++)c.quadraticCurveTo(.23+n*.18,.22+.07*n,.3+.18*n,.40+.07*n)
  c.lineTo(.64,.94); c.lineTo(.49,1.15); c.lineTo(.02,1.15);c.lineTo(-.38,.67)
  c.quadraticCurveTo(-.44,.45,-.12,.61); c.closePath()
  c.fillStyle='#fffbec';c.fill(); c.strokeStyle='#132738';c.lineWidth=.059;c.stroke()
  c.restore()
}

export class Renderer {
  cache=document.createElement('canvas')
  links=[]
  effects=new Effects()
  time=0
  constructor(canvas,scene,assets) {
    this.canvas=canvas; this.scene=scene; this.assets=assets
    this.ctx=canvas.getContext('2d')
    this.observer=new ResizeObserver(()=>this.resize())
    this.observer.observe(canvas); this.observer.observe(scene)
    this.resize()
  }
  resize() {
    const {clientWidth:w,clientHeight:h}=this.canvas
    const sw=this.scene.clientWidth,sh=this.scene.clientHeight
    if(sw!==this.sw || sh!==this.sh){
      this.sw=sw;this.sh=sh;this.bg=null
    }
    if(!w || !h)return
    const dpr=Math.min(devicePixelRatio,2)
    if(w===this.w && h===this.h && dpr===this.dpr)return
    this.w=w;this.h=h;this.dpr=dpr
    this.canvas.width=w*dpr; this.canvas.height=h*dpr
    this.unit=Math.min(w/7.64,h/10.64)
    this.invalidate()
  }
  // Invert the board transform, including fractional CSS sizes and display scaling.
  fromCannon(clientX,clientY){
    const {canvas,unit,dpr}=this, b=canvas.getBoundingClientRect()
    const x=((clientX-b.left)/b.width-.5)*canvas.width/(unit*dpr)
    const y=((clientY-b.top)/b.height-.5)*canvas.height/(unit*dpr)
    return {x:x+WIDTH/2-cannonX,y:cannonY-HEIGHT/2-y}
  }
  invalidate(){this.tiles=null;this.bg=null}
  draw(model,dt,txt) {
    if(!this.unit)return
    this.time+=dt
    const {time,unit,canvas,cache,assets,ctx:c,dpr}=this
    const {state,aim,hint,flight,angle,superBall,guide}=model
    const id=state.chapterId,p=biomes[id],u=unit*dpr
    const bg=assets.background(id)
    // Keep the decoded orientation while its replacement is in flight.
    const image=assets.get(bg) ?? assets.get('bg/bg_'+id+(bg.endsWith('_mobile')?'':'_mobile'))
    if(id!==this.bg || image!==this.image){
      scenery(this.scene,this.sw,this.sh,dpr,id,p,image)
      this.bg=id;this.image=image
    }
    if(this.tiles!==state.tiles){
      cache.width=canvas.width;cache.height=canvas.height
      const layer=cache.getContext('2d')
      layer.setTransform(u,0,0,u,(canvas.width-WIDTH*u)/2,(canvas.height-HEIGHT*u)/2)
      surface(layer,state,p,assets)
      this.tiles=state.tiles
    }
    c.clearRect(0,0,canvas.width,canvas.height)
    const [dx,dy]=aim && !flight?[0,0]:this.effects.offset()
    c.save()
    c.translate(dx*dpr,dy*dpr)
    c.drawImage(cache,0,0)
    c.transform(u,0,0,u,(canvas.width-WIDTH*u)/2,(canvas.height-HEIGHT*u)/2)
    c.lineJoin='round'; c.lineCap='round'
    const preview=model.cancelling?null:aim ?? hint ?? guide
    const ghost=!flight && !model.victoryPending && state.status==='playing'?model.lastShotAngle:null
    if(ghost!=null)ghostAim(c,ghost,model.lastShotLength,unit)
    if(this.items!==state.items){
      this.items=state.items
      this.links.length=0
      const twins=new Map()
      for(const i of state.items){
        if(i.linkId==null)continue
        const partner=twins.get(i.linkId)
        if(partner)this.links.push([partner,i])
        else twins.set(i.linkId,i)
      }
    }
    for(const [partner,i] of this.links){
      const dx=i.x-partner.x,dy=i.y-partner.y
      const inset=Math.min(.46,.51/Math.hypot(dx,dy))
      const x=partner.x+.5+dx*inset,y=partner.y+.5+dy*inset
      const w=dx*(1-inset*2),h=dy*(1-inset*2)
      const path=[x,y,x+w,y+h]
      c.save()
      c.shadowBlur=5*dpr;c.shadowColor='#ff9217'
      poly(c,path,null,'#99420fab',5/unit)
      poly(c,path,null,'#ffb620',3.4/unit)
      c.shadowBlur=0
      poly(c,path,null,'#fff3af',(1.8+.28*Math.sin(time*5))/unit)
      for(const f of [0,1])oval(c,x+w*f,y+h*f,.079,.079,'#b65115','#fff09e',.034)
      for(const offset of [0,.5]){
        const f=(time*.51+offset)%1
        spark(c,x+w*f,y+h*f,.092,'#fffdd1')
      }
      c.restore()
    }
    for(const i of state.items)if(!isMob(i))
      entity(c,i,id,assets,time,null,unit,txt,state.tick,this.effects.motion(i.id))
    const kick=flight && flight.age<.21 ? .214*Math.sin(Math.PI*Math.sqrt(flight.age/.21)) : 0
    const start=(assets.get('cannons/barrel_'+id)?muzzle(id):.915)-kick
    cannon(c,id,p,assets,angle,kick,superBall,time,!!preview,flight?.age,ghost)
    if(preview){
      if(hint && hint.events[0].angleRad!==aim?.events[0].angleRad)beam(c,p,hint,true,time,unit,txt,start)
      if(aim || guide)beam(c,p,aim || guide,false,time,unit,txt,start)
    }
    // An aim or remembered ray must never obscure an installed reflector.
    for(const item of state.prisms){
      const evict=preview?.events.some(e=>e.type==='PRISM_EVICTED' && e.id===item.id)
      prism(c,item,false,evict,time)
    }
    // Keep dotted guides behind the target and its medallion. Live balls fly above it.
    for(const i of state.items)if(isMob(i)){
      const match=type=>preview?.events.some(e=>e.id===i.id && e.type===type)
      const reaction=match('MOB_HIT') && !match('LINK_REVIVE')?'MOB_HIT':match('SHIELD_BLOCK')?'SHIELD_BLOCK':null
      entity(c,i,id,assets,time,reaction,unit,txt)
    }
    if(flight)for(const track of flight.tracks.values())
      ribbon(c,p,track,flight.distance,assets.get('ui/'+projectile(id)),superBall,start,model.orbStyle,time)
    if(guide && state.id===1 && !superBall)tutorial(c,angle,time)
    this.effects.draw(c)
    if(aim || hint || model.cancelling)aimFeedback(c,model,txt,time,unit)
    c.restore()
    if(!canvas.dataset.painted)canvas.dataset.painted=String(performance.now())
  }
}
