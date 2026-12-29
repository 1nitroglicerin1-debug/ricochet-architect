import { projectile } from '../render/assets.js?v=16'
import { languages } from './i18n.js?v=16'
import { oval,rect,poly,grad,spark } from '../render/draw.js?v=16'
import { currentStreak } from '../core/daily.mjs?v=16'
import { previewTrail } from '../render/trails.js?v=16'
import { biomes } from '../themes/biomes.mjs?v=16'
import { drawMap, drawStyles } from './map.js?v=16'
import { RAD, LEVEL_COUNT } from '../core/constants.mjs?v=16'

const $=s=>document.querySelector(s)
function el(tag,parent,text){
  const node=document.createElement(tag)
  if(text!==undefined)node.textContent=text
  parent.append(node)
  return node
}

function icon(node,key,assets,txt){
  node.width=node.height=128
  const c=node.getContext('2d'),img=assets.get('ui/'+key)
  if(img){
    const scale=128/Math.max(img.width,img.height)
    const w=img.width*scale,h=img.height*scale
    c.imageSmoothingQuality='high'
    c.drawImage(img,(128-w)/2,(128-h)/2,w,h)
    return
  }
  c.scale(2,2);c.translate(32,32);c.lineJoin='round';c.lineCap='round'
  const ink='#19263d', gold=grad(c,-24,49,['#fff890','#ffcb24','#f17e0a'])
  const pearl=grad(c,-22,46,['white','#ffe689','#fca321'])
  if(key.startsWith('star')){
    const points=[]
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5,r=i%2?15:28
      points.push(Math.sin(a)*r,-Math.cos(a)*r)
    }
    const full=key==='star_full'
    poly(c,points,full?gold:'#143143',full?'#9b480f':'#51707f',5)
    if(full){
      poly(c,points,null,'#ffec76',2)
      poly(c,[0,-25,0,-1,-24,-8,-9,-11],'#ffffac')
    }
  } else if(key==='btn_pause'){
    for(const x of [-19,5])rect(c,x,-22,14,44,4,pearl,ink,3)
  } else if(key==='ad_badge') {
    rect(c,-28,-20,56,40,9,'#ffde82')
    poly(c,[-7,-13,15,0,-7,13],ink)
  } else if(key==='btn_hint'){
    oval(c,0,-6,19,19,gold,ink,4)
    rect(c,-9,10,18,14,4,'#edfaff',ink,4)
    poly(c,[-5,18,5,18],null,ink,3)
    poly(c,[-4,8,-9,-5,0,-1,9,-5,4,8],null,'#a04c14',3)
    oval(c,-7,-13,6,4,'#ffffffcd',null,0,-.55)
    for(const s of [-1,1])poly(c,[s*24,-16,s*28,-19],null,'#fff8ab',4)
  } else if(key.startsWith('orb_icon') || key==='btn_super'){
    const power=key==='btn_super'
    const g=c.createRadialGradient(-9,-12,1,1,0,26)
    g.addColorStop(0,'#fff');g.addColorStop(.4,power?'#ffc8fb':'#ffe66e')
    g.addColorStop(.84,power?'#a252f2':'#ffa220');g.addColorStop(1,power?'#682acc':'#cc5014')
    oval(c,0,0,25,25,g,ink,4)
    spark(c,-12,-13,8,'white')
    if(power){
      c.font='900 27px Arial';c.textAlign='center';c.lineWidth=5;c.strokeStyle='#48197a'
      c.strokeText(txt.mult(3),1,10);c.fillStyle='white';c.fillText(txt.mult(3),1,10)
    }
  } else {
    const undo=key==='btn_undo'
    for(const [color,width] of [[ink,17],['#fff8da',10]]){
      c.beginPath()
      if(undo){c.moveTo(-14,-9);c.bezierCurveTo(13,-11,25,-5,20,19)}
      else c.arc(0,1,19,Math.PI*1.48,Math.PI*3.03)
      c.lineWidth=width;c.strokeStyle=color;c.stroke()
    }
    if(!undo)c.rotate(.21)
    poly(c,[-26,-10,-6,-27,-6,7],'#fff8da',ink,3)
    poly(c,[-13,-10,0,-10],null,'#fff8da',8)
  }
}

// A swipe can suppress the next synthetic click on mobile. Use the captured
// touch release once, keeping normal mouse and assistive clicks intact.
function bindHudButton(btn,activate){
  let touchId=null
  btn.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0 || btn.disabled)return
    touchId=e.pointerType==='mouse'?null:e.pointerId
    if(touchId!==null)btn.setPointerCapture(touchId)
  }
  btn.onpointerup=e=>{
    if(e.pointerId!==touchId || btn.disabled || !btn.hasPointerCapture(e.pointerId))return
    if(btn.contains(document.elementFromPoint(e.clientX,e.clientY)))activate()
  }
  btn.onclick=e=>{if(touchId===null || e.detail===0)activate()}
}

export class Hud {
  buttons={}
  constructor(assets,action){
    this.assets=assets;this.action=action
    this.angle=$('#angle')
    for(const key of ['fire','aimLeft','aimRight']){
      // Pointer input is handled on press/release. Keep keyboard and assistive clicks.
      $('#'+key).onclick=e=>{if(e.detail===0)action(key)}
    }
    for(const key of ['pause','undo','hint','super','restart']){
      const btn=key==='pause'?$('#pause'):el('button',$('#actions'))
      btn.id=key
      btn.classList.add('sprite')
      bindHudButton(btn,()=>action(key))
      this.buttons[key]=btn
    }
  }
  styleTime=0
  previewStyles(dt){
    this.styleTime+=dt
    for(const canvas of this.samples){
      previewTrail(canvas,this.styleTime,biomes[this.previewBiome],this.assets.get('ui/'+projectile(this.previewBiome)))
    }
  }
  showAngle(degrees){
    const value=degrees.toFixed(1)+'°'
    this.angle.textContent=document.documentElement.lang==='en'?value:value.replace('.',',')
  }
  updateInput(model){
    const {mode,locked,canUndo,pressed}=model
    for(const [key,btn] of Object.entries(this.buttons)){
      btn.disabled=!!mode || (key==='pause'?model.busy:locked) || (key==='undo' && !canUndo)
    }
    if(!model.touch)return
    this.showAngle(model.angle/RAD)
    for(const key of ['fire','aimLeft','aimRight']){
      $('#'+key).disabled=!!mode || (locked && pressed!==key)
    }
  }
  update(model,save,txt,lang) {
    const {state:s,mode,superBall}=model
    if(mode || lang!==document.documentElement.lang)$('#toast').hidden=true
    document.documentElement.lang=lang;document.title=txt.title
    const main=$('main')
    main.classList.toggle('touch',model.touch)
    $('#controls').hidden=!model.touch
    this.updateInput(model)
    if(model.touch){
      $('#fire').textContent=txt.fire
      for(const key of ['aimLeft','aimRight']){
        $('#'+key).setAttribute('aria-label',txt[key])
      }
    }
    main.dataset.biome=s.chapterId
    $('#arena').setAttribute('aria-label',txt.title)
    main.classList.toggle('endless',!!(s.wave || s.dailyDate))
    $('#chapter').textContent=s.dailyDate?txt.daily:s.wave?txt.endless:txt.chapter+' '+Math.ceil(s.id/8)+' · '+txt[s.chapterId]
    const tip=$('#lesson')
    tip.hidden=!!(mode || !s.tip || s.balls!==s.maxBalls || model.aim || model.hint)
    tip.textContent=txt[s.tip] ?? ''
    $('#level').textContent=s.dailyDate?s.dailyDate:s.wave?txt.wave+' '+s.wave:txt.level+' '+s.id
    $('#balls').title=txt.balls
    $('#balls b').textContent=s.balls
    icon($('#balls canvas'),projectile(s.chapterId),this.assets,txt)
    $('#fifo').replaceChildren(); $('#fifo').title=txt.fifo
    for(let i=0;i<s.fifoLimit;i++)el('i',$('#fifo')).className=i<s.prisms.length?'full':''
    const stars=Math.max(1,3-Math.max(0,s.maxBalls-s.balls-s.par))
    $('#stars').replaceChildren()
    $('#stars').title=txt.stars
    const star=(parent,full)=>icon(el('canvas',parent),full?'star_full':'star_empty',this.assets,txt)
    if(s.dailyDate){
      $('#stars').title=txt.streak
      $('#stars').textContent=txt.streak+' '+currentStreak(save,s.dailyDate)
    }else if(s.wave){
      $('#stars').title=txt.best
      $('#stars').textContent=txt.best+' '+save.endlessBestWave
    }else for(let i=0;i<3;i++)star($('#stars'),i<stars)
    for(const [key,btn] of Object.entries(this.buttons)){
      btn.replaceChildren()
      icon(el('canvas',btn),'btn_'+key,this.assets,txt)
      el('span',btn,txt[key])
      btn.setAttribute('aria-label',txt[key])
      if(key==='super')btn.classList.toggle('active',superBall)
      if(key==='hint' || key==='super'){
        const tag=el('b',btn)
        tag.className='tag'
        if(key==='super' && save.stock)tag.textContent=save.stock
        else {
          icon(el('canvas',tag),'ad_badge',this.assets,txt)
          tag.classList.toggle('ad',!!this.assets.get('ui/ad_badge'))
          tag.title=txt.ad
        }
      }
    }
    const panel=$('#overlay section')
    panel.replaceChildren()
    panel.classList.toggle('atlas',mode==='map')
    panel.classList.toggle('wardrobe',mode==='styles')
    this.samples=null
    panel.dataset.biome=s.chapterId
    panel.scrollTop=0
    $('#overlay').hidden=!mode
    $('#overlay').classList.toggle('victory',mode==='win')
    if(!mode)return
    const button=(key,name=txt[key],parent=panel,value)=>{
      const b=el('button',parent,name)
      if(parent===panel)b.id=key
      b.onclick=()=>this.action(key,value)
      return b
    }
    if(mode==='map')return drawMap({panel,model,save,txt,assets:this.assets,button,el,star})
    if(mode==='styles'){
      drawStyles({panel,save,txt,button,el,star})
      this.samples=panel.querySelectorAll('[data-trail]')
      this.previewBiome=s.chapterId
      this.previewStyles(0)
      return
    }
    const victory=s.dailyDate?txt.dailyWin:s.id===LEVEL_COUNT?txt.complete:txt.win
    el('h1',panel,mode==='win'?victory:txt[mode])
    if(mode==='pause'){
      button('resume')
      button('sound',txt.sound+' · '+(save.userMute?txt.off:txt.on))
      const row=el('div',panel);row.className='row'
      for(const l of languages)button('language',l.toUpperCase(),row,l).classList.toggle('selected',l===lang)
      button('map')
    } else if(s.dailyDate){
      el('h2',panel,s.dailyDate)
      if(mode==='win'){
        const stats=el('div',panel)
        stats.className='streaks'
        el('span',stats,txt.streak+' · '+save.dailyStreak)
        el('span',stats,txt.bestStreak+' · '+save.dailyBestStreak)
        button('map').className='selected'
        button('retry',txt.restart)
      }else{
        button('retryUndo',txt.undo)
        button('retry',txt.restart)
        button('map')
      }
    } else if(s.wave){
      el('h2',panel,txt.wave+' '+s.wave+' · '+txt.best+' '+save.endlessBestWave)
      if(mode==='win')button('next',txt.nextWave)
      else {
        if(!save.endlessRun.continued){
          const chance=button('continueWave',txt.continueWave+' · '+txt.ad)
          icon(el('canvas',chance),'ad_badge',this.assets,txt)
        }
        button('retryUndo',txt.undo)
      }
      button('retry',txt.newRun)
      button('map')
    } else {
      if(mode==='win'){
        const line=el('div',panel);line.className='row'
        for(let i=0;i<3;i++)star(line,i<stars)
        if(s.id<LEVEL_COUNT)button('next')
      } else button('retryUndo',txt.undo)
      button('retry',txt.restart); button('map')
    }
  }
  toast(value){
    const t=$('#toast')
    clearTimeout(this.timer)
    t.hidden=false;t.textContent=value
    this.timer=setTimeout(()=>{t.hidden=true},1900)
  }
}
