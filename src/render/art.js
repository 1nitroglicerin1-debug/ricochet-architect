import { oval,rect,poly,grad,glow,seedRandom,spark } from './draw.js?v=18'
import { nineSlice } from './assets.js?v=18'
import { exposedFaces,polygon,direction,activeBarrier,devices } from '../core/sim.mjs?v=18'
import { WIDTH,HEIGHT,cannonX,cannonY,RADIUS,RAD,medalOffset } from '../core/constants.mjs?v=18'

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

// The grain covers the entire board, independent of tile order, DPR and damage.
let grain
function stoneGrain(c) {
  if(!grain){
    grain=document.createElement('canvas')
    grain.width=WIDTH*68; grain.height=HEIGHT*68
    const g=grain.getContext('2d'), pixels=g.createImageData(grain.width,grain.height)
    const rnd=seedRandom(417)
    for(let i=0;i<pixels.data.length;i+=4){
      const value=255*rnd()
      pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=value
      pixels.data[i+3]=255
    }
    g.putImageData(pixels,0,0)
  }
  c.save()
  c.globalCompositeOperation='soft-light'
  c.globalAlpha=.065
  c.drawImage(grain,0,0,WIDTH,HEIGHT)
  c.restore()
}

function masonry(c,stone,temple) {
  const rnd=seedRandom(temple?501:63)
  c.fillStyle=stone.bevel[3]
  c.fillRect(0,0,WIDTH,HEIGHT)
  // Courses cross cell boundaries. Each dressed stone has a cut lip and a worn corner.
  for(let y=-.54;y<HEIGHT;){
    const h=temple?.87:.72+rnd()*.55
    for(let x=-rnd()*1.8;x<WIDTH;){
      const w=temple?1.86:1.26+rnd()*1.23
      const k=temple?.043:.04+rnd()*.094, cut=temple?0:rnd()*.14
      c.save()
      c.translate(x,y)
      const slab=[.009,k,k,.009,w-k,.009,w-.009,.058,w-.009,h-k,
        w-k,h-.009,.068+cut,h-.009,.009,h-.064]
      poly(c,slab,grad(c,0,h,stone.face))
      c.clip()
      c.fillStyle=rnd()>.5?'#ffe9b518':'#54281b17'
      c.fillRect(0,0,w,h)
      poly(c,[0,0,w,0,w-.1,.042,k,.047,.048,k,.027,h,0,h],stone.bevel[0]+'87')
      poly(c,[.01,h,w-.065,h-.053,w,.05,w,h],stone.bevel[3]+'73')
      const a=w*rnd(), b=h*(.24+.52*rnd())
      poly(c,[a-.95,b+.14,a+.4,b-.1,a+.61,b-.07,a-.19,b+.08],'#fff4bb14')
      if(!temple){
        const flaw=seedRandom(Math.round(530*x+1503*y))
        const px=.22+flaw()*(w-.47),py=.16+flaw()*(h-.32)
        poly(c,[px-.1,py+.036,px,py,px+.16,py+.009,px+.036,py+.049],'#68472c4d')
        poly(c,[px-.1,py+.036,px+.036,py+.049,px+.16,py+.009],null,'#f9dba145',.017)
        poly(c,[.018,h-.08-cut,.17+cut,h,.014,h],stone.bevel[2]+'99')
        const s=.26+rnd()*(w-.55)
        poly(c,[s,0,s+.22,0,s+.15,.065,s+.08,.08],stone.bevel[3]+'80')
        poly(c,[s+.08,.08,s+.15,.065,s+.22,.014],null,'#f8d69c91',.018)
      }
      c.restore()
      x+=w
    }
    y+=h
  }
}

// Staggered world-space facets and branching, tapered inclusions in the stone.
function crystal(c,stone,ice,amethyst) {
  const rnd=seedRandom(ice?984:802)
  c.fillStyle=grad(c,0,HEIGHT,stone.face)
  c.fillRect(0,0,WIDTH,HEIGHT)
  const light=amethyst?'#ffc9ff':ice?'#e7ffff':'#ab8b83', dark=amethyst?'#441476':ice?'#1e70bb':'#1c151f'
  let prev
  for(let y=-1;y<HEIGHT+1.5;y+=1.17){
    const row=[]
    for(let x=-2;x<WIDTH+3;x+=1.28)row.push([x+rnd()*.83,y+rnd()*.74])
    if(prev)for(let i=1;i<row.length;i++){
      const a=prev[i-1],b=prev[i],d=row[i-1],e=row[i]
      poly(c,[...a,...b,...d],rnd()>.5?light+'38':dark+'46')
      poly(c,[...b,...e,...d],rnd()>.5?light+'13':dark+'21')
      if(ice){
        poly(c,[...b,...d,d[0]+.31,d[1]-.12],light+'48')
        poly(c,[...b,...d],null,'#f6ffff73',.018)
      }
    }
    prev=row
  }
  if(ice){
    for(let x=-1;x<WIDTH+HEIGHT;x+=1.2+rnd()*2.2){
      const w=.12+rnd()*.52
      poly(c,[x,0,x+w,0,x+w-7,HEIGHT,x-7,HEIGHT],'#f4ffff38')
      poly(c,[x-.09,0,x-.045,0,x-7.045,HEIGHT,x-7.09,HEIGHT],'#f4ffff69')
    }
  }
  for(let y=-.6;y<HEIGHT;y+=1.59)for(let x=-.8;x<WIDTH;x+=1.91){
    c.save()
    c.translate(x+rnd()*1.26,y+rnd()*.87)
    c.scale(rnd()>.5?1:-1,1)
    const k=.3+rnd()*.37, dx=.13+k*.28
    // Keep tips fine even when a vein ends in the middle of a facet.
    const vein=[0,0,dx,k-.14,dx-.055,k,dx+.26,k+.29,dx+.18,k+.52,dx+.52,1.48]
    const fork=[dx-.055,k,-.08,k+.12,-.17,k+.31,-.42,k+.45]
    const line=grad(c,0,1.48,ice?
      ['#f4ffff00','#f4ffffcf','#ffffff','#f4ffffac','#f4ffff00']:
      ['#ff8a2b00','#ff8a2b','#ffb43c','#ff8a2b','#ff8a2b00'])
    if(!ice){
      poly(c,vein,null,grad(c,0,1.48,['#25151e00','#25151e','#25151e00']),.078)
      c.shadowColor='#ff641a'
      c.shadowBlur=c.getTransform().d*.115
    }
    poly(c,vein,null,line,ice?.018:.033)
    poly(c,fork,null,grad(c,k,.45,ice?['#ffffffde','#ffffff00']:['#ffc14a','#ff8a2b00']),ice?.014:.022)
    if(!ice){
      c.shadowBlur=0
      poly(c,[dx,k-.14,dx-.055,k,dx+.26,k+.29],null,'#ffe197',.012)
    }
    c.restore()
  }
}

const obsidian=['#ebdbff','#977eb7','#42335b','#241c38']
function rivet(c,x,y,r,metal) {
  oval(c,x,y,r,r,metal[2])
  oval(c,x,y-r*.1,r*.74,r*.74,grad(c,y-r,r*1.6,metal))
  oval(c,x-r*.21,y-r*.37,r*.27,r*.21,'#fffdf4')
}

function blackGlass(c,tiles) {
  const glass=tiles.filter(t=>t.type==='obsidian')
  if(!glass.length)return
  const shape=new Path2D()
  for(const t of glass)shape.rect(t.x,t.y,1,1)
  c.save()
  c.clip(shape)
  c.fillStyle=grad(c,0,HEIGHT,['#55476d','#302941','#201a31'])
  c.fillRect(0,0,WIDTH,HEIGHT)
  for(let x=0;x<WIDTH+HEIGHT;x+=1.37){
    poly(c,[x,0,x+.46,0,x-7.1,HEIGHT,x-7.37,HEIGHT],'#d2afff20')
    poly(c,[x+.55,0,x-7,HEIGHT],null,'#ede7ff33',.038)
  }
  const u=c.getTransform().a,edges=exposedFaces(glass)
  for(const f of edges){
    poly(c,[f.x,f.y,2*f.cx-f.x,2*f.cy-f.y],null,obsidian[3],.09)
  }
  // One connected inlay, with fasteners at the outside corners only.
  const remaining=new Set(glass)
  while(remaining.size){
    const group=[remaining.values().next().value]
    remaining.delete(group[0])
    for(const a of group)for(const b of remaining){
      if(Math.abs(a.x-b.x)+Math.abs(a.y-b.y)===1){
        group.push(b)
        remaining.delete(b)
      }
    }
    const xs=group.map(t=>t.x),ys=group.map(t=>t.y)
    const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)+1-x,h=Math.max(...ys)+1-y
    c.save()
    c.translate(x+w/2,y+h/2-.07)
    for(const sx of [-1,1])for(const sy of [-1,1]){
      rivet(c,sx*(w/2-.16),sy*(h/2-.235),.065,gold)
    }
    if(h>w)c.rotate(Math.PI/2)
    const span=Math.max(w,h)/2-.16
    const vein=[-span,0,-.16,0,0,-.265,.16,0,0,.265,-.16,0]
    poly(c,vein,null,'#281939',.084)
    c.shadowColor='#bd53ff';c.shadowBlur=.12*u
    poly(c,vein,null,'#d491ff',.033)
    poly(c,[.16,0,span,0],null,'#d491ff',.033)
    poly(c,[0,-.14,.07,0,0,.14,-.07,0],'#f4dcff')
    c.restore()
  }
  c.restore()
}

function fracture(c,t,colors) {
  c.save()
  c.translate(t.x,t.y)
  c.beginPath();c.rect(0,0,1,1);c.clip()
  c.fillStyle=grad(c,0,.88,colors.slice(0,2))
  c.fillRect(0,0,1,1)
  c.strokeStyle=colors[2];c.lineWidth=.065;c.strokeRect(0,0,1,1)
  const rnd=seedRandom(t.x*1071+t.y*257),x=.37+.23*rnd(),y=.36+.14*rnd()
  const cracks=[[.27,0,.45,.21,x,y,.64,.59,.56,.77,.71,1],
    [0,.63,.18,.44,x,y,.73,.32,1,.12],[.73,.32,.82,.44,.95,.46],
    [.64,.59,.81,.56,1,.74],[.45,.21,.56,.16,.6,0]]
  poly(c,[0,.63,.18,.44,x,y,.64,.59,.56,.77,0,.9],colors[2]+'46')
  poly(c,[x,y,.73,.32,1,.12,1,.62],'#fffae861')
  for(const [i,pts] of cracks.entries()){
    const width=i<2?.057:.026
    c.save();c.translate(.019,.024)
    poly(c,pts,null,'#fffbeaba',width+.025)
    c.restore()
    poly(c,pts,null,colors[3],width)
  }
  poly(c,[x-.13,y,x+.024,y-.11,x+.1,y+.08,x-.04,y+.1],colors[3])
  c.restore()
}

function moss(c,x,rnd) {
  c.save()
  c.translate(x,.035)
  const w=.16+rnd()*.13
  oval(c,0,.057,w,.063,'#51381b80')
  for(let i=0;i<8;i++){
    const dx=(i/7-.5)*w*1.9,dy=rnd()*.095,r=.035+rnd()*.052
    oval(c,dx,dy+.021,r*.91,r,'#415328')
    oval(c,dx,dy,r*.83,r*.82,i%2?'#79943c':'#627f32')
    oval(c,dx-.01,dy-.03,r*.52,r*.28,'#ccdc68')
  }
  c.restore()
}

function gilding(c,len) {
  const x=len/2,y=.165
  poly(c,[.15,y,len-.15,y],null,'#582a19',.054)
  poly(c,[.15,y+.014,len-.15,y+.014],null,'#faca63',.022)
  poly(c,[x-.115,y,x,y-.078,x+.115,y,x,y+.078],gold[2],'#62311c',.06)
  poly(c,[x-.115,y,x,y-.078,x+.115,y,x,y+.078],gold[2],gold[0],.021)
  poly(c,[x-.052,y,x,y-.041,x+.052,y,x,y+.041],gold[1])
}

function inFace(c,f) {
  // The positive local y-axis is the inward normal.
  c.translate(f.x,f.y)
  c.transform(-f.ny,f.nx,-f.nx,-f.ny,0,0)
}

function bumper(c,f,metal,mirror) {
  c.save()
  inFace(c,f)
  const len=f.length
  // Local triangle is bounded by y=x and y=len-x, even against a shared leg.
  c.beginPath();c.moveTo(0,0);c.lineTo(len,0);c.lineTo(len/2,len/2);c.closePath()
  c.clip()
  poly(c,[0,0,len,0,len-.169,.169,.169,.169],metal[2])
  poly(c,[.018,.015,len-.018,.015,len-.134,.134,.134,.134],
    grad(c,.015,.119,[metal[0],metal[1],metal[0],metal[1],metal[2]]))
  poly(c,[.032,.023,len-.032,.023],null,'#fffceede',.019)
  for(const x of [.178,len-.178]){
    poly(c,[x-.066,.023,x-.066,.135],null,metal[2],.013)
    poly(c,[x+.066,.023,x+.066,.135],null,metal[2],.013)
    rivet(c,x,.076,.047,metal)
  }
  if(f.ice){
    const w=len-.51
    if(mirror)c.drawImage(mirror,.255,.004,w,w*mirror.height/mirror.width)
    else rect(c,.255,.025,w,.12,.04,grad(c,.025,.12,['#edffff','#43f4ff','#3689ff']))
  }
  c.restore()
}

function edgeRuns(faces,stone) {
  const runs=new Map()
  for(const f of faces){
    if(f.side==='D')continue
    const colors=f.tile.type==='obsidian'?obsidian:f.tile.type==='fragile_block'?stone.fragile:stone.bevel
    runs.set([f.side,f.x,f.y].join(),{...f,colors})
  }
  for(const f of runs.values()){
    const key=()=>[f.side,f.x-f.ny*f.length,f.y+f.nx*f.length].join()
    let next=runs.get(key())
    while(next?.colors===f.colors){
      runs.delete(key())
      f.length+=next.length
      next=runs.get(key())
    }
  }
  // The bevel inset is the width of the adjoining edge, negative at an inside turn.
  const edges=[...runs.values()]
  const width={L:.078,R:.078,T:.104,B:.225}
  for(const f of edges){
    f.width=width[f.side]
    f.start=f.end=0
  }
  for(const f of edges){
    const joins=edges.filter(g=>g.x===f.x-f.ny*f.length && g.y===f.y+f.nx*f.length)
    // At a point contact, keep the two silhouettes separate.
    const turn=g=>f.nx*g.ny-f.ny*g.nx
    const next=joins.length===1?joins[0]:joins.find(g=>turn(g)>0)
    if(next?.colors!==f.colors)continue
    f.end=turn(next)*next.width
    next.start=turn(next)*f.width
  }
  return edges
}

function relief(c,faces,id,stone) {
  const runs=edgeRuns(faces,stone)
  for(const f of runs){
    const [hi,mid,lo,shade]=f.colors, len=f.length
    c.save()
    inFace(c,f)
    if(f.side==='B'){
      c.fillStyle=grad(c,.18,.18,[shade+'63',shade+'00'])
      c.fillRect(0,.18,len,.18)
    }else{
      const bright=f.side!=='R', w=f.width
      c.fillStyle=grad(c,0,.39,[bright?hi+'58':shade+'70',bright?hi+'00':shade+'00'])
      c.fillRect(0,0,len,.39)
      const left=f.start,right=len-f.end
      if(f.side!=='T'){
        const from=Math.min(0,left),to=Math.max(len,right)
        c.fillStyle=mid
        c.fillRect(from,0,to-from,w)
      }
      poly(c,[0,0,len,0,right,w,left,w],grad(c,0,w,bright?[mid,hi,mid]:[shade,lo,lo]))
      poly(c,[left,w-.011,right,w-.011],null,bright?hi+'ba':shade+'99',.022)
    }
    c.restore()
  }
  for(const f of runs){
    const [hi,mid,lo,shade]=f.colors, len=f.length
    c.save()
    inFace(c,f)
    if(f.side==='B'){
      c.fillStyle=grad(c,0,.18,[shade,lo,lo,shade])
      c.fillRect(0,0,len,.18)
      c.fillStyle=grad(c,.034,.14,[mid+'59',mid+'00'])
      c.fillRect(.04,.034,len-.08,.14)
      const left=Math.min(0,f.start),right=len-Math.min(0,f.end)
      c.fillStyle=mid
      c.fillRect(left,.18,right-left,.043)
      c.fillStyle=hi
      c.fillRect(left,.207,right-left,.018)
    }
    if(f.side==='T' && f.colors===stone.bevel){
      const rnd=seedRandom(1753*f.x+6781*f.y+564)
      if(id==='forest' && rnd()<.63)moss(c,.31+(len-.62)*rnd(),rnd)
      if(id==='desert')gilding(c,len)
    }
    c.fillStyle=shade+'cc'
    c.fillRect(0,0,len,.032)
    c.restore()
  }
}

// Patterns are drawn in world space inside the union of the wall polygons.
function reef(c,stone) {
  masonry(c,stone,false)
  const rnd=seedRandom(583)
  for(let n=0;n<115;n++){
    const x=rnd()*WIDTH,y=rnd()*HEIGHT
    for(let k=0;k<4;k++){
      const r=.017+rnd()*.048,u=x+rnd()*.22,v=y+rnd()*.16
      oval(c,u,v+.02,r,r*.75,'#b3ffde64')
      oval(c,u,v,r,r*.76,'#133d4c98')
    }
    if(n%4)continue
    c.save();c.translate(x,y);c.rotate(rnd()*2-1)
    for(const [color,w] of [['#66313d',.079],['#ff9375',.045]]){
      poly(c,[0,0,.03,-.13,-.02,-.26,.02,-.36],null,color,w)
      poly(c,[.03,-.13,.14,-.2,.15,-.29],null,color,w)
      poly(c,[.02,-.09,-.09,-.15,-.11,-.22],null,color,w)
    }
    c.restore()
  }
}

function slate(c,stone) {
  const rnd=seedRandom(230)
  c.fillStyle=stone.bevel[3];c.fillRect(0,0,WIDTH,HEIGHT)
  for(let y=-.6;y<HEIGHT+.5;y+=.43){
    for(let x=-rnd()*2;x<WIDTH;){
      const w=1.2+1.6*rnd(),d=.09+rnd()*.18
      poly(c,[x,y+.06,x+w-d,y-.06,x+w,y+.32,x+w-.16,y+.5,x+.12,y+.57],
        grad(c,y,.58,stone.face),stone.bevel[3],.028)
      poly(c,[x+.04,y+.095,x+w-d,y-.027,x+w-.42,y+.03],'#f4b2ff48')
      if(rnd()<.48){
        const a=x+.32+rnd()*(w-.6)
        for(let i=0;i<5;i++){
          const u=a+rnd()*.28,v=y+.06+rnd()*.18,r=.014+.022*rnd()
          glow(c,u,v,r*3.4,'#a8ff63ba')
          oval(c,u,v,r,r,'#efffab')
        }
      }
      x+=w-.1
    }
  }
}

function brass(c,stone) {
  const rand=seedRandom(728)
  c.fillStyle=stone.bevel[3];c.fillRect(0,0,WIDTH,HEIGHT)
  for(let y=-.32;y<HEIGHT;){
    const h=1.1+rand()*.65
    for(let x=-rand()*1.5;x<WIDTH;){
      const w=1.48+1.36*rand(), cut=.09+.16*rand()
      c.save(); c.translate(x,y)
      const plate=[.02,cut,cut,.02,w-.1,.02,w-.02,.11,w-.02,h-cut,w-cut,h-.02,.08,h-.02,.02,h-.08]
      const steel=rand()<.64
      poly(c,plate,grad(c,0,h,steel?['#978d7f','#615e60','#4a454b']:stone.face),'#be8547',.048)
      c.clip()
      poly(c,[0,h,.045,.055,w,.055],null,'#ffe4a3aa',.035)
      poly(c,[.06,h-.06,w-.06,h-.06,w-.06,.04],null,'#35202599',.042)
      for(let j=0;j<4;j++)glow(c,rand()*w,rand()*h,.32+rand()*.5,j%2?'#e7aa6238':'#47887e52')
      for(const a of [.18,w-.18])for(const b of [.18,h-.18])rivet(c,a,b,.065,gold)
      c.restore()
      x+=w
    }
    y+=h
  }
}

// The floor is baked into the static surface, using a fixed world-space seed.
function paving(c,id) {
  const rnd=seedRandom(152), metal=id==='clockwork', marble=id==='crystal'
  c.save()
  c.beginPath();c.rect(0,0,WIDTH,HEIGHT);c.clip()
  c.globalAlpha=.68
  for(let row=0;row<HEIGHT;row++){
    const step=metal?2:1, offset=metal && row%2?-1:0
    for(let x=offset;x<WIDTH;x+=step){
      const r=metal?.064:marble?.11:.14+rnd()*.1
      rect(c,x+.022,row+.018,step-.044,.962,r,rnd()<.48?'#ffffff0d':'#2e16330a','#3e253719',.034)
      rect(c,x+.057,row+.052,step-.114,.9,r,null,'#fff6c521',.028)
      if(marble && rnd()>.46){
        const y=row+.42+.29*rnd()
        poly(c,[x+.06,y+.22,x+.42,y,x+.53,y-.015,x+.91,y-.29],null,'#fff8ff26',.024)
      }else if(metal){
        for(const a of [.14,step-.14])oval(c,x+a,row+.14,.035,.035,'#472e2c29')
      }else if(!marble && rnd()>.36){
        const y=row+.2+.5*rnd()
        poly(c,[x+.16,y,x+.37,y-.046,x+.65,y-.027,x+.26,y+.028],'#fff4cd13')
      }
    }
  }
  c.restore()
}

function tileImage(assets,id,t){
  if(t.type==='fragile_block')return assets.get('objects/fragile_block')
  if(t.type==='obsidian')return assets.get('tiles/obsidian_wall')
  if(id==='lava' && t.type==='wall' && (t.x+t.y)%2)return assets.get('tiles/lava_wall_alt')
  return assets.get('tiles/'+id+'_'+t.type)
}

function walls(c,{tiles,chapterId:id},faces,p,assets) {
  if(!tiles.length)return
  const mirror=assets.get('objects/ice_mirror')
  const u=c.getTransform().a,shape=new Path2D(),{stone}=p
  for(const t of tiles){
    const [[x,y],...points]=polygon(t)
    shape.moveTo(x,y)
    for(const [a,b] of points)shape.lineTo(a,b)
    shape.closePath()
  }

  c.save()
  c.shadowColor=stone.bevel[3]+'85'
  c.shadowBlur=.145*u
  c.shadowOffsetX=.076*u
  c.shadowOffsetY=.134*u
  c.fillStyle=stone.bevel[3]
  c.fill(shape)
  c.restore()

  c.save()
  c.clip(shape)
  const textures=tiles.map(t=>tileImage(assets,id,t))
  if(textures.every(Boolean)){
    tiles.forEach((t,i)=>{
      c.save()
      c.translate(t.x+.5,t.y+.5)
      // The source wedge has its bottom right corner cut away.
      if(t.type==='wedge')c.rotate(['BR','BL','TL','TR'].indexOf(t.orientation)*Math.PI/2)
      c.drawImage(textures[i],-.5,-.5,1,1)
      c.restore()
    })
  }else{
    // Chapters 5–8 have bespoke materials and no wall texture files.
    if(['forest','desert'].includes(id))masonry(c,stone,id==='desert')
    else if(id==='sunken')reef(c,stone)
    else if(id==='mushroom')slate(c,stone)
    else if(id==='clockwork')brass(c,stone)
    else crystal(c,stone,id==='glacier' || id==='crystal',id==='crystal')
    blackGlass(c,tiles)
    for(const t of tiles)if(t.type==='fragile_block')fracture(c,t,stone.fragile)
    stoneGrain(c)
  }
  c.lineCap='butt'
  relief(c,faces,id,stone)
  for(const f of faces)if(f.side==='D')bumper(c,f,p.metal,mirror)
  c.restore()
}

export function surface(c,state,p,assets) {
  const id=state.chapterId
  c.lineJoin='round'; c.lineCap='round'
  const border=assets.get('frames/frame_'+id)
  if(border){
    rect(c,-.26,-.26,WIDTH+.52,HEIGHT+.52,.24,p.wall[3],p.rim,.05)
    nineSlice(c,border,id)
    rect(c,-.255,-.255,WIDTH+.51,HEIGHT+.51,.24,null,p.metal[0]+'69',.024)
  } else frame(c,p)
  c.fillStyle=grad(c,0,HEIGHT,p.floor)
  c.fillRect(0,0,WIDTH,HEIGHT)
  if(['sunken','mushroom','crystal','clockwork'].includes(id))paving(c,id)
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
  walls(c,state,faces,p,assets)
  for (const f of faces.filter(f=>f.ice && f.side!=='D')){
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

export function prism(c,item,preview,evict,time) {
  c.save(); c.translate(item.x,item.y); c.rotate(Math.atan2(item.nx,-item.ny))
  if(preview){
    c.globalAlpha=.65+.12*Math.sin(5*time)
    c.setLineDash([.08,.06])
  }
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

// The pivot and bore are fractions of the uncanted barrel's cropped height.
const axle={forest:.65,lava:.55,glacier:.53,desert:.70,sunken:.772,mushroom:.77,crystal:.78,clockwork:.773}
const barrelHeight={forest:1.5,lava:1.36,glacier:1.34,desert:1.47,sunken:1.53,mushroom:1.54,crystal:1.52,clockwork:1.53}
const bore={sunken:.061,mushroom:.067,crystal:.082,clockwork:.068}
export const muzzle=id=>barrelHeight[id]*(axle[id]-(bore[id] ?? .08))

const barrelMasks=new WeakMap()
function barrelMask(img){
  if(barrelMasks.has(img))return barrelMasks.get(img)
  const mask=document.createElement('canvas')
  mask.width=img.width+24;mask.height=img.height+24
  const g=mask.getContext('2d')
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6
    g.drawImage(img,12+4*Math.cos(a),12+4*Math.sin(a))
  }
  g.globalCompositeOperation='source-in';g.fillStyle='#160f20'
  g.fillRect(0,0,mask.width,mask.height)
  barrelMasks.set(img,mask)
  return mask
}

function protractor(c,p,aiming){
  c.save()
  c.globalAlpha=aiming?.98:.74
  c.beginPath();c.arc(0,0,.79,Math.PI,2*Math.PI)
  c.lineWidth=.043;c.strokeStyle='#25182993';c.stroke()
  c.lineWidth=.018;c.strokeStyle=p.metal[0];c.stroke()
  for(let deg=0;deg<=180;deg+=15){
    const x=Math.cos(deg*RAD),y=-Math.sin(deg*RAD),r=deg%45?.848:.897
    const line=[x*.758,y*.758,x*r,y*r]
    poly(c,line,null,'#261e2b',.046)
    poly(c,line,null,deg%45?p.metal[0]:'#fff9c7',.023)
  }
  c.restore()
}

function charge(c,beam,time,aiming,superBall,age){
  const flying=age!==undefined, pulse=.94+.06*Math.sin(time*4)
  const color=superBall?'#30ffc1':beam
  const r=pulse*(flying?.045:aiming?.123:.096)
  glow(c,0,0,r*3.7,color+'e0')
  oval(c,0,0,r,r*.79,color,superBall?'#ffda56':'#fff8c6',.018)
  oval(c,-r*.12,-r*.11,r*.62,r*.48,'#fffcef')
  if(superBall && !flying){
    for(let i=0;i<3;i++){
      const a=i*2*Math.PI/3+time*3
      spark(c,.22*Math.cos(a),.145*Math.sin(a),.063,'#ffe471')
    }
  }
  if(age<.105){
    const f=age/.105
    c.globalAlpha=1-f
    glow(c,0,-.12,.66,'#ffb62bec')
    spark(c,0,-.16,.46,'#fff8ab')
    for(let i=0;i<6;i++){
      const a=(i-2.5)*.24, d=.13+f*(.58+i%3*.18)
      spark(c,d*Math.sin(a),-d*Math.cos(a),.072,i%2?color:'#fff8ca')
    }
  }
}

const sockets=new WeakMap()
function socketPaint(c,p){
  const cached=sockets.get(c)
  if(cached?.palette===p)return cached
  const shade=c.createRadialGradient(0,0,0,0,0,.57)
  shade.addColorStop(0,'#100d1859');shade.addColorStop(.7,'#100b184d');shade.addColorStop(1,'#100b181c')
  const paint={palette:p,shade,rim:grad(c,-.66,1.42,p.metal),
    inset:grad(c,-.6,1.3,[p.wall[2],p.wall[3]]),pin:grad(c,0,.11,p.metal)}
  sockets.set(c,paint)
  return paint
}

export function cannon(c,id,p,assets,angle,kick,superBall,time,aiming,age,ghost) {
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
  const paint=socketPaint(c,p)
  oval(c,0,.055,.87,.71,paint.rim,p.metal[2],.035)
  oval(c,0,.05,.805,.646,paint.inset,p.metal[0],.022)
  for(const x of [-.72,.72]){
    oval(c,x,.06,.055,.055,paint.pin,p.metal[2],.017)
  }
  oval(c,0,0,.59,.59,ink,superBall?'#53ffd4':p.frame[0],.028)
  if(!base){
    rect(c,-.69,.13,1.38,.35,.13,grad(c,.13,.35,[mid,lo]),ink,.06)
    oval(c,0,.06,.612,.386,lo,ink,.064)
    oval(c,0,-.025,.61,.35,mid,hi,.045)
    oval(c,0,-.044,.48,.26,'#49272e',ink,.037)
    for(const x of [-.54,.54])oval(c,x,.32,.053,.053,hi)
  } else {
    c.drawImage(base,-.57,-.57,1.14,1.14)
    oval(c,0,0,.57,.57,paint.shade)
    oval(c,0,0,.33,.33,'#171423',p.metal[2],.046)
    oval(c,0,0,.29,.29,'#090918',p.metal[0]+'72',.02)
  }
  protractor(c,p,aiming)
  c.save(); c.rotate(Math.PI/2-angle); c.translate(0,kick)
  if(barrel){
    const pivot=axle[id], height=barrelHeight[id]
    const width=height*barrel.width/barrel.height
    const pad=12*height/barrel.height, u=Math.hypot(c.getTransform().a,c.getTransform().b)
    c.save()
    c.shadowBlur=.075*u; c.shadowColor='#130e1bd9'
    c.shadowOffsetX=.061*u; c.shadowOffsetY=.092*u
    c.drawImage(barrelMask(barrel),-width/2-pad,-height*pivot-pad,width+pad*2,height+pad*2)
    c.restore()
    c.drawImage(barrel,-width/2,-height*pivot,width,height)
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
  c.save();c.translate(0,-(barrel?muzzle(id):.915))
  charge(c,p.beam,time,aiming,superBall,age)
  c.restore(); c.translate(0,-kick)
  const cursor=Math.min(.83,muzzle(id)-.15)
  c.translate(0,-cursor)
  poly(c,[-.097,.12,0,0,.097,.12,0,.094],superBall?'#59ffb8':'#ffe66a',ink,.026)
  c.restore()
  // At rest the barrel points along the remembered ray, over the protractor.
  if(ghost!=null){
    c.rotate(-ghost)
    const mark=[.76,0,.96,0]
    poly(c,mark,null,'#192139',.068)
    poly(c,mark,null,'#c4faff',.036)
  }
  c.restore()
}

export function aimFeedback(c,model,txt,time,unit){
  const {aim,hint,angle,cancelling}=model
  const snapped=hint && angle===hint.events[0].angleRad
  c.save()
  c.translate(cannonX,cannonY)
  if(hint && !cancelling){
    c.save()
    if(!aim){
      const pulse=.5+.5*Math.sin(time*4), r=.78+.055*pulse
      c.globalAlpha=.58+.4*pulse
      oval(c,0,0,r,r,null,'#ffac264e',.15)
      oval(c,0,0,r,r,null,'#ffe683',.047)
    }
    c.rotate(-hint.events[0].angleRad)
    glow(c,.8,0,snapped?.29:.15,'#ffb600ed')
    poly(c,[.67,0,.84,-.105,.84,.105],snapped?'#ffdf46':'#ffc144',ink,.034)
    if(snapped)spark(c,.81,0,.105,'#fffada')
    c.restore()
  }
  if(aim || cancelling){
    // Size the readout in CSS pixels so it stays legible in landscape.
    const size=Math.max(12,Math.min(18,unit*.34))
    c.translate(cancelling?0:-1.93,cancelling?-1.22:.04)
    c.scale(size/unit,size/unit)
    c.font='bold 1px "Segoe UI", Arial, sans-serif'
    c.textAlign='center';c.textBaseline='middle'
    const text=cancelling?txt.cancel:txt.angle(angle/RAD)
    const w=c.measureText(text).width+(cancelling?2.75:1.4)
    const color=cancelling?'#ffb753':snapped?'#ffd543':'#ffecb7'
    rect(c,-w/2,-.86,w,1.72,.86,cancelling?'#711f18f5':'#172234db',color,.1)
    if(cancelling){
      c.save();c.translate(1-w/2,0)
      oval(c,0,0,.64,.64,'#df4322','#ffcf70',.09)
      for(const s of [-1,1])poly(c,[-.25,s*.25,.25,-s*.25],null,'#fff9df',.15)
      c.restore()
    }
    c.fillStyle=snapped && !cancelling?color:'#fff9e7'
    c.fillText(text,cancelling?.68:0,-.025)
  }
  c.restore()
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
  }[id] ?? gold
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
  sunken:[[112,99,87,87],[99,119,94,94],[111,115,86,86]],
  mushroom:[[105,122,92,92],[111,136,93,93],[76,121,91,91]],
  crystal:[[104,134,89,89],[111,130,92,92],[102,131,88,88]],
  clockwork:[[103,140,94,94],[110,119,92,92],[112,123,92,92]],
  bomb:[105,154,102,101],energy_orb:[128,113,100,100],
  portal_a:[128,128,119,119],portal_b:[128,128,119,119]
}
function body(c,img,[x,y,rx,ry],scale=1){
  const sx=RADIUS*scale/rx,sy=RADIUS*scale/ry
  c.drawImage(img,-x*sx,-y*sy,img.width*sx,img.height*sy)
}

const auras=new WeakMap()
const bleed=22
// Bake the dilated alpha, bright lip and soft falloff once per decoded sprite.
// The original is painted over this layer, preserving eyes and internal highlights.
export function getSpriteAura(img,color,glowPx=4) {
  if(!auras.has(img))auras.set(img,new Map())
  const cache=auras.get(img),key=color+':'+glowPx
  if(cache.has(key))return cache.get(key)
  const mask=document.createElement('canvas'),out=document.createElement('canvas')
  out.width=mask.width=img.width+2*bleed
  out.height=mask.height=img.height+2*bleed
  const g=mask.getContext('2d'),c=out.getContext('2d')
  for(let j=0;j<16;j++){
    const a=j*Math.PI/8
    g.drawImage(img,bleed+glowPx*Math.cos(a),bleed+glowPx*Math.sin(a))
  }
  g.globalCompositeOperation='source-in'
  const accent=color==='#d88cff'?'#ffd25a':color==='#48ffb3'?'#ffe570':color==='#ff6045'?'#ffbf43':color
  g.fillStyle=grad(g,bleed,img.height,[accent,color,color,accent])
  g.fillRect(0,0,mask.width,mask.height)
  c.shadowBlur=glowPx*3.5;c.shadowColor=color
  c.drawImage(mask,0,0);c.drawImage(mask,0,0)
  c.shadowBlur=0
  c.globalCompositeOperation='destination-out'
  c.drawImage(img,bleed,bleed)
  cache.set(key,out)
  return out
}

function medallion(c,n,item) {
  c.save()
  c.translate(...medalOffset(item))
  const shield=[-.26,-.12,-.14,-.15,0,-.183,.14,-.15,.26,-.12,.24,.068,.15,.142,0,.192,-.15,.142,-.24,.068]
  poly(c,shield,grad(c,-.18,.37,['#fff6b0','#dd943b','#9c501f','#ffce60']),'#321c22',.044)
  c.save();c.scale(.87,.78)
  poly(c,shield,grad(c,-.18,.36,['#68442e','#2f2023','#16131c']),'#ffdf87',.012)
  c.restore()
  for(const x of [-.22,.22])oval(c,x,-.064,.017,.017,'#fff0b0')
  c.scale(.01,.01)
  c.font='900 23px "Segoe UI", Arial, sans-serif'
  c.textAlign='center';c.textBaseline='middle'
  c.fillStyle='#ffefbb';c.fillText('×'+n,0,0,36)
  c.restore()
}

function ward(c,i,blocked) {
  c.save()
  c.rotate(-direction(i.shieldDir))
  const color=blocked?'#ff7646':'#75efff'
  c.beginPath();c.arc(0,0,.485,-70*RAD,70*RAD)
  for(const [stroke,w] of [['#321c20',.115],['#d19551',.086],['#62391e',.053],[color,.032]]){
    c.strokeStyle=stroke;c.lineWidth=w;c.stroke()
  }
  jewel(c,.485,0,.088,color)
  c.restore()
}

function device(c,i,img,tick,motion) {
  const {type}=i
  let width=.84, height=img?width*img.height/img.width:.72
  if(type==='oneway_gate' || type==='phase_barrier'){
    c.rotate(Math.PI/2-direction(i.orientation))
    height/=width; width=1
    if(type==='phase_barrier' && !activeBarrier(i,tick))c.globalAlpha=.31
  }
  if(type==='rotary_relay')c.rotate(-((i.angle ?? 0)-45*motion)*RAD+Math.PI/4)
  if(type==='clock_gear')c.rotate(-motion*Math.PI/2)
  if(type==='anemone_bumper')c.scale(1+.15*motion,1-.23*motion)
  if(img)c.drawImage(img,-width/2,-height/2,width,height)
  else rect(c,-width/2,-height/2,width,height,.12,'#653c28','#ffdf77',.04)
  if(type==='oneway_gate'){
    // Local north is always the pass direction.
    rect(c,-.38,-.2,.76,.062,.025,grad(c,-.2,.062,['#412320','#c08b49','#452729']),ink,.016)
    for(const x of [-.21,0,.21]){
      const arrow=[x-.076,.066,x,-.037,x+.076,.066]
      poly(c,arrow,null,'#14283a',.106)
      poly(c,arrow,null,'#fff688',.055)
    }
  }
  if(type==='phase_barrier' && !activeBarrier(i,tick)){
    c.globalAlpha=1
    c.setLineDash([.085,.073])
    rect(c,-.44,-.145,.88,.29,.045,null,'#392854',.052)
    rect(c,-.44,-.145,.88,.29,.045,null,'#f3d9ff',.021)
    c.setLineDash([])
    for(const x of [-.42,.42])for(const y of [-.15,.15])jewel(c,x,y,.062,'#cf88ed')
  }
}

export function entity(c,i,id,assets,time,reaction,unit,txt,tick,motion=0) {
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
    const hit=reaction==='MOB_HIT', blocked=reaction==='SHIELD_BLOCK'
    if(img){
      const shape=bodies[id][n-1]
      const color=hit?'#48ffb3':blocked?'#ff6045':n===2?'#57e6ff':n>=3?'#d88cff':null
      const aura=(tone,px,alpha)=>{
        const layer=getSpriteAura(img,tone,px)
        const [x,y,rx,ry]=shape
        c.globalAlpha=alpha
        body(c,layer,[x+bleed,y+bleed,rx,ry],1.1)
        c.globalAlpha=1
      }
      if(i.trait==='volatile')aura('#c2ff59',6,.72+.26*Math.sin(t*2))
      if(color && (n>1 || i.trait || i.shieldDir!=null))aura(color,hit?6:blocked?3:4,hit?.82+.18*Math.sin(t*3):.87+.12*Math.sin(t))
      body(c,img,shape,1.1)
      if(hit || blocked)spark(c,.32,-.32,.081+.033*Math.sin(t*3),hit?'#fff39b':'#ffb847')
    } else {c.translate(0,.04);c.scale(.83,.9);slime(c,id,t)}
    c.restore()
    if(i.shieldDir!=null)ward(c,i,blocked)
    if(i.trait==='splitter'){
      jewel(c,.29,-.29,.138,'#9956ff')
      spark(c,.3,-.31,.058,'#fff')
    }
    if(n>1)medallion(c,n,i)
  } else if(devices.includes(i.type)){
    device(c,i,img,tick,motion)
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
