import { CHAPTERS } from '../core/constants.mjs?v=15'
import { endlessUnlocked } from '../core/endless.mjs?v=15'

const emblems={
  forest:'<path fill="#48aa5a" d="M14 30v-6H3l6-9H6L16 2l10 13h-4l7 9H18v6Z"/>',
  lava:'<path fill="#ff7836" d="M13 2C16 14 2 12 6 24S30 31 26 15L22 19Q23 10 13 2Z"/><path fill="#ffe763" d="M16 16Q6 29 16 30Q24 29 16 16Z"/>',
  glacier:'<path fill="#9aefff" d="M16 1 28 12 21 29 10 30 4 14Z"/><path fill="#39a4e8" d="M16 1 20 15 10 30 9 13Z"/><path fill="white" d="M16 1 9 13 4 14Z"/>',
  desert:'<path fill="#ffb535" d="M1 27 12 6 24 27Z"/><path fill="#d87a31" d="M12 6 14 25 24 27Z"/><path fill="#ffdc72" d="M16 28 24 13 31 28Z"/>',
  sunken:'<path fill="#42e5d7" d="M3 9Q9 15 16 8T29 8V24Q23 19 16 25T3 24Z"/><path fill="none" stroke="#fffacc" stroke-width="3" d="M4 16Q10 22 16 16T28 16"/>',
  mushroom:'<path fill="#fff1bc" d="M13 14h6l3 14H10Z"/><path fill="#e15083" d="M2 19C3-2 29-2 30 19Z"/><g fill="#fff4c9" stroke="none"><circle cx="11" cy="12" r="3"/><circle cx="21" cy="10" r="2.5"/></g>',
  crystal:'<path fill="#ab6dff" d="M16 1 27 12 23 24 16 31 5 21 6 11Z"/><path fill="#f3c9ff" d="M16 2 12 13 16 29 6 12Z"/><path fill="#80eeff" d="M16 2 26 12 20 14Z"/>',
  clockwork:'<path fill="#eb962b" d="M13 1h6l1 5 5-2 4 5-3 4 5 1v6l-5 1 2 5-5 3-4-3-1 5h-6l-1-5-5 2-3-5 3-4-5-1v-6l5-1-2-5 5-3 4 3Z"/><circle cx="16" cy="16" r="7" fill="#fff1b7"/><path d="M16 10v6l4 2" stroke-width="2.5"/>',
  lock:'<path stroke="#ffedb5" stroke-width="4" fill="none" d="M9 17V11a7 7 0 0 1 14 0v6"/><rect x="4" y="13" width="24" height="17" rx="4" fill="#ffca64"/><path d="M16 19v5" stroke-width="4"/>',
  endless:'<path stroke="#fff6c1" stroke-width="4" fill="none" d="M16 16C-1 -8 -1 40 16 16S33 40 16 16Z"/>',
  back:'<path stroke="#ffefbe" fill="none" stroke-width="5" d="M15 6 5 16l10 10M5 16h22"/>'
}
function emblem(node,key){
  node.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 32 32" stroke="#57331a" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+emblems[key]+'</svg>')
}
const wide=[[13,34],[34,21],[54,37],[77,21],[86,63],[64,72],[43,61],[21,75]]
const tall=[[17,20],[49,16],[81,21],[67,48],[29,46],[17,76],[49,81],[82,74]]
const sum=list=>list.reduce((a,b)=>a+b,0)

function trail(field,points,open){
  let path='',done=''
  points.forEach(([x,y],i)=>{
    if(!i)path='M'+x+' '+y
    else {
      const [a,b]=points[i-1]
      const turn=points===wide && i===4?16:points===tall && i===3?19:points===tall && i===5?-19:0
      const mid=(x+a)/2+turn
      path+=' C'+mid+' '+b+' '+mid+' '+y+' '+x+' '+y
    }
    if(i<open)done=path
  })
  const paths=[path,path,path,done,done].map((d,i)=>'<path class="track-'+i+'" d="'+d+'"/>')
  field.insertAdjacentHTML('beforeend','<svg class="trail" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">'+paths.join('')+'</svg>')
}

export function drawMap({panel,model,save,txt,assets,button,el,star}){
  const chapter=model.mapChapter, id=CHAPTERS[chapter], offset=chapter*8
  panel.dataset.biome=id
  const head=el('header',panel)
  const back=button('back','',head)
  back.id='back'
  back.setAttribute('aria-label',txt.back)
  emblem(back,'back')
  el('h1',head,txt.map)
  const total=el('span',head)
  total.title=txt.total
  star(total,true)
  el('b',total,sum(save.stars)+' / '+save.stars.length*3)
  const tabs=el('nav',panel)
  tabs.setAttribute('aria-label',txt.chapter)
  CHAPTERS.forEach((key,j)=>{
    const tab=button('chapter','',tabs,j)
    tab.dataset.chapter=j+1
    tab.setAttribute('aria-pressed',j===chapter)
    tab.title=txt[key]
    tab.setAttribute('aria-label',txt.chapter+' '+(j+1)+' · '+txt[key])
    const name=el('b',tab,txt[key+'Tab'] ?? txt[key])
    emblem(name,key)
    const score=el('span',tab)
    star(score,true)
    el('small',score,sum(save.stars.slice(j*8,j*8+8))+' / 24')
  })
  const field=el('div',panel)
  field.className='map-field'
  const bg=el('canvas',field)
  assets.mapBackground(id).then(img=>{
    if(!img || !bg.isConnected)return
    bg.width=img.width;bg.height=img.height
    bg.getContext('2d').drawImage(img,0,0)
  })
  const points=matchMedia('(max-aspect-ratio: 11/10)').matches?tall:wide
  trail(field,points,save.unlockedLevel-offset)
  points.forEach(([x,y],i)=>{
    const n=offset+i+1, count=save.stars[n-1]
    const marker=el('div',field)
    marker.className='map-stop'
    const node=button('select',n,marker,n)
    node.className='map-node'
    node.dataset.level=n
    marker.style.left=x+'%';marker.style.top=y+'%'
    node.disabled=n>save.unlockedLevel
    node.setAttribute('aria-label',txt.level+' '+n+', '+(node.disabled?txt.locked:txt.stars+' '+count))
    if(node.disabled)emblem(marker,'lock')
    else if(count){
      node.classList.add('cleared')
      const row=el('span',marker)
      for(let j=0;j<3;j++)star(row,j<count)
    }else if(n===save.unlockedLevel)node.setAttribute('aria-current','step')
  })
  const endless=button('endless','')
  endless.disabled=!endlessUnlocked(save)
  emblem(endless,endless.disabled?'lock':'endless')
  const info=el('span',endless)
  el('b',info,txt.endless)
  const run=save.endlessRun
  const resume=run?txt.wave+' '+run.wave+' · ':''
  el('small',info,endless.disabled?txt.endlessLock:resume+txt.best+' '+save.endlessBestWave)
}
