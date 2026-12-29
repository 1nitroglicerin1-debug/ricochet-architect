import { CHAPTERS, WIDTH, HEIGHT } from '../core/constants.mjs?v=18'

import { devices } from '../core/sim.mjs?v=18'

const newBiomes=CHAPTERS.slice(4)
const ui=['btn_undo','btn_hint','btn_super','btn_restart','btn_pause','star_full','star_empty','ad_badge'].map(k=>'ui/'+k)
const objects=['bomb','fragile_block','energy_orb','portal_a','portal_b','ice_mirror',...devices]
export const projectile=id=>id==='desert'?'orb_icon':'orb_icon_'+id
const chapter=(id,types)=>[
  'ui/'+projectile(id),...(id==='lava'?['tiles/lava_wall_alt']:[]),
  'frames/frame_'+id,'cannons/barrel_'+id,'cannons/base_'+id,
  ...[1,2,3].filter(n=>!types || types.has('mob_'+n)).map(n=>'mobs/'+id+'_'+n),
  ...(!newBiomes.includes(id)?['floor_a','floor_b','wall','wedge']
    .filter(k=>k!=='wedge' || !types || types.has(k)).map(k=>'tiles/'+id+'_'+k):[])
]
export const manifest=[
  ...ui,...objects.map(k=>'objects/'+k),'tiles/obsidian_wall',
  ...CHAPTERS.flatMap(id=>[...chapter(id),'bg/bg_'+id,'bg/bg_'+id+'_mobile'])
].map(key=>key+'.webp')

export const assetVersion=18
const root = new URL('../../assets/',import.meta.url)
const listed=new Set(manifest)

export class AssetManager {
  images = new Map()
  pending = new Map()
  get(key) { return this.images.get(key) }
  background(id) {
    const key='bg/bg_'+id
    return innerHeight>innerWidth && listed.has(key+'_mobile.webp') ? key+'_mobile' : key
  }
  // Start the normal campaign while the rest of the module graph downloads.
  // A saved run needs its generated board to select the correct chapter.
  preload(){
    let save
    try {save=JSON.parse(localStorage.getItem('ricochet-architect'))} catch {}
    if(save?.playingEndless || save?.dailyRun)return this.loadKeys(ui)
    const id=CHAPTERS[0]
    return this.loadKeys([this.background(id),...ui,...chapter(id,new Set(['mob_1']))])
  }
  load(state,first=false) {
    const {chapterId:id,tiles,items}=state
    const types=new Set([...tiles,...items].map(i=>i.type))
    if(tiles.some(t=>t.ice_mirror))types.add('ice_mirror')
    const keys=[this.background(id),...ui,...chapter(id,first?types:null),
      ...objects.filter(k=>types.has(k)).map(k=>'objects/'+k)]
    if(types.has('obsidian'))keys.push('tiles/obsidian_wall')
    return this.loadKeys(keys)
  }
  warmChapter(id){
    return this.loadKeys(chapter(id))
  }
  async mapBackground(id){
    const key=this.background(id)
    await this.loadKeys([key])
    return this.get(key)
  }
  async loadKeys(keys){
    const needed=keys.filter(k=>listed.has(k+'.webp') && !this.images.has(k))
    await Promise.allSettled(needed.map(key=>{
      if(!this.pending.has(key)){
        const img=new Image()
        img.src=new URL(key+'.webp?v='+assetVersion,root)
        this.pending.set(key,img.decode().then(()=>this.images.set(key,img))
          .finally(()=>this.pending.delete(key)))
      }
      return this.pending.get(key)
    }))
  }
}

export const assets=new AssetManager()

export function nineSlice(ctx,img,id) {
  // The source rails have different transparent margins, especially below the ice.
  // Align each inner lip independently and clip all decoration outside the board.
  const {a:u,e:x,f:y}=ctx.getTransform()
  const [side,top,bottom]={forest:[69,70,68],lava:[66,66,65],glacier:[55,54,65],desert:[62,62,62],
    sunken:[56,57,56],mushroom:[68,68,62],crystal:[61,62,60],clockwork:[45,45,45]}[id]
  const pad=.30*u, cut=92, mid=img.width-2*cut
  function slices(start,length,first,last){
    const lo=Math.round(start-pad),hi=Math.round(start+length*u+pad)
    const left=Math.round(start+(cut-first)*pad/first)
    const right=Math.round(start+length*u-(cut-last)*pad/last)
    const count=Math.max(1,Math.round((right-left)/(mid*pad/side)))
    const at=i=>Math.round(left+(right-left)*i/count)
    const parts=[[0,cut,lo,left-lo]]
    for(let i=0;i<count;i++)parts.push([cut,mid,at(i),at(i+1)-at(i)])
    parts.push([img.width-cut,cut,right,hi-right])
    return parts
  }
  ctx.save()
  ctx.beginPath()
  ctx.rect(-.32,-.32,WIDTH+.64,HEIGHT+.64)
  ctx.rect(0,0,WIDTH,HEIGHT)
  ctx.clip('evenodd')
  ctx.resetTransform()
  const rows=slices(y,HEIGHT,top,bottom)
  for(const [sx,sw,dx,dw] of slices(x,WIDTH,side,side))for(const [sy,sh,dy,dh] of rows){
    if(sx!==cut || sy!==cut)ctx.drawImage(img,sx,sy,sw,sh,dx,dy,dw,dh)
  }
  ctx.restore()
}
