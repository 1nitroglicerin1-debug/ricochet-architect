import { WIDTH, HEIGHT, cannonX, cannonY, EPS, CORNER, RADIUS, BLAST, MAX_BOUNCES, RAD } from './constants.mjs?v=15'

export function initialState(level) {
  return { ...level, balls: level.maxBalls, prisms: [], status: 'playing' }
}

export const isMob = item => item.type.startsWith('mob_')
export const threshold = item => Number(item.type.at(-1))

// Clockwise in screen coordinates. The missing vertex determines the hypotenuse.
export function polygon(tile) {
  const { x, y, orientation } = tile
  const p = [[x,y], [x+1,y], [x+1,y+1], [x,y+1]]
  if (tile.type === 'wedge') p.splice(['BR','BL','TL','TR'].indexOf(orientation), 1)
  return p
}

const faceCache = new WeakMap()
export function exposedFaces(tiles) {
  if (faceCache.has(tiles)) return faceCache.get(tiles)
  const edges = new Map()
  for (const tile of tiles) {
    const points = polygon(tile)
    points.forEach(([x,y], i) => {
      const [u,v] = points[(i+1) % points.length]
      if (edges.delete([u,v,x,y].join())) return
      const dx = u-x, dy = v-y, length = Math.hypot(dx,dy)
      const side = dx && dy ? 'D' : dx > 0 ? 'T' : dy > 0 ? 'R' : dx < 0 ? 'B' : 'L'
      edges.set([x,y,u,v].join(), {
        id: tile.id + ':' + side, tile, side, x, y, length,
        cx: (x+u)/2, cy: (y+v)/2, nx: dy/length, ny: -dx/length,
        ice: tile.ice_mirror === side
      })
    })
  }
  const faces = [...edges.values()]
  faceCache.set(tiles, faces)
  return faces
}

function trace(faces, x, y, dx, dy) {
  let t = Math.min(dx > 0 ? (WIDTH-x)/dx : dx < 0 ? -x/dx : Infinity,
                   dy > 0 ? (HEIGHT-y)/dy : dy < 0 ? -y/dy : Infinity)
  let face, corner = false
  for (const f of faces) {
    const dot = dx*f.nx + dy*f.ny
    if (dot >= -1e-12) continue
    const d = ((f.x-x)*f.nx + (f.y-y)*f.ny)/dot
    if (d < -1e-10 || d > t+1e-10) continue
    const s = (f.x-x-d*dx)*f.ny - (f.y-y-d*dy)*f.nx
    if (s < -1e-10 || s > f.length+1e-10) continue
    t = d
    face = f
    corner = Math.min(s,f.length-s) < CORNER
  }
  return { t, face, corner }
}

// Angles use the same convention as the cannon (positive towards north).
const directions = { E:0, N:Math.PI/2, W:Math.PI, S:-Math.PI/2 }
export const direction = dir => typeof dir==='number' ? dir : directions[dir ?? 'N']
export const MAX_BALLS = 4, MAX_STEPS = 512
export const activeBarrier = (i,tick) => (i.phase ?? 0)===(tick ?? 0)
export const devices = ['oneway_gate','anemone_bumper','spore_pad','spore_mine',
  'crystal_prism','phase_barrier','rotary_relay','clock_gear']

// Re-trace from the shared clock after each impact. A different branch can
// break a block or turn a mirror while this projectile is still in flight.
function impact(state,ball,now) {
  const {dx,dy} = ball
  const x = ball.x+dx*(now-ball.start), y = ball.y+dy*(now-ball.start)
  let hit = trace(exposedFaces(state.tiles),x,y,dx,dy)
  for (const i of state.items) {
    if (ball.jumped && i.type.startsWith('portal_')) continue
    if (i.type==='crystal_prism' && (ball.shard || ball.used.has(i.id))) continue
    const a=i.x+.5-x, b=i.y+.5-y
    if (i.type==='rotary_relay' || i.type==='phase_barrier' || i.type==='oneway_gate') {
      // Debounce until a new contact changes the outgoing ray.
      if (i.id===ball.last) continue
      if (i.type==='phase_barrier' && !activeBarrier(i,state.tick)) continue
      const angle = i.type==='rotary_relay' ? (i.angle ?? 0)*RAD+Math.PI/2 : direction(i.orientation)
      const nx=Math.cos(angle), ny=-Math.sin(angle), dot=nx*dx+ny*dy
      if (Math.abs(dot)<1e-12) continue
      const t=(a*nx+b*ny)/dot
      // Another branch may have arrived at a different plane at this same instant.
      if (t>=-1e-9 && t<=hit.t && Math.abs((a-dx*t)*ny-(b-dy*t)*nx)<=.5)
        hit={t:Math.max(t,0),item:i,nx,ny,pass:dot>0}
      continue
    }
    const proj=a*dx+b*dy, cross=a*dy-b*dx
    const disc=RADIUS*RADIUS-cross*cross
    if (disc<0 || proj<=0) continue
    const t=proj-Math.sqrt(disc)
    if (t < -1e-9 || t>hit.t) continue
    if (i.type==='spore_pad' && ball.last===i.id && t<1e-9) continue
    hit={t:Math.max(t,0),item:i,nx:(dx*t-a)/RADIUS,ny:(dy*t-b)/RADIUS}
  }
  return hit
}

function projectile(id,x,y,dx,dy,start,shard=false) {
  return {id,x,y,dx,dy,start,shard,mult:1,pierce:0,bounces:0,used:new Set()}
}

export function simulateShot(state, angleRad, options = {}) {
  if (state.status !== 'playing' || !Number.isFinite(angleRad)) throw Error('Invalid shot')
  const next = { ...state, balls: state.balls-1, prisms: [...state.prisms] }
  const segments = [], events = []
  let ball=projectile(0,cannonX,cannonY,Math.cos(angleRad),-Math.sin(angleRad),0)
  if (options.superBall) { ball.free=true; ball.mult=3 }
  const live=[ball]
  let distance=0, serial=0, cornerGrazing=false
  let previewEvictPrismId=null, previewGhostPrism=null
  const emit = (type,data) => events.push({type,distance,x:ball.x,y:ball.y,
    mult:ball.mult,ballId:ball.id,...data})
  const remove = item => { next.items = next.items.filter(i => i !== item) }
  const pos = item => ({ id: item.id, x: item.x+.5, y: item.y+.5 })
  const stop = () => live.splice(live.indexOf(ball),1)
  function crack(tile) {
    next.tiles = next.tiles.filter(t => t !== tile)
    emit('BLOCK_CRACK', pos(tile))
  }
  function spores(item) {
    // Shards are short-lived projectiles, independent of the four ball slots.
    const d=item.pattern==='diagonal'?Math.SQRT1_2:0
    const x=d || 1, y=d
    for (const [dx,dy] of [[x,y],[-x,-y],[-y,x],[y,-x]])
      live.push(projectile(++serial,item.x+.5,item.y+.5,dx,dy,distance,true))
    emit('SPORE_BURST',pos(item))
  }
  function split(i,degrees) {
    if (ball.shard || live.filter(b=>!b.shard).length>=MAX_BALLS) return
    const {dx,dy}=ball, c=Math.cos(degrees*RAD), s=Math.sin(degrees*RAD)
    live.push({...ball,id:++serial,dx:dx*c-dy*s,dy:dy*c+dx*s,used:new Set(ball.used)})
    ball.dx=dx*c+dy*s
    ball.dy=dy*c-dx*s
    emit('BALL_SPLIT',{id:i.id,degrees,child:serial})
  }
  function kill(i,blast=false) {
    remove(i)
    emit('MOB_HIT',{...pos(i),blast})
    if (i.trait==='volatile') spores(i)
    if (!blast && i.trait==='splitter') split(i,24)
  }
  function explode(first) {
    const queue=[first]
    remove(first)
    for (const bomb of queue) {
      if (bomb.type==='spore_mine') { spores(bomb); continue }
      emit('BOMB_EXPLODE',pos(bomb))
      const near=i=>Math.hypot(i.x-bomb.x,i.y-bomb.y)<=BLAST
      for (const i of next.items) {
        if (!near(i)) continue
        if (i.type==='bomb' || i.type==='spore_mine') { remove(i); queue.push(i) }
        if (isMob(i)) kill(i,true)
      }
      for (const t of next.tiles) if (t.type==='fragile_block' && near(t)) crack(t)
    }
  }
  function rotate(relay) {
    const angle=((relay.angle ?? 0)+45)%180
    emit('RELAY_TURN',{...pos(relay),angle})
    return {...relay,angle}
  }
  function toggle() {
    next.tick=1-(next.tick ?? 0)
    emit('PHASE_SHIFT',{tick:next.tick})
  }
  function reflect(id,nx,ny) {
    if (ball.shard && ball.bounces>=2) return stop()
    const twice=2*(ball.dx*nx+ball.dy*ny)
    ball.dx-=twice*nx; ball.dy-=twice*ny
    ball.mult++
    emit('BOUNCE',{id,nx,ny})
    if (++ball.bounces===MAX_BOUNCES) return stop()
    // Leave the surface on the outgoing side, including two-sided mirrors.
    const eps=twice>0?-EPS:EPS
    ball.x+=eps*nx; ball.y+=eps*ny
  }
  function contact({item:i,nx,ny,pass}) {
    if (isMob(i)) {
      const a=direction(i.shieldDir)
      const front=i.shieldDir!=null && nx*Math.cos(a)-ny*Math.sin(a)>=Math.cos(70*RAD)-1e-12
      if (!ball.shard && (front || ball.mult<threshold(i))) {
        if (ball.pierce) ball.pierce--
        else {
          emit('SHIELD_BLOCK',pos(i))
          return front ? reflect(i.id,nx,ny) : stop()
        }
      }
      return kill(i)
    }
    switch (i.type) {
      case 'bomb': explode(i); return stop()
      case 'spore_mine': explode(i); return
      case 'energy_orb':
        remove(i); ball.mult++; emit('ORB_BOOST',pos(i)); return
      case 'spore_pad':
        ball.mult+=2; ball.pierce=1; emit('PAD_BOOST',pos(i)); return
      case 'crystal_prism':
        ball.used.add(i.id); split(i,28); return
      case 'oneway_gate':
        if (pass) { ball.mult++; emit('GATE_PASS',pos(i)); return }
        break
      case 'rotary_relay':
        next.items=next.items.map(r=>r===i ? rotate(r) : r)
        break
      case 'clock_gear':
        emit('GEAR_HIT',pos(i))
        toggle()
        next.items=next.items.map(r=>r.type==='rotary_relay'?rotate(r):r)
        break
      case 'anemone_bumper': emit('BUMPER_HIT',pos(i)); break
      case 'phase_barrier': break
      case 'portal_a':
      case 'portal_b': {
        const exit=next.items.find(p=>p.type.startsWith('portal_') && p!==i)
        if (!exit) return stop()
        ball.jumped=true
        emit('PORTAL_JUMP',{...pos(i),toX:exit.x+.5,toY:exit.y+.5})
        ball.x=exit.x+.5; ball.y=exit.y+.5
        return
      }
      default: return stop()
    }
    reflect(i.id,nx,ny)
  }
  function wall({face,corner}) {
    if (!face) return stop()
    if (corner) cornerGrazing=true
    if (face.tile.type==='fragile_block') {
      crack(face.tile)
      if (ball.shard) return
      if (ball.pierce) { ball.pierce--; return }
      return stop()
    }
    if (corner || face.tile.type==='obsidian') return stop()
    const {id,nx,ny,cx,cy}=face
    if (!ball.shard && !face.ice && !next.prisms.some(p=>p.id===id)) {
      if (!ball.free) {
        if (next.prisms.length===state.fifoLimit) {
          const old=next.prisms.shift()
          previewEvictPrismId=old.id
          emit('PRISM_EVICTED',old)
        }
        previewGhostPrism={id,x:cx,y:cy,nx,ny,length:face.length}
        next.prisms.push(previewGhostPrism)
        emit('PRISM_PLACED',previewGhostPrism)
        return stop()
      }
      ball.free=false
    }
    reflect(id,nx,ny)
  }

  function advance(b) {
    const {x,y,dx,dy,mult,start,shard,id}=b, length=distance-start
    if (length<=0) return
    b.x+=dx*length; b.y+=dy*length; b.start=distance
    segments.push({x,y,x2:b.x,y2:b.y,mult,distance:start,length,ballId:id,shard})
  }
  emit('SHOT_FIRED',{angleRad})
  // Equal times resolve in spawn order. Only the colliding ray needs a new segment.
  for (let step=0; live.length && step<MAX_STEPS; step++) {
    let hit
    for (const b of live) {
      const candidate=impact(next,b,distance)
      if (!hit || candidate.t<hit.t) { hit=candidate; ball=b }
    }
    distance+=Math.max(0,hit.t)
    advance(ball)
    ball.last=hit.item?.id
    if (hit.item) contact(hit)
    else wall(hit)
  }
  if (live.length) {
    live.forEach(advance)
    emit('STEP_LIMIT')
  }
  // The renderer consumes paths in start-time order, events in impact order.
  if (serial) segments.sort((a,b)=>a.distance-b.distance || a.ballId-b.ballId)
  for (const [index,i] of state.items.entries()) {
    if (i.linkId==null || next.items.includes(i)) continue
    const twin=next.items.find(r=>r.linkId===i.linkId)
    if (twin) {
      const before=state.items.slice(0,index).filter(a=>next.items.some(b=>a.id===b.id)).length
      // remove() already detached this list from the input state.
      next.items.splice(before,0,i)
      emit('LINK_REVIVE',{...pos(i),fromX:twin.x+.5,fromY:twin.y+.5})
    }
  }
  if (next.items.some(i=>i.type==='phase_barrier')) toggle()
  if (!next.items.some(isMob)) { next.status='win'; emit('LEVEL_WIN') }
  else if (!next.balls) { next.status='lose'; emit('LEVEL_LOSE') }
  return {nextState:next,segments,events,distance,previewEvictPrismId,previewGhostPrism,cornerGrazing}
}
