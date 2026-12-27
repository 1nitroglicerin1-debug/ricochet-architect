import { CHAPTERS } from '../core/constants.mjs?v=9'

const ui=['btn_undo','btn_hint','btn_super','btn_restart','btn_pause','star_full','star_empty','ad_badge'].map(k=>'ui/'+k)
const objects=['bomb','fragile_block','energy_orb','portal_a','portal_b','ice_mirror']
export const projectile=id=>id==='desert'?'orb_icon':'orb_icon_'+id
const chapter=id=>[
  'ui/'+projectile(id),...(id==='lava'?['tiles/lava_wall_alt']:[]),
  'frames/frame_'+id,'cannons/barrel_'+id,'cannons/base_'+id,
  ...[1,2,3].map(n=>'mobs/'+id+'_'+n),
  ...['floor_a','floor_b','wall','wedge'].map(k=>'tiles/'+id+'_'+k)
]
export const manifest=[
  ...ui,...objects.map(k=>'objects/'+k),'tiles/obsidian_wall',
  ...CHAPTERS.flatMap(id=>[...chapter(id),'bg/bg_'+id,'bg/bg_'+id+'_mobile'])
].map(key=>key+'.webp')

export const assetVersion=9
const root = new URL('../../assets/',import.meta.url)
async function readManifest() {
  try {
    const response=await fetch(new URL('manifest.json?v='+assetVersion,root))
    if(response.ok)return new Set((await response.json()).files)
  } catch { /* The vector fallback also works without a manifest. */ }
  return new Set()
}

export class AssetManager {
  images = new Map()
  pending = new Map()
  get(key) { return this.images.get(key) }
  background(id) {
    const key='bg/bg_'+id
    return innerHeight>innerWidth && this.listed?.has(key+'_mobile.webp') ? key+'_mobile' : key
  }
  async load(state) {
    this.index ??= readManifest()
    this.listed=await this.index
    const {chapterId:id,tiles,items}=state
    const types=new Set([...tiles,...items].map(i=>i.type))
    if(tiles.some(t=>t.ice_mirror))types.add('ice_mirror')
    const keys=[this.background(id),...ui,...chapter(id),...objects.filter(k=>types.has(k)).map(k=>'objects/'+k)]
    if(types.has('obsidian'))keys.push('tiles/obsidian_wall')
    const needed=keys.filter(k=>this.listed.has(k+'.webp') && !this.images.has(k))
    await Promise.allSettled(needed.map(key=>{
      if(!this.pending.has(key)){
        const img=new Image()
        img.src=new URL(key+'.webp?v='+assetVersion,root)
        this.pending.set(key,img.decode().then(()=>this.images.set(key,img))
          .finally(()=>this.pending.delete(key)))
      }
      return this.pending.get(key)
    }))
    return needed.length
  }
}

export function nineSlice(ctx,img,id) {
  // Match the inner edge of each 384px frame to the board. Tile the rails
  // between square corners, snapping shared boundaries to device pixels.
  const {a:scale,e:x,f:y}=ctx.getTransform()
  const edge={forest:67,lava:64,glacier:52,desert:62}[id]
  const pad=.3*scale, cut=92, corner=Math.round(pad*cut/edge)
  function slices(start,length){
    const lo=Math.round(start-pad),hi=Math.round(start+length*scale+pad)
    const span=hi-lo-2*corner, mid=img.width-2*cut
    const n=Math.max(1,Math.round(span/(mid*pad/edge)))
    const result=[[0,cut,lo,corner]]
    for(let i=0;i<n;i++){
      const offset=Math.round(span*i/n)
      result.push([cut,mid,lo+corner+offset,Math.round(span*(i+1)/n)-offset])
    }
    result.push([img.width-cut,cut,hi-corner,corner])
    return result
  }
  ctx.save()
  ctx.resetTransform()
  const rows=slices(y,10)
  for(const [sx,sw,dx,dw] of slices(x,7))for(const [sy,sh,dy,dh] of rows){
    if(sx!==cut || sy!==cut)ctx.drawImage(img,sx,sy,sw,sh,dx,dy,dw,dh)
  }
  ctx.restore()
}
