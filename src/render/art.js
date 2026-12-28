import { oval,rect,poly,grad,glow,seedRandom,spark } from './draw.js?v=10'
import { nineSlice } from './assets.js?v=10'
import { exposedFaces,polygon } from '../core/sim.mjs?v=10'
import { WIDTH,HEIGHT,cannonX,cannonY,RADIUS } from '../core/constants.mjs?v=10'

const ink='#0b2431', gold=['#fff5b0','#ffbe32','#ac5719']
function jewel(c,x,y,size,color) {
  c.save(); c.translate(x,y); c.scale(size,size)
  poly(c,[0,-1,.8,0,0,1,-.8,0],color,ink,.12)
  poly(c,[0,-1,.8,0,0,.18,-.8,0],'#ffffff77')
  poly(c,[0,.18,.8,0,0,1],'#00000045')
  poly(c,[0,-1,-.8,0,-.2,-.25],'#fff')
  c.restore()
}

function frame(c,p) {
  const edge=p.frame
  rect(c,-.248,-.167,7.496,10.47,.31,'#03172192')
  rect(c,-.225,-.225,7.45,10.45,.24,edge[2],ink,.082)
  rect(c,-.198,-.2,7.396,10.39,.22,edge[1],edge[0],.034)
  for(const [x,y,a,n] of [[0,0,0,7],[7,0,1,10],[7,10,2,7],[0,10,3,10]]) {
    c.save(); c.translate(x,y); c.rotate(a*Math.PI/2)
    for(let i=1;i<n;i++) {
      poly(c,[i,-.18,i,-.04],null,edge[2],.03)
      poly(c,[i+.034,-.18,i+.034,-.04],null,edge[0],.015)
    }
    for(const i of [1,n-1]){
      rect(c,i-.155,-.22,.31,.2,.04,grad(c,-.22,.2,gold),edge[2],.033)
      oval(c,i,-.12,.042,.042,edge[2])
    }
    c.restore()
  }
  rect(c,-.043,-.043,7.086,10.086,.1,ink,edge[2],.053)
  for(const x of [0,7]) for(const y of [0,10]){
    c.save(); c.translate(x,y); c.scale(x?-1:1,y?-1:1)
    poly(c,[-.27,.54,-.27,-.11,-.11,-.27,.54,-.27,.42,-.086,.11,.015,.015,.11,-.086,.42],
      grad(c,-.28,.6,gold),edge[2],.04)
    jewel(c,-.055,-.055,.186,'#19e5b4')
    c.restore()
  }
}

function rock(c,t,p,rnd) {
  if(t.type==='wall' || t.type==='wedge'){
    c.fillStyle=grad(c,0,1,[p.wall[1],p.wall[2]])
    c.fillRect(0,0,1,1)
    for(let i=0;i<6;i++) {
      const x=.2+rnd()*.55,y=.3+rnd()*.42
      rect(c,x,y,.04+rnd()*.086,.05,.022,i%2?'#ffffff24':'#061b312b')
    }
    return
  }
  const obs=t.type==='obsidian'
  const a=obs?['#c889fb','#6b398e','#402658','#281c3b']:['#fff1a7','#efa657','#ae5835','#783224']
  const shape=[.03,.16,.15,.035,.83,.035,.965,.16,.965,.87,.85,.968,.14,.968,.03,.845]
  poly(c,shape,a[3],ink,.055)
  const top=[.05,.14,.15,.045,.84,.045,.946,.15,.925,.683,.81,.82,.162,.82,.05,.72]
  poly(c,top,grad(c,0,.9,[a[1],a[2]]),a[3],.025)
  poly(c,[.05,.14,.15,.04,.84,.04,.946,.15,.835,.22,.59,.185,.49,.229,.176,.2,.05,.35],a[0])
  poly(c,[.95,.16,.955,.84,.82,.94,.81,.82,.91,.65,.85,.39],a[2])
  poly(c,[.08,.2,.18,.17,.13,.48,.075,.54],'#ffffff38')
  if(obs) {
    poly(c,[.18,.208,.47,.23,.85,.72,.56,.58,.34,.8],'#251b3b')
    poly(c,[.47,.23,.83,.14,.73,.47],'#d881ff55')
  } else {
    for(const pts of [[.22,.03,.47,.29,.34,.54,.67,.67,.63,.94],[.34,.54,.18,.47,.03,.6],[.47,.29,.65,.33,.92,.14]])
      poly(c,pts,null,a[3],.057)
  }
}

function wallTexture(c,img,open) {
  // A missing face is shared with the tile across that edge.
  const hasTop=!open.has('T'),hasBottom=!open.has('B')
  const hasLeft=!open.has('L'),hasRight=!open.has('R')
  const cutX=img.width*.05,cutY=img.height*.05
  const x=hasLeft?cutX:0,y=hasTop?cutY:0
  const w=img.width-x-(hasRight?cutX:0),h=img.height-y-(hasBottom?cutY:0)
  c.drawImage(img,x,y,w,h,0,0,1,1)
}

function bumper(c,f,metal) {
  // Faces run clockwise. Local +y always points into the solid triangle.
  const len=f.length
  c.save()
  c.translate(f.x,f.y)
  c.transform(-f.ny,f.nx,-f.nx,-f.ny,0,0)
  poly(c,[0,0,len,0,len-.11,.11,.11,.11],grad(c,0,.11,metal))
  poly(c,[.024,.016,len-.024,.016],null,'#fffceec9',.018)
  for(const x of [.16,len-.16]){
    oval(c,x,.057,.039,.039,metal[2])
    oval(c,x,.053,.026,.026,grad(c,.026,.054,metal))
    oval(c,x-.007,.044,.011,.009,'#fffdf4')
  }
  c.restore()
}

function walls(c,{tiles,chapterId:id},faces,p,assets,rnd) {
  const u=c.getTransform().a,shape=new Path2D(),open=new Map()
  for(const t of tiles){
    const [[x,y],...points]=polygon(t)
    shape.moveTo(x,y)
    for(const [a,b] of points)shape.lineTo(a,b)
    shape.closePath()
    open.set(t,new Set())
  }
  for(const f of faces)open.get(f.tile).add(f.side)

  c.save()
  c.shadowColor='rgba(18,22,16,.34)'
  c.shadowBlur=.16*u
  c.shadowOffsetX=.08*u
  c.shadowOffsetY=.14*u
  c.fillStyle=p.wall[3]
  c.fill(shape)
  c.restore()

  c.save()
  c.clip(shape)
  for(const t of tiles){
    c.save()
    c.translate(t.x,t.y)
    if(t.orientation){
      c.translate(.5,.5)
      c.rotate(['TL','TR','BR','BL'].indexOf(t.orientation)*Math.PI/2)
      c.translate(-.5,-.5)
    }
    const key=t.type==='obsidian'?'tiles/obsidian_wall':t.type==='fragile_block'?'objects/fragile_block':'tiles/'+id+'_'+t.type
    const alt=id==='lava' && t.type==='wall' && (t.x+t.y)%2===1
    const img=assets.get(alt?'tiles/lava_wall_alt':key)
    if(!img)rock(c,t,p,rnd)
    else if(t.type==='wall')wallTexture(c,img,open.get(t))
    else c.drawImage(img,0,0,1,1)
    if(t.type==='wall' || t.type==='wedge'){
      c.fillStyle=id==='forest'?'#2434244d':'#221f3029'
      c.fillRect(0,0,1,1)
    }
    c.restore()
  }

  // Orient the bevel inward along exposed edges only, with no shared seams.
  c.lineCap='butt'
  for(const f of faces){
    if(f.side==='D')continue
    c.save()
    c.translate(f.x,f.y)
    c.transform(-f.ny,f.nx,-f.nx,-f.ny,0,0)
    if(f.side==='B'){
      c.fillStyle='rgba(28,24,20,.44)'
      c.fillRect(0,0,1,.17)
      c.fillStyle='rgba(255,239,198,.34)'
      c.fillRect(0,.17,1,.022)
    }
    c.fillStyle=f.side==='T' || f.side==='L'?'rgba(255,250,232,.46)':'rgba(28,24,20,.32)'
    c.fillRect(0,0,1,.065)
    c.fillStyle=p.rim
    c.fillRect(0,0,1,.045)
    c.restore()
  }
  for(const f of faces)if(f.side==='D')bumper(c,f,p.metal)
  c.restore()
}

export function surface(c,state,p,assets) {
  const id=state.chapterId, rnd=seedRandom(31)
  c.lineJoin='round'; c.lineCap='round'
  const border=assets.get('frames/frame_'+id)
  if(border){
    rect(c,-.26,-.26,WIDTH+.52,HEIGHT+.52,.24,p.wall[3],p.rim,.05)
    nineSlice(c,border,id)
    rect(c,-.255,-.255,WIDTH+.51,HEIGHT+.51,.24,null,p.metal[0]+'69',.024)
  } else frame(c,p)
  c.fillStyle=grad(c,0,HEIGHT,p.floor)
  c.fillRect(0,0,WIDTH,HEIGHT)
  const floors=['a','b'].map(k=>assets.get('tiles/'+id+'_floor_'+k))
  if(floors.every(Boolean)){
    c.save()
    c.globalCompositeOperation='soft-light'
    c.globalAlpha=p.floorAlpha
    for(let row=0;row<3;row++)for(let col=0;col<2;col++){
      c.drawImage(floors[(row+col)%2],col*WIDTH/2,row*HEIGHT/3,WIDTH/2,HEIGHT/3)
    }
    c.restore()
  }
  for(const [x,y,a,w] of [[0,0,0,WIDTH],[WIDTH,0,1,HEIGHT],[WIDTH,HEIGHT,2,WIDTH],[0,HEIGHT,3,HEIGHT]]){
    c.save(); c.translate(x,y); c.rotate(a*Math.PI/2)
    if(a<2){
      const h=a?WIDTH:HEIGHT
      for(let i=1;i<h;i++){
        c.fillStyle='#19202f14';c.fillRect(0,i-.012,w,.012)
        c.fillStyle='#fff9db1c';c.fillRect(0,i,w,.012)
      }
    }
    if(id==='lava'){
      c.fillStyle=grad(c,0,.85,['#ff88402e','#ff884000'])
      c.fillRect(0,0,w,.85)
    }
    const depth=a===0?.62:.49
    c.fillStyle=grad(c,0,depth,['#131219a6','#14131c50','#17172518','#17172500'])
    c.fillRect(0,0,w,depth)
    c.restore()
  }
  rect(c,-.023,-.023,WIDTH+.046,HEIGHT+.046,.05,null,p.rim,.046)
  rect(c,-.055,-.055,WIDTH+.11,HEIGHT+.11,.075,null,p.metal[0]+'99',.02)
  const u=c.getTransform().a
  const faces=exposedFaces(state.tiles)
  walls(c,state,faces,p,assets,rnd)
  for (const f of faces.filter(f=>f.ice)){
    c.save(); c.translate(f.cx,f.cy); c.rotate(Math.atan2(f.nx,-f.ny))
    const img=assets.get('objects/ice_mirror')
    if(img){
      const height=f.length*img.height/img.width
      c.shadowColor='#36ddff'
      c.shadowBlur=.09*u
      c.drawImage(img,-f.length/2,-height/2,f.length,height)
    }
    else {
      rect(c,-f.length/2,-.093,f.length,.186,.06,grad(c,-.1,.2,['#edffff','#43f4ff','#3689ff']),ink,.027)
      for(let j=-1;j<2;j++)poly(c,[j*.23-.06,.06,j*.23+.04,-.06],null,'#ffffff',.045)
    }
    c.restore()
  }
}

export function prism(c,item,ghost,evict,time) {
  c.save(); c.translate(item.x,item.y); c.rotate(Math.atan2(item.nx,-item.ny))
  if(ghost)c.globalAlpha=.73+.22*Math.sin(5*time)
  const color=evict?'#ff3a63':'#16f6e1'
  glow(c,0,0,.63,color+'73')
  const length=item.length
  rect(c,-length/2,-.04,length,.13,.04,grad(c,-.04,.13,gold),ink,.03)
  poly(c,[-.39,0,-.24,-.19,0,-.29,.24,-.19,.39,0,0,.085],color,ink,.035)
  poly(c,[-.39,0,0,-.29,-.16,-.02],'#eaffff')
  poly(c,[0,.085,.24,-.19,.39,0],'#1b75ec')
  poly(c,[-.16,-.02,0,-.29,.12,-.04],'#ffffff89')
  spark(c,-.17,-.21,.096,'#fff')
  c.restore()
}

// Ratios measured from the top of the cropped barrels to their axle and bore.
const axle={forest:.65,lava:.55,glacier:.53,desert:.70}
const barrelHeight={forest:1.5,lava:1.36,glacier:1.34,desert:1.47}
export const muzzle=id=>barrelHeight[id]*(axle[id]-.08)
export function cannon(c,id,p,assets,angle,kick,superBall) {
  c.save(); c.translate(cannonX,cannonY)
  const [hi,mid,lo]=superBall?['#ffebff','#c979ff','#631abf']:p.gun
  const base=assets.get('cannons/base_'+id),barrel=assets.get('cannons/barrel_'+id)
  // A socket built into the bottom rail, centred on the unchanged axle.
  c.save()
  c.shadowColor='#16111b85'
  c.shadowBlur=.12*c.getTransform().a
  c.shadowOffsetY=.06*c.getTransform().a
  oval(c,0,.12,.87,.71,p.wall[3],p.rim,.04)
  c.restore()
  oval(c,0,.055,.87,.71,grad(c,-.66,1.42,p.metal),p.metal[2],.035)
  oval(c,0,.05,.805,.646,grad(c,-.6,1.3,[p.wall[2],p.wall[3]]),p.metal[0],.022)
  for(const x of [-.72,.72]){
    oval(c,x,.06,.055,.055,grad(c,0,.11,p.metal),p.metal[2],.017)
  }
  oval(c,0,0,.59,.59,ink,superBall?'#efaaff':p.frame[0],.028)
  if(!base){
    rect(c,-.69,.13,1.38,.35,.13,grad(c,.13,.35,[mid,lo]),ink,.06)
    oval(c,0,.06,.612,.386,lo,ink,.064)
    oval(c,0,-.025,.61,.35,mid,hi,.045)
    oval(c,0,-.044,.48,.26,'#49272e',ink,.037)
    for(const x of [-.54,.54])oval(c,x,.32,.053,.053,hi)
  } else c.drawImage(base,-.655,-.655,1.31,1.31)
  c.save(); c.rotate(Math.PI/2-angle); c.translate(0,kick)
  if(barrel){
    const pivot=axle[id], height=barrelHeight[id]
    const width=height*barrel.width/barrel.height
    c.drawImage(barrel,-width/2,-height*pivot,width,height)
    glow(c,0,-muzzle(id),superBall?.52:.22,superBall?'#e55effcc':p.beam+'9c')
    oval(c,0,-muzzle(id),.064,.035,'#fffada')
  }
  else {
    const metal=c.createLinearGradient(-.36,0,.36,0)
    ;[lo,mid,hi,mid,lo].forEach((v,i)=>metal.addColorStop(i/4,v))
    poly(c,[-.33,.06,-.255,-.86,.255,-.86,.33,.06],metal,ink,.06)
    for(const y of [-.91,-.44])rect(c,-.36,y,.72,.17,.048,metal,ink,.045)
    rect(c,-.29,-.956,.58,.082,.04,lo,hi,.026)
    oval(c,0,-.02,.372,.345,metal,ink,.058)
    oval(c,0,-.02,.241,.227,lo,hi,.037)
    jewel(c,0,-.02,.19,superBall?'#e095ff':'#27efcb')
    if(superBall)glow(c,0,-.9,.7,'#e55effa1')
  }
  c.restore(); c.restore()
}

export function badge(c,x,y,text,color,unit) {
  c.save()
  c.font='900 .335px "Segoe UI", Arial, sans-serif'
  c.textAlign='center'; c.textBaseline='middle'
  c.lineWidth=4/unit; c.strokeStyle=ink
  c.strokeText(text,x,y); c.fillStyle=color; c.fillText(text,x,y)
  c.restore()
}

function pill(c,text,color,unit,fill=color) {
  const stroke=Math.min(2,Math.max(1.5,.018*unit))/unit
  const top=RADIUS+.035
  rect(c,-.25,top,.5,.27,.11,'#111622',color,stroke)
  c.font='900 .29px "Segoe UI", Arial, sans-serif'
  c.textAlign='center'; c.textBaseline='middle'
  c.fillStyle=fill; c.fillText(text,0,top+.15,.46)
}

function slime(c,id,t) {
  const tones={
    forest:['#ffbd7d','#ff5e55','#c11954'], lava:['#fffcad','#ffbf1e','#f1461a'],
    glacier:['#ffb2ff','#cc6bff','#6936d7'],desert:['#cfff7b','#7ad736','#129778']
  }[id]
  for(const s of [-1,1]){
    c.save(); c.scale(s,1)
    poly(c,[.11,-.27,.35,-.53,.39,-.25,.25,-.08],grad(c,-.53,.34,gold),ink,.042)
    oval(c,.23,.265,.16,.095,tones[2],ink,.041)
    c.restore()
  }
  c.beginPath(); c.moveTo(-.425,.09)
  c.bezierCurveTo(-.43,-.23,-.27,-.434,0,-.434)
  c.bezierCurveTo(.27,-.434,.43,-.23,.425,.09)
  c.bezierCurveTo(.45,.389,-.45,.389,-.425,.09)
  c.fillStyle=grad(c,-.43,.74,tones); c.fill()
  c.lineWidth=.045; c.strokeStyle=ink; c.stroke()
  oval(c,-.137,-.318,.086,.036,'#ffffffaa',null,0,-.37)
  for(const s of [-1,1]) {
    c.save(); c.scale(s,1)
    oval(c,.164,-.009,.122,.134,'#fff8df',ink,.028)
    oval(c,.13,.014,.052,.086,ink)
    oval(c,.147,-.024,.021,.023,'white')
    poly(c,[.033,-.074,.301,-.188],null,ink,.064)
    oval(c,.301,.127,.066,.032,'#ffb675')
    c.restore()
  }
  poly(c,[-.078,.172,0,.136,.078,.172],null,ink,.034)
}

// Body centre and half-extents in the cropped WebPs. Exclude crowns,
// horns, fuse and decorative orbit rings from the fit.
const bodies={
  forest:[[100,114,83,98],[93,116,82,96],[110,138,84,81]],
  lava:[[96,133,89,85],[91,119,80,96],[103,133,93,87]],
  glacier:[[111,113,102,101],[96,116,90,99],[102,135,90,86]],
  desert:[[112,94,105,89],[114,105,95,96],[84,134,74,87]],
  bomb:[105,154,102,101],energy_orb:[128,113,100,100],
  portal_a:[128,128,119,119],portal_b:[128,128,119,119]
}
function body(c,img,[x,y,rx,ry],scale=1){
  const sx=RADIUS*scale/rx,sy=RADIUS*scale/ry
  c.drawImage(img,-x*sx,-y*sy,img.width*sx,img.height*sy)
}

export function entity(c,i,id,assets,time,reaction,unit,txt) {
  c.save(); c.translate(i.x+.5,i.y+.5)
  const mob=i.type.startsWith('mob_'), n=Number(i.type.at(-1))
  const img=assets.get(mob?'mobs/'+id+'_'+n:'objects/'+i.type)
  const t=time*3+i.x
  if(mob || i.type==='bomb' || i.type==='energy_orb'){
    c.save(); c.translate(.025,.355); c.scale(1,.30)
    glow(c,0,0,.50,'#17101be6')
    glow(c,0,0,.34,'#1c1521b0')
    c.restore()
  }
  if(mob){
    c.save()
    // Leave room for the enlarged sprite at the peak of its hit reaction.
    c.translate(reaction==='MOB_HIT'?.006*Math.sin(time*71):0,.009*Math.sin(t))
    if(reaction==='MOB_HIT'){
      oval(c,0,0,.52,.52,'#ff585424','#ffaf58',.031)
      for(let j=0;j<4;j++) { c.rotate(Math.PI/2);poly(c,[0,.44,0,.6],null,'#fff4bf',.04) }
    }
    if(img)body(c,img,bodies[id][n-1],1.1)
    else {c.translate(0,.04);c.scale(.83,.9);slime(c,id,t)}
    c.restore()
    if(n>1){
      const color=n===2?'#64eeff':'#ff9bfa'
      const stroke=Math.max(.018,1/unit)
      oval(c,0,0,RADIUS,RADIUS,null,'#111531aa',stroke*2)
      oval(c,0,0,RADIUS,RADIUS,color+'0b',color,stroke)
      oval(c,-.22,-.28,.07,.018,'#fff',null,0,-.67)
      pill(c,txt.mult(n),color,unit)
    }
    if(reaction==='SHIELD_BLOCK'){
      spark(c,.3,-.4,.15+.07*Math.sin(time*10),'#fff')
      oval(c,0,0,.24,.24,'#c5303fdd','#fff1d8',.052)
      poly(c,[-.17,.17,.17,-.17],null,'#fff1d8',.052)
    }
  } else if(img){
    body(c,img,bodies[i.type],i.type==='bomb'?1.1:1)
  }
  else if(i.type==='bomb') {
    poly(c,[0,-.29,.04,-.48,.21,-.5],null,'#ffca64',.06)
    spark(c,.24,-.5,.16+.038*Math.cos(time*14),'#ff9234')
    rect(c,-.123,-.43,.246,.2,.04,'#f3b747',ink,.03)
    oval(c,0,0,RADIUS,RADIUS,grad(c,-.33,.68,['#6d6684','#302b46','#19142e']),ink,.048)
    oval(c,-.14,-.144,.082,.038,'#ffffff92',null,0,-.51)
    for(const s of [-1,1])poly(c,[-.106,s*.106+.063,.106,-s*.106+.063],null,'#ff684f',.078)
  } else if(i.type==='energy_orb'){
    glow(c,0,0,.73,'#ffe23497')
    oval(c,0,0,.331,.331,grad(c,-.33,.66,gold),'#fff490',.04)
    poly(c,[.057,-.28,-.182,.028,-.025,.028,-.069,.26,.192,-.068,.039,-.068],'#fff','#c77613',.02)
  } else {
    const a=i.type==='portal_a',color=a?'#4bf0ff':'#ff8bdf'
    glow(c,0,0,.71,color+'a0')
    oval(c,0,0,RADIUS,RADIUS,'#211243',color,.059)
    c.save(); c.rotate(time*(a?2:-2))
    for(let k=0;k<3;k++){
      c.rotate(Math.PI*2/3); c.beginPath(); c.arc(0,0,.315,0,1.53)
      c.strokeStyle=color; c.lineWidth=.045; c.stroke()
      spark(c,.42,0,.092,'white')
    }
    c.restore()
    badge(c,0,0,txt[i.type],color,unit)
  }
  if(i.type==='energy_orb')pill(c,txt.boost,'#F2C14E',unit,'#FFF1C2')
  c.restore()
}
