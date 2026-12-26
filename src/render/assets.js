import { CHAPTERS } from '../core/constants.mjs'

const paths = (dir, keys) => keys.map(k => dir+'/'+k+'.webp')
export const manifest = [
  ...paths('cannons', CHAPTERS.flatMap(c=>['barrel_'+c,'base_'+c])),
  ...paths('mobs', CHAPTERS.flatMap(c=>[1,2,3].map(n=>c+'_'+n))),
  ...paths('objects', ['bomb','fragile_block','energy_orb','portal_a','portal_b','ice_mirror']),
  ...paths('tiles', [...CHAPTERS.flatMap(c=>['floor_a','floor_b','wall','wedge'].map(k=>c+'_'+k)), 'obsidian_wall']),
  ...paths('ui', ['btn_undo','btn_hint','btn_super','btn_restart','btn_pause','star_full','star_empty','ad_badge','orb_icon']),
  ...paths('frames',CHAPTERS.map(c=>'frame_'+c)),
  ...paths('bg',CHAPTERS.map(c=>'bg_'+c))
]

const root = new URL('../../assets/',import.meta.url)
export class AssetManager {
  images = new Map()
  get(key) { return this.images.get(key+'.webp') }
  async load(refresh) {
    try {
      const response = await fetch(new URL('manifest.json',root))
      if (!response.ok) return
      const {files} = await response.json()
      const listed = new Set(files)
      await Promise.allSettled(manifest.filter(f=>listed.has(f)).map(async file=>{
        const img = new Image()
        img.src = new URL(file,root)
        await img.decode()
        this.images.set(file,img)
        refresh()
      }))
    } catch { /* Local vector art is always available. */ }
  }
}

export function nineSlice(ctx,img,x,y,w,h,pad) {
  const size = [img.width,img.height]
  const src = size.map(n=>[0,n/3,n*2/3,n])
  const dst = [w,h].map(n=>[0,pad,n-pad,n])
  for (let i=0;i<3;i++) for (let j=0;j<3;j++)
    ctx.drawImage(img,src[0][i],src[1][j],size[0]/3,size[1]/3,
      x+dst[0][i],y+dst[1][j],dst[0][i+1]-dst[0][i],dst[1][j+1]-dst[1][j])
}
