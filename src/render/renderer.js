import { biomes } from '../themes/biomes.mjs'
import { surface,prism,entity,cannon,badge,muzzle } from './art.js?v=4'
import { oval,poly,glow,spark,seedRandom } from './draw.js'
import { scenery } from './scenery.js'
import { WIDTH,HEIGHT,cannonX,cannonY } from '../core/constants.mjs'

const hue=(p,m)=>m===1?p.beam:m===2?'#29f1f0':m===3?'#fb75ff':'#fff352'

function beam(c,p,shot,mode,distance,time,unit,txt,start) {
  c.save()
  const guide=mode==='hint', flying=mode==='flight'
  if(guide)c.globalAlpha=.68+.25*Math.sin(time*5)
  for(const s of shot.segments) {
    if(distance<s.distance)break
    const f=Math.min(1,(distance-s.distance)/s.length)
    const x=s.x+(s.x2-s.x)*f,y=s.y+(s.y2-s.y)*f
    const trim=s.distance===0 ? start/s.length : 0
    if(f<trim)continue
    const line=[s.x+(s.x2-s.x)*trim,s.y+(s.y2-s.y)*trim,x,y],color=hue(p,s.mult)
    const w=.063+.018*Math.min(4,s.mult-1)
    if(!flying){
      poly(c,line,null,color+'39',w*1.6)
      c.setLineDash([.026,.219]); c.lineDashOffset=-time*.38
    }
    poly(c,line,null,color+'44',w*2.7)
    poly(c,line,null,color,w*1.5)
    poly(c,line,null,'#fffdeb',w*.63)
    c.setLineDash([])
    if(f<1 || s===shot.segments.at(-1)) {
      glow(c,x,y,.51,color+'c4')
      oval(c,x,y,.112,.112,'white',color,.039)
    }
  }
  c.restore()
  for (const e of shot.events){
    if(e.distance>distance)break
    if(e.type==='BOUNCE' || e.type==='ORB_BOOST') {
      spark(c,e.x,e.y,.16,'#fff')
      badge(c,e.x+(e.nx||0)*.46,e.y+(e.ny||0)*.38-.24,txt.mult(e.mult),hue(p,e.mult),unit)
    }
  }
  if(!flying && shot.previewGhostPrism)prism(c,shot.previewGhostPrism,true,false,time)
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
  particles=[]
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
  burst(e) {
    const rnd=seedRandom(Math.floor(e.x*233+e.y*16))
    const color=({BOMB_EXPLODE:'#ff873d',BLOCK_CRACK:'#fcbd67',MOB_HIT:'#ff647f',PRISM_PLACED:'#46ffdf',BOUNCE:'#fff87d',SHIELD_BLOCK:'#7adcff',ORB_BOOST:'#fff079',PORTAL_JUMP:'#daa2ff'})[e.type]
    if(!color)return
    for(let i=0;i<(e.type==='BOMB_EXPLODE'?36:14);i++){
      const a=rnd()*Math.PI*2,v=(1+rnd()*3)*(e.type==='BOMB_EXPLODE'?1.7:1)
      this.particles.push({x:e.x,y:e.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.2+rnd()*.29,color:i%3?color:'#fff'})
    }
  }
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
    c.clearRect(0,0,canvas.width,canvas.height); c.drawImage(cache,0,0)
    c.save();c.setTransform(u,0,0,u,(canvas.width-WIDTH*u)/2,(canvas.height-HEIGHT*u)/2)
    c.lineJoin='round'; c.lineCap='round'
    const preview=aim || hint || guide
    for(const i of state.items){
      const event=preview?.events.find(e=>e.id===i.id && ['MOB_HIT','SHIELD_BLOCK'].includes(e.type))
      entity(c,i,id,assets,time,event?.type,unit,txt)
    }
    for(const item of state.prisms)prism(c,item,false,item.id===preview?.previewEvictPrismId,time)
    const kick=flight?Math.max(0,.16-flight.distance*.085):0
    const start=(assets.get('cannons/barrel_'+id)?muzzle:.915)-kick
    if(model.mouseHeld){
      const color=aim?'#ffec93':'#ff8473'
      oval(c,cannonX,cannonY,.65,.65,null,'#251d20ac',.09)
      oval(c,cannonX,cannonY,.65,.65,null,color,.045)
    }
    cannon(c,id,p,assets,angle,kick,superBall)
    if(flight)beam(c,p,flight.shot,'flight',flight.distance,time,unit,txt,start)
    else {
      if(hint)beam(c,p,hint,'hint',Infinity,time,unit,txt,start)
      if(aim || guide)beam(c,p,aim || guide,'preview',Infinity,time,unit,txt,start)
    }
    if(guide)tutorial(c,angle,time)
    for(const i of this.particles){
      i.life-=dt;i.x+=dt*i.vx;i.y+=dt*i.vy;i.vy+=dt*6
      spark(c,i.x,i.y,Math.max(0,i.life*.24),i.color)
    }
    this.particles=this.particles.filter(i=>i.life>0)
    c.restore()
    if(!canvas.dataset.painted)canvas.dataset.painted=String(performance.now())
  }
}
