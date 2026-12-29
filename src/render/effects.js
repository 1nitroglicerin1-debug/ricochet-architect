import { cannonX, cannonY } from '../core/constants.mjs?v=17'
import { glow, oval, poly, seedRandom, spark } from './draw.js?v=17'

const ink='#2B170E', duration=.76, shake=.14
const colors={
  SPORE_BURST:'#baff64', BALL_SPLIT:'#eca5ff', LINK_REVIVE:'#ffe68e',
  PAD_BOOST:'#afff8a', GATE_PASS:'#ffdb5e', GEAR_HIT:'#ffbd62',
  BLOCK_CRACK:'#fcbd67', MOB_HIT:'#ff647f', PRISM_PLACED:'#46ffdf',
  BOUNCE:'#fff87d', SHIELD_BLOCK:'#7adcff', ORB_BOOST:'#fff079', PORTAL_JUMP:'#daa2ff'
}
const fire=[
  ['#ffb11b','#ffea52','#fffeda'],
  ['#ed5313','#ff9820','#fff274'],
  ['#a62b16','#f74917','#ffad25'],
  ['#59342d','#965146','#dc7945'],
  ['#382c30','#554548','#91736a']
]
const clamp=t=>Math.max(0,Math.min(1,t))

function burst(x,y,rnd) {
  function fan(count,make) {
    return Array.from({length:count},(_,i)=>{
      const angle=(i+rnd()*.6)*Math.PI*2/count
      return {dx:Math.cos(angle),dy:Math.sin(angle),angle,...make(i)}
    })
  }
  return {x,y,age:0,
    puffs:fan(12,i=>({
      inner:i%3===0,
      reach:i%3===0?.28+rnd()*.15:.75+rnd()*.29,
      size:.36+rnd()*.25, lift:.55+rnd()*.62, speed:1+rnd()*.19
    })).sort((a,b)=>a.inner-b.inner || a.dy-b.dy),
    rays:fan(15,i=>({
      reach:1.55+rnd()*1.04, length:.27+rnd()*.48,
      life:.35+rnd()*.25, star:i%3===0
    }))
  }
}

function explosion(c,{x,y,age,puffs,rays}) {
  c.save()
  c.translate(x,y)
  const t=age/duration, wave=clamp(age/.34)
  if(wave<1){
    c.globalAlpha=1-wave
    glow(c,0,0,2.7,'#ff9126df')
    const r=.2+1.68*(1-(1-wave)**3)
    oval(c,0,0,r,r,null,'#fc5b12',.22*(1-wave))
    oval(c,0,0,r,r,null,'#fff9c6',.134*(1-wave))
  }
  for(const ray of rays){
    const u=age/ray.life
    if(u>=1)continue
    const d=ray.reach*(1-Math.exp(-5*u))
    c.save()
    c.globalAlpha=1-u*u
    c.translate(d*ray.dx,d*ray.dy+.38*u*u)
    c.rotate(ray.angle)
    if(ray.star){
      c.rotate(u*3)
      spark(c,0,0,.24*(1-u),ink)
      spark(c,0,0,.19*(1-u),'#fff8a0')
    } else {
      const l=ray.length*(1-u)
      poly(c,[-l,0,0,-.077,.32*l,0,0,.077],'#ffb414',ink,.032*(1-u))
      poly(c,[-l*.72,0,0,-.036,.22*l,0,0,.036],'#fff9bd')
    }
    c.restore()
  }
  for(const puff of puffs){
    const u=t*puff.speed
    if(u>=1)continue
    const d=puff.reach*(1-(1-u)**5)
    const r=puff.size*(.42+.58*clamp(u*8))*(1-clamp((u-.39)/.61)**1.5)
    const px=d*puff.dx, py=d*puff.dy-puff.lift*u*u
    // The rim cools before the centre.
    const heat=u+(puff.inner?0:.14*(1-u))
    const [shadow,body,light]=fire[heat<.19?0:heat<.37?1:heat<.54?2:heat<.67?3:4]
    c.globalAlpha=clamp((1-u)*4)
    oval(c,px,py,r,r,shadow,ink,.11*r)
    oval(c,px-.045*r,py-.126*r,.91*r,.81*r,body)
    oval(c,px-.27*r,py-.5*r,.4*r,.18*r,light,null,0,-.46)
  }
  if(age<.36){
    const u=age/.36
    c.save()
    c.globalAlpha=clamp(2-2*u)
    const size=.35+Math.sin(Math.PI*u)*.85
    c.scale(size,size)
    c.rotate(-.16+u*.36)
    poly(c,[-1.28,-.43,-.44,-.4,-.78,-1.16,-.1,-.53,.39,-1.4,.4,-.42,
      1.16,-.72,.59,-.06,1.29,.35,.33,.33,.62,1.11,-.06,.53,-.63,1.2,
      -.48,.31,-1.2,.56,-.58,-.06],'#ffb11b','#bc3614',.038)
    poly(c,[-.95,-.32,-.24,-.24,-.46,-.76,0,-.32,.29,-.93,.26,-.23,
      .76,-.47,.36,0,.92,.25,.16,.19,.38,.72,-.05,.32,-.38,.78,
      -.32,.13,-.78,.34,-.35,-.06],'#fff472')
    spark(c,0,0,.6,'#fffde4')
    c.restore()
  }
  if(age<.07){
    const u=age/.07
    c.globalAlpha=1-u*u
    spark(c,0,0,1.56,'#ffffdf')
    oval(c,0,0,.77,.77,'#fffde3')
  }
  c.restore()
}

export class Effects {
  motions=new Map()
  links=[]
  motion(id){return this.motions.get(id) ?? 0}
  blasts=[]
  sparks=[]
  labels=[]
  rings=[]
  get active(){return this.blasts.length>0 || this.sparks.length>0 || this.labels.length>0 || this.rings.length>0}
  clear(){
    this.motions.clear()
    this.bump=null
    this.rings.length=this.labels.length=0
    this.links.length=this.blasts.length=this.sparks.length=0
  }
  startAim(){
    this.sparks=this.sparks.filter(s=>!s.fan)
    this.labels=this.labels.filter(l=>l.banner)
  }
  label({x,y,mult},text,banner=false){
    // Leave room for the full ascent inside the playing field, including
    // top-row hits. Replace nearby numbers instead of stacking text.
    const inset=banner?1.35:.48
    x=Math.max(inset,Math.min(7-inset,x))
    y=Math.max(1.16,Math.min(8.65,y-.32))
    for(let i=this.labels.length-1;i>=0;i--){
      const l=this.labels[i]
      if(banner && l.banner){
        if(l.text===text)return
        this.labels.splice(i,1)
        continue
      }
      if(Math.abs(l.x-x)<(banner || l.banner?1.85:.8) && Math.abs(l.y-y)<.78){
        if(l.banner && !banner)return
        this.labels.splice(i,1)
      }
    }
    if(this.labels.length===5)this.labels.shift()
    const color=banner?'#fff092':mult===2?'#7effff':mult===3?'#ffc2ff':'#ffdd61'
    this.labels.push({x,y,color,text,banner,age:0,life:.65})
  }
  emit({x,y,id,type,blast,fromX,fromY,nx,ny},{metal,heavy,incoming,finish}={}){
    const bomb=type==='BOMB_EXPLODE', spore=type==='SPORE_BURST'
    if(heavy || bomb || spore){
      const angle=incoming?Math.atan2(incoming.y2-incoming.y,incoming.x2-incoming.x):Math.atan2(y-cannonY,x-cannonX)
      const power=bomb?5:spore?4:3
      if(!this.bump || this.bump.age || this.bump.power<power)
        this.bump={age:0,power,dx:Math.cos(angle),dy:Math.sin(angle)}
    }
    if(spore || finish){
      if(this.rings.length===6)this.rings.shift()
      this.rings.push({x,y,age:0,life:finish?.44:.34,color:finish?'#ffe593':'#baff6c'})
    }
    if(['GEAR_HIT','BUMPER_HIT','RELAY_TURN'].includes(type))this.motions.set(id,1)
    if(type==='LINK_REVIVE')this.links.push({x,y,fromX,fromY,age:0,life:.42})
    const rnd=seedRandom(Math.floor(x*233+y*16))
    if(type==='BOMB_EXPLODE'){
      if(this.blasts.length===3)this.blasts.shift()
      this.blasts.push(burst(x,y,rnd))
      return
    }
    const fan=type==='BOUNCE' || type==='PRISM_PLACED'
    const color=fan?(metal?'#ffbf39':'#a6faff'):colors[type]
    if(!color)return
    const debris=type==='BLOCK_CRACK' || type==='MOB_HIT'
    const count=fan?7:blast?5:12
    if(this.sparks.length+count>48)this.sparks.splice(0,this.sparks.length+count-48)
    for(let i=0;i<count;i++){
      const a=fan?Math.atan2(ny,nx)+(i-3+rnd()*.4-.2)*.34:rnd()*Math.PI*2
      const v=fan?3+rnd()*4:1+rnd()*3
      this.sparks.push({x,y,dx:Math.cos(a)*v,dy:Math.sin(a)*v,fan,
        age:0,life:.2+rnd()*(fan?.14:.29),chip:debris && i%2,color:i%3?color:'#fff8cb'})
    }
  }
  advance(dt,scale=1){
    if(dt<=0)return
    const step=Math.min(.05,dt)
    for(const [id,t] of this.motions){
      if(t<=step*5)this.motions.delete(id)
      else this.motions.set(id,t-step*5)
    }
    if(this.bump && (this.bump.age+=step)>=shake)this.bump=null
    for(const list of [this.blasts,this.sparks,this.links,this.rings,this.labels]){
      let kept=0
      for(const effect of list){
        effect.age+=list===this.labels || list===this.rings?step:step*scale
        if(effect.age<(effect.life??duration))list[kept++]=effect
      }
      list.length=kept
    }
  }
  offset(){
    if(!this.bump)return [0,0]
    const {age,power,dx,dy}=this.bump
    const amplitude=power*(1-age/shake)**2*Math.cos(135*age)
    return [amplitude*dx,amplitude*dy]
  }
  draw(c){
    for(const {x,y,age,life,color} of this.rings){
      const t=age/life,r=.27+1.85*(1-(1-t)**3)
      c.save()
      c.globalAlpha=(1-t)**1.5
      glow(c,x,y,2.4,color+'cf')
      oval(c,x,y,r,r,null,color,.095*(1-t))
      oval(c,x,y,r*.92,r*.92,null,'#fffed9',.026)
      c.restore()
    }
    for(const l of this.links){
      const f=1-l.age/l.life
      poly(c,[l.fromX,l.fromY,l.x,l.y],null,'#fff2a1',.09*f)
      spark(c,l.x,l.y,.56*f,'#fffbd5')
    }
    for(const b of this.blasts)explosion(c,b)
    for(const s of this.sparks){
      const u=s.age/s.life,d=s.age*(1-.5*u)
      const x=s.x+s.dx*d,y=s.y+s.dy*d+3*s.age*s.age,r=.13*(1-u)
      if(s.fan){
        const trail=[x-s.dx*.036*(1-u),y-s.dy*.036*(1-u),x,y]
        poly(c,trail,null,s.color,r*.46)
        poly(c,trail,null,'#fffde5',r*.21)
      } else if(s.chip){
        c.save(); c.translate(x,y); c.rotate(u*7)
        poly(c,[-r,-r,.7*r,-.5*r,r,.3*r,0,r],s.color,ink,r*.24)
        c.restore()
      } else spark(c,x,y,r,s.color)
    }
    for(const l of this.labels){
      const t=l.age/l.life
      c.save()
      c.translate(l.x,l.y-.81*(1-(1-t)**2))
      const scale=.01*(1+.15*Math.sin(Math.min(1,t*3.4)*Math.PI))
      c.scale(scale,scale)
      c.globalAlpha=clamp((1-t)*2.5)
      c.font=l.banner?'900 29px "Segoe UI", Arial, sans-serif':'900 38px "Segoe UI", Arial, sans-serif'
      c.textAlign='center';c.textBaseline='middle'
      c.strokeStyle='#25132f';c.lineWidth=7
      c.strokeText(l.text,0,0,l.banner?222:76)
      c.fillStyle=l.color
      c.fillText(l.text,0,0,l.banner?222:76)
      c.restore()
    }
  }
}
