import { oval,poly,grad,glow,seedRandom,spark } from './draw.js?v=12'

function leaf(c,x,y,angle,s,color,light) {
  c.save(); c.translate(x,y); c.rotate(angle); c.scale(s,s)
  c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(-.45,-.75,.3,-1)
  c.quadraticCurveTo(.58,-.26,0,0)
  c.fillStyle=color; c.fill()
  poly(c,[0,0,.03,-.52,.3,-1],light)
  c.restore()
}

function forest(c,w,p,rnd) {
  const tuft=(x,y,r,a,b)=>{
    oval(c,x,y,r,.66*r,a)
    for (let i=0;i<9;i++) {
      const t=i*.72, z=r*(.25+.2*rnd())
      oval(c,x+Math.cos(t)*r*.77,y+Math.sin(t)*r*.49,z,.83*z,a)
    }
    for (let i=0;i<8;i++) {
      const z=r*(.13+.2*rnd())
      oval(c,x+(.8-rnd()*1.6)*r,y-r*(.2+.22*rnd()),z,.82*z,b)
    }
  }
  for(let k=0;k<3;k++){
    const color=p.hills[k]
    for(let i=0;i<w/118;i++){
      const x=rnd()*w, y=rnd()*380+110, r=18+k*8
      poly(c,[x-r,850,x-r*.4,y+125,x-105,y+30,x-116,y-10,x-8,y+96,x+33,y-50,x+71,y-56,x+19,y+91,x+r,850],color)
      tuft(x,y,120,color,k===0?'#b8da60':p.hills[k-1])
    }
    for(let x=0;x<w+140;x+=132) tuft(x,690+k*91+rnd()*93,140,color,k===0?'#a1cf51':p.hills[k-1])
  }
  for (let i=0;i<7;i++) {
    const x=rnd()*w
    poly(c,[x,0,x+40+rnd()*80,0,x-500,840,x-710,840],grad(c,0,840,['#ffffc133','#ffffac00']))
  }
  for(const side of [0,1]) {
    c.save()
    if(side) {c.translate(w,0); c.scale(-1,1)}
    const a=Math.min(1,w/1170)
    c.scale(a,1)
    poly(c,[-20,0,250,0,172,140,126,262,259,178,400,153,222,238,106,364,79,621,121,775,265,871,-40,925],p.dark)
    poly(c,[-10,0,211,0,110,211,60,384,31,353,77,122,-10,277], '#205347')
    poly(c,[85,404,120,176,213,0,250,0,170,145,126,262,240,191,143,289],'#37734a')
    poly(c,[0,550,48,403,30,684,89,834,-12,790],'#163f3e')
    for(let i=0;i<6;i++) {
      const x=148+50*i+rnd()*56, h=220+rnd()*340
      c.beginPath(); c.moveTo(x,0); c.bezierCurveTo(x-91,250,x+65,280,x,h)
      c.strokeStyle='#176148'; c.lineWidth=5; c.stroke()
      for(let j=0;j<4;j++)leaf(c,x+6*j,h-j*27,j%2?2:3.7,30,p.leaf[1],p.leaf[2])
    }
    for(let k=0;k<3;k++) for(let i=0;i<6;i++)
      tuft(i*135,143-i*21-k*82+rnd()*71,133,p.leaf[2-k],p.leaf[3-k])
    for(let i=0;i<7;i++) tuft(i*116,844+Math.min(i*43,155)+rnd()*39,121,p.leaf[0],p.leaf[1])
    for(let i=0;i<55;i++){
      const x=rnd()*820
      leaf(c,x,876+Math.min(x*.26,148)+rnd()*65,rnd()*2.2-1.3,48+rnd()*122,p.leaf[1],p.leaf[2])
    }
    for(let j=0;j<3;j++){
      c.save(); c.translate(100+85*j,879+j*43); c.rotate(j%2?.28:-.24)
      const sz=j===1?1:.6
      c.scale(sz,sz)
      oval(c,0,-13,15,41,'#ffe7ad')
      oval(c,0,-44,50,16,'#ffb26d')
      c.beginPath(); c.ellipse(0,-45,51,43,0,Math.PI,Math.PI*2); c.fillStyle='#ff5340'; c.fill()
      oval(c,-17,-71,10,7,'#fff2b6'); oval(c,18,-62,8,7,'#fff2b6')
      c.restore()
    }
    for(let i=0;i<55;i++){
      const x=rnd()*960
      leaf(c,x,930+Math.min(x*.16,156)+rnd()*45,rnd()*2.6-1.5,50+rnd()*112,p.dark,p.leaf[0])
    }
    c.restore()
  }
}

function mountains(c,w,p,rnd,id) {
  const sand=id==='desert', ice=id==='glacier'
  glow(c,w*.8,310,342,'#fffac899')
  oval(c,w*.8,310,114,114,'#fffacc')
  for(let j=0;j<3;j++) {
    for(let x=-280;x<w+350;x+=205) {
      const y=125+j*187+rnd()*202, r=sand?66:ice?0:34
      const color=p.hills[j], shade=p.hills[j+1]??p.dark
      poly(c,[x-336,977,x-r,y,x+r,y,x+353,977],color)
      poly(c,[x-r,y,x+r,y,x+353,977,x+29,y+226],shade)
      if(ice) poly(c,[x,y,x+353*131/(977-y),y+131,x+7,y+90,x-14,y+124,x-21,y+92,x-336*131/(977-y),y+131],'#eaffff')
      if(sand) {
        poly(c,[x-r,y,x+r,y,x+r+8,y+20,x-r-9,y+20],p.leaf[3])
        poly(c,[x-169,y+335,x-121,y+42,x-12,y+42,x+61,y+335],color)
      }
      if(id==='lava'){
        glow(c,x,y,137,'#ff7b32ac')
        poly(c,[x-r,y,x+r,y,x+71,y+125,x+14,y+48,x-12,y+161,x-24,y+34,x-85,y+128],p.leaf[3])
      }
    }
  }
  if(sand) {
    for(let i=0;i<5;i++){
      const y=666+i*63
      oval(c,i%2?w*.89:w*.13,y+262,w*.89,256,grad(c,y,151,[p.leaf[3],p.leaf[2],p.leaf[1]]))
    }
    for(const side of [0,1]){
      c.save()
      if(side){ c.translate(w,0);c.scale(-1,1) }
      c.translate(Math.min(135,w*.068),916)
      c.lineCap='round'
      for(const [x,y,a] of [[0,0,1],[176,26,.42]]){
        c.save();c.translate(x,y);c.scale(a,a)
        oval(c,39,0,128,12,'#9b3c3880')
        for(const [width,color] of [[44,'#174647'],[29,'#237362'],[11,'#51aa70']]){
          poly(c,[0,0,0,-253],null,color,width)
          for(const d of [-1,1]){
            const h=d===1?98:147
            c.beginPath();c.moveTo(0,-h);c.quadraticCurveTo(d*65,-h,d*65,-h-36)
            c.lineTo(d*65,-h-72)
            c.lineWidth=width*.74;c.strokeStyle=color;c.stroke()
          }
          c.translate(-3,-1)
        }
        for(const d of [-1,0,1])oval(c,8+d*11,-277,7,17,'#ff5771',null,0,d*.66)
        c.restore()
      }
      c.restore()
    }
    return
  }
  const lake=ice?['#a8f4ff','#428cd0','#20569f']:['#fff473','#ff8a21','#dc3420']
  c.fillStyle=grad(c,713,287,lake); c.fillRect(0,713,w,287)
  for(let i=0;i<135;i++){
    const x=rnd()*w,y=714+rnd()*273
    oval(c,x,y,12+rnd()*64,1+rnd()*3,i%3?'#ffffff4d':p.dark+'42')
  }
  if(ice){
    for(let j=0;j<2;j++) {
      for(let x=-42;x<w+80;x+=65+rnd()*88){
        const y=924+j*112+rnd()*32,r=48+rnd()*146,dx=(rnd()-.5)*r
        poly(c,[x-r*.51,y+88,x+dx,y-r,x+r*.54,y+88],p.hills[j+1])
        poly(c,[x+dx,y-r,x+dx*.38,y+r*.21,x+r*.54,y+88],j?p.dark:p.hills[2])
        poly(c,[x-r*.51,y+88,x+dx,y-r,x-r*.27,y+r*.21],'#cefffd')
      }
    }
  } else {
    for(let j=0;j<2;j++){
      for(let x=-61;x<w+80;x+=80+rnd()*100){
        const y=832+j*105+rnd()*62,r=61+rnd()*82
        poly(c,[x-r,1010,x-r*.78,y+24,x-r*.45,y,x+r*.31,y+4,x+r*.92,y+45,x+r,1010],p.dark)
        poly(c,[x-r*.78,y+24,x-r*.45,y,x+r*.31,y+4,x+r*.76,y+37,x-r*.18,y+47],p.hills[2])
        poly(c,[x-r*.45,y,x+r*.31,y+4,x+r*.59,y+28,x+r*.24,y+12],p.leaf[2])
        poly(c,[x+r*.23,y+8,x-r*.18,y+47,x,y+72,x-r*.12,y+125,x+r*.08,y+67,x-r*.06,y+46],p.leaf[2])
      }
    }
  }
}

export function scenery(canvas,w,h,dpr,id,p,image) {
  canvas.width=w*dpr; canvas.height=h*dpr
  const c=canvas.getContext('2d')
  if(image) {
    const k=Math.max(canvas.width/image.width,canvas.height/image.height)
    c.drawImage(image,(canvas.width-image.width*k)/2,(canvas.height-image.height*k)/2,image.width*k,image.height*k)
    return
  }
  const scale=h*dpr/1000, width=1000*w/h
  c.scale(scale,scale)
  c.fillStyle=grad(c,0,790,p.sky); c.fillRect(0,0,width,1000)
  const rnd=seedRandom()
  if(id==='forest') forest(c,width,p,rnd)
  else mountains(c,width,p,rnd,id)
  for(let i=0;i<width*.062;i++){
    const x=rnd()*width,y=rnd()*980,r=1.6+rnd()*4
    glow(c,x,y,r*5,p.sky[2]+'66')
    if(i%5) oval(c,x,y,r,r,'#ffffb2ac')
    else spark(c,x,y,r*2,'#ffffcc')
  }
}
