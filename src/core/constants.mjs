export const TILE = 1, WIDTH = 7, HEIGHT = 10
export const cannonX = 3.5, cannonY = 9.35
// Grid coordinates denote cell origins. Protect the centre of every object
// and the lower tip of a hanging ×2/×3 badge (including its outline).
export function medalOffset(item){
  const dx=item.x+.5-cannonX
  if(item.y>=7 && Math.abs(dx)<=1.25 && (dx || item.sideBadge))
    return [.48*(Math.sign(dx) || 1),-.15]
  return [0,.451]
}
export function cannonClear(item){
  const x=item.x+.5,y=item.y+.5
  const clear=(dx,cy)=>Math.hypot(dx,cy-cannonY)>=1.75 && (Math.abs(dx)>1.25 || cy<=7.65)
  if(!clear(x-cannonX,y))return false
  if(item.type!=='mob_2' && item.type!=='mob_3')return true
  const [ox,oy]=medalOffset(item)
  return clear(x+ox-cannonX,y+oy+.214)
}
export const EPS = 1e-5, CORNER = .02 * TILE, RADIUS = .36 * TILE
export const BLAST = 1.45 * TILE, MAX_BOUNCES = 8
export const RAD = Math.PI / 180, MIN_ANGLE = 12, MAX_ANGLE = 168, STEP = .4
export const CHAPTERS = ['forest', 'lava', 'glacier', 'desert', 'sunken', 'mushroom', 'crystal', 'clockwork']
export const LEVEL_COUNT = CHAPTERS.length * 8
