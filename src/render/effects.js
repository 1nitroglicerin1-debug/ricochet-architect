import { glow, oval, poly, seedRandom, spark } from './draw.js?v=13'

const ink='#2B170E', duration=.76, shake=.2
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
  get active(){return this.blasts.length>0 || this.sparks.length>0}
  clear(){
    this.motions.clear()
    this.links.length=this.blasts.length=this.sparks.length=0
  }
  emit({x,y,id,type,blast,fromX,fromY}){
    if(['GEAR_HIT','BUMPER_HIT','RELAY_TURN'].includes(type))this.motions.set(id,1)
    if(type==='LINK_REVIVE')this.links.push({x,y,fromX,fromY,age:0,life:.42})
    const rnd=seedRandom(Math.floor(x*233+y*16))
    if(type==='BOMB_EXPLODE'){
      if(this.blasts.length===3)this.blasts.shift()
      this.blasts.push(burst(x,y,rnd))
      return
    }
    const color=colors[type]
    if(!color)return
    const debris=type==='BLOCK_CRACK' || type==='MOB_HIT'
    const count=blast?5:12
    if(this.sparks.length+count>48)this.sparks.splice(0,this.sparks.length+count-48)
    for(let i=0;i<count;i++){
      const a=rnd()*Math.PI*2,v=1+rnd()*3
      this.sparks.push({x,y,dx:Math.cos(a)*v,dy:Math.sin(a)*v,
        age:0,life:.2+rnd()*.29,chip:debris && i%2,color:i%3?color:'#fff8cb'})
    }
  }
  advance(dt){
    if(dt<=0)return
    const step=Math.min(.05,dt)
    for(const [id,t] of this.motions){
      if(t<=step*5)this.motions.delete(id)
      else this.motions.set(id,t-step*5)
    }
    for(const list of [this.blasts,this.sparks,this.links]){
      let kept=0
      for(const effect of list){
        effect.age+=step
        if(effect.age<(effect.life??duration))list[kept++]=effect
      }
      list.length=kept
    }
  }
  offset(){
    // Only the newest detonation drives the camera, in CSS pixels.
    const age=this.blasts.at(-1)?.age
    if(age===undefined || age>=shake)return [0,0]
    const amplitude=5*(1-age/shake)**2
    return [amplitude*Math.cos(142*age),amplitude*Math.sin(142*age)]
  }
  draw(c){
    for(const l of this.links){
      const f=1-l.age/l.life
      poly(c,[l.fromX,l.fromY,l.x,l.y],null,'#fff2a1',.09*f)
      spark(c,l.x,l.y,.56*f,'#fffbd5')
    }
    for(const b of this.blasts)explosion(c,b)
    for(const s of this.sparks){
      const u=s.age/s.life,d=s.age*(1-.5*u)
      const x=s.x+s.dx*d,y=s.y+s.dy*d+3*s.age*s.age,r=.13*(1-u)
      if(s.chip){
        c.save(); c.translate(x,y); c.rotate(u*7)
        poly(c,[-r,-r,.7*r,-.5*r,r,.3*r,0,r],s.color,ink,r*.24)
        c.restore()
      } else spark(c,x,y,r,s.color)
    }
  }
}
