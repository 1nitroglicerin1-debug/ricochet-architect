import { isMob } from '../core/sim.mjs?v=14'
import { Effects } from './effects.js?v=14'
import { projectile } from './assets.js?v=14'
import { biomes } from '../themes/biomes.mjs?v=14'
import { surface,prism,entity,cannon,badge,muzzle } from './art.js?v=14'
import { oval,poly,glow,spark } from './draw.js?v=14'
import { scenery } from './scenery.js?v=14'
import { WIDTH,HEIGHT,cannonX,cannonY } from '../core/constants.mjs?v=14'

const hue=(p,m)=>m===1?p.beam:m===2?'#29f1f0':m===3?'#fb75ff':'#fff352'

function beam(c,p,shot,mode,distance,time,unit,txt,start,orb) {
  c.save()
  const guide=mode==='hint', flying=mode==='flight'
  if(guide)c.globalAlpha=.68+.25*Math.sin(time*5)
  const ends=new Map()
  if(!flying)for(const s of shot.segments)ends.set(s.ballId,s)
  for(const s of shot.segments) {
    if(distance<s.distance)break
    const f=Math.min(1,(distance-s.distance)/s.length)
    const x=s.x+(s.x2-s.x)*f,y=s.y+(s.y2-s.y)*f
    const trim=s.distance===0 && s.ballId===0 ? start/s.length : 0
    if(f<trim)continue
    const line=[s.x+(s.x2-s.x)*trim,s.y+(s.y2-s.y)*trim,x,y],color=s.shard?'#b6ff62':hue(p,s.mult)
    const w=s.shard?.035:.063+.018*Math.min(4,s.mult-1)
    if(!flying){
      poly(c,line,null,color+'39',w*1.6)
      c.setLineDash([.026,.219]); c.lineDashOffset=-time*.38
      poly(c,line,null,'#1c1b29a6',w*2.35)
    }
    poly(c,line,null,color+'44',w*2.7)
    poly(c,line,null,color,w*1.5)
    poly(c,line,null,'#fffdeb',w*.63)
    c.setLineDash([])
    if(f<1 || ends.get(s.ballId)===s) {
      glow(c,x,y,.51,color+'c4')
      // Physics traces the beam centre. Mark it even under the cosmetic orb.
      if(flying && orb && !s.shard)c.drawImage(orb,x-.125,y-.125,.25,.25)
      if(!flying)oval(c,x,y,.128,.128,'#1c1b29bf')
      oval(c,x,y,flying?.035:.09,flying?.035:.09,'white',color,.015)
    }
  }
  c.restore()
  for (const e of shot.events){
    if(e.distance>distance)break
    if(e.type==='BALL_SPLIT' || e.type==='SPORE_BURST')spark(c,e.x,e.y,.17,'#fff9cd')
    if(['BOUNCE','ORB_BOOST','PAD_BOOST','GATE_PASS'].includes(e.type)) {
      oval(c,e.x,e.y,.112,.112,'#192030cb',hue(p,e.mult),.028)
      spark(c,e.x,e.y,.16,'#fff')
      badge(c,e.x+(e.nx||0)*.46,e.y+(e.ny||0)*.38-.24,txt.mult(e.mult),hue(p,e.mult),unit)
    }
  }
  if(!flying)for(const e of shot.events){
    if(e.type==='PRISM_PLACED' && shot.nextState.prisms.some(p=>p.id===e.id))prism(c,e,true,false,time)
  }
}

function tutorial(c,angle,time) {
  const phase=time%2.6, d=1.3+Math.min(1,phase/1.5)*1.18
  c.save(); c.translate(cannonX+Math.cos(angle)*d,cannonY-Math.sin(angle)*d)
  c.globalAlpha=Math.min(1,phase*5,(2.6-phase)*3)
  oval(c,0,0,.26,.26,'#ffffff2b','#fff7cc',.033)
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
    if(!w || !h)return
    this.dpr=Math.min(devicePixelRatio,2)
    this.canvas.width=w*this.dpr; this.canvas.height=h*this.dpr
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
    if(bg!==this.bg){
      scenery(this.scene,this.scene.clientWidth,this.scene.clientHeight,dpr,id,p,assets.get(bg))
      this.bg=bg
    }
    if(this.tiles!==state.tiles){
      cache.width=canvas.width;cache.height=canvas.height
      const layer=cache.getContext('2d')
      layer.setTransform(u,0,0,u,(canvas.width-WIDTH*u)/2,(canvas.height-HEIGHT*u)/2)
      surface(layer,state,p,assets)
      this.tiles=state.tiles
    }
    c.clearRect(0,0,canvas.width,canvas.height)
    const [dx,dy]=this.effects.offset()
    c.save()
    c.translate(Math.round(dx*dpr),Math.round(dy*dpr))
    c.drawImage(cache,0,0)
    c.transform(u,0,0,u,(canvas.width-WIDTH*u)/2,(canvas.height-HEIGHT*u)/2)
    c.lineJoin='round'; c.lineCap='round'
    const preview=aim || hint || guide
    const twins=new Map()
    for(const i of state.items){
      if(i.linkId==null)continue
      const partner=twins.get(i.linkId)
      if(!partner){twins.set(i.linkId,i); continue}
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
    for(const item of state.prisms)prism(c,item,false,preview?.events.some(e=>e.type==='PRISM_EVICTED' && e.id===item.id),time)
    const kick=flight && flight.age<.21 ? .214*Math.sin(Math.PI*Math.sqrt(flight.age/.21)) : 0
    const start=(assets.get('cannons/barrel_'+id)?muzzle(id):.915)-kick
    cannon(c,id,p,assets,angle,kick,superBall,time,!!preview,flight?.age)
    if(!flight){
      if(hint && hint.events[0].angleRad!==aim?.events[0].angleRad)beam(c,p,hint,'hint',Infinity,time,unit,txt,start)
      if(aim || guide)beam(c,p,aim || guide,'preview',Infinity,time,unit,txt,start)
    }
    // Keep dotted guides behind the target and its medallion. Live balls fly above it.
    for(const i of state.items)if(isMob(i)){
      const match=type=>preview?.events.some(e=>e.id===i.id && e.type===type)
      const reaction=match('MOB_HIT') && !match('LINK_REVIVE')?'MOB_HIT':match('SHIELD_BLOCK')?'SHIELD_BLOCK':null
      entity(c,i,id,assets,time,reaction,unit,txt)
    }
    if(flight)beam(c,p,flight.shot,'flight',flight.distance,time,unit,txt,start,assets.get('ui/'+projectile(id)))
    if(guide && state.id===1 && !superBall)tutorial(c,angle,time)
    this.effects.draw(c)
    c.restore()
    if(!canvas.dataset.painted)canvas.dataset.painted=String(performance.now())
  }
}
