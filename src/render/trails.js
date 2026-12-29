import { glow, oval, poly, spark } from './draw.js?v=17'

const tint={
  comet:['#ed7806','#ffdf38'],
  lightning:['#355bff','#52f5ff'],
  astral:['#7c29dc','#41efdb'],
  solar:['#fa395e','#ffba24']
}

function core(c,x,y,style,outer,inner,r,time){
  c.save()
  c.translate(x,y)
  c.scale(r,r)
  const glass=c.createRadialGradient(-.26,-.37,.02,.08,.04,1.1)
  glass.addColorStop(0,'#fffada')
  glass.addColorStop(.38,inner)
  glass.addColorStop(.82,outer)
  glass.addColorStop(1,'#291459')
  oval(c,0,0,1.07,1.07,glass,'#231931',.18)
  oval(c,0,0,.98,.98,null,'#fff3c9',.085)
  if(style==='comet'){
    c.rotate(time*.7)
    spark(c,0,0,.85,'#b45402')
    spark(c,0,0,.63,'#fffbe5')
  }else if(style==='lightning'){
    poly(c,[.31,-.85,-.54,.07,-.04,.07,-.3,.82,.6,-.19,.1,-.19],'white','#223598',.09)
  }else if(style==='astral'){
    c.rotate(-.43+.15*Math.sin(time*2))
    oval(c,0,0,1.43,.39,null,'#321c6c',.19)
    oval(c,0,0,1.43,.39,null,'#86fff0',.11)
    spark(c,.85,.3,.28,'white')
  }else{
    c.rotate(time*.72)
    for(let i=0;i<6;i++){
      c.rotate(Math.PI/3)
      poly(c,[0,0,0,-.91,.79,-.455],['#fffbd9','#ffb22b','#ff5574','#a95dff','#3beaec','#ffe552'][i])
    }
    spark(c,0,0,.49,'white')
  }
  oval(c,-.44,-.54,.21,.115,'#ffffffcd',null,0,-.6)
  c.restore()
}

// Shape the cosmetic path only. The first point always remains the ball centre.
function decorate(c,points,style,time){
  const paths=style==='solar'?[[],[],[]]:null
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[i+1] ?? points[i-1]
    if(!b)continue
    const f=i/points.length,phase=time*5+i*2.39
    const angle=Math.atan2(a.y-b.y,a.x-b.x)+Math.PI/2
    const nx=Math.cos(angle),ny=Math.sin(angle)
    if(style==='lightning'){
      const d=i ? (i%2?1:-1)*(.04+.09*Math.sin(time*14+i)**2) : 0
      a.x+=nx*d
      a.y+=ny*d
    }else if(paths){
      paths.forEach((path,k)=>{
        const d=Math.sin(f*6+time*3+k*2.094)*Math.sin(f*Math.PI)*.196
        path.push(a.x+nx*d,a.y+ny*d)
      })
    }else if(i>0){
      const dust=style==='astral'
      const d=(i%2?1:-1)*(.14+.15*Math.sin(phase*.44)**2)
      const r=(dust?.058:.094)*(.7+.3*Math.sin(phase))
      if(dust || i%3===1){
        const x=a.x+nx*d,y=a.y+ny*d
        glow(c,x,y,r*2.5,dust?'#a16affaa':'#ffb41699')
        spark(c,x,y,r,dust?(i%3?'#6cfff7':'#ffc4ff'):'#ffec7a')
      }
    }
  }
  paths?.forEach((line,i)=>poly(c,line,null,['#ff3589','#ffcb2e','#5bffff'][i],.043))
}

export function paintTrail(c,points,{p,orb,style,time,mult,shard=false,superBall=false}){
  const custom=!shard && tint[style]
  c.save()
  c.lineCap=c.lineJoin='round'
  if(custom)decorate(c,points,style,time)
  const [outer,inner]=shard?['#75e635','#efffa6']:superBall?['#00e9a1','#ffdc48']:
    custom || (mult>=3?['#ae45ff','#ffbf39']:mult===2?['#00dee9','#99ffff']:[p.frame[1],'#ffcf57'])
  const size=shard?.45:superBall?1.26:1+.1*Math.min(mult-1,3)
  const {x,y}=points[0]
  if(superBall && !shard)oval(c,x,y,.228,.228,null,'#fff090',.031)
  for(const [color,w] of [[outer+'52',.43],[outer,.26],[inner,.145],['#fffce3',.058]]){
    // Round joins hide the seams between progressively thinner sections.
    c.strokeStyle=color
    for(let i=points.length-1;i>0;i--){
      const a=points[i],b=points[i-1]
      const f=1-(i-.5)/points.length
      c.lineWidth=w*size*f
      c.globalAlpha=Math.min(1,f*2.2)
      c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke()
    }
  }
  c.globalAlpha=1
  glow(c,x,y,.52*size,outer+'eb')
  if(custom){
    core(c,x,y,style,...tint[style],superBall?.174:.15,time)
    if(superBall)oval(c,x,y,.226,.226,null,'#26ffbb',.026)
    c.restore()
    return
  }
  const r=shard?.068:.138
  oval(c,x,y,r,r,'#fff9d8',inner,.026)
  if(orb && !shard)c.drawImage(orb,x-r,y-r,2*r,2*r)
  oval(c,x,y,.035,.035,'white')
  c.restore()
}

export function previewTrail(canvas,time,p,orb){
  const c=canvas.getContext('2d')
  c.setTransform(1,0,0,1,0,0)
  c.clearRect(0,0,canvas.width,canvas.height)
  const unit=120,span=canvas.width/unit
  c.setTransform(unit,0,0,unit,0,canvas.height/2)
  const points=Array.from({length:16},(_,i)=>({
    x:span*(.836+.044*Math.sin(time*1.6)-i*.0497),
    y:.122*Math.sin(time*2.3-i*.36)+i*.011-.066
  }))
  paintTrail(c,points,{style:canvas.dataset.trail,time,p,orb,mult:1})
}
