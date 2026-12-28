import { WIDTH, HEIGHT, cannonX, cannonY, EPS, CORNER, RADIUS, BLAST, MAX_BOUNCES } from './constants.mjs?v=12'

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
    if (d < 0 || d > t+1e-10) continue
    const s = (f.x-x-d*dx)*f.ny - (f.y-y-d*dy)*f.nx
    if (s < -1e-10 || s > f.length+1e-10) continue
    t = d
    face = f
    corner = Math.min(s,f.length-s) < CORNER
  }
  return { t, face, corner }
}

function contacts(items, x, y, dx, dy, limit, jumped) {
  const hits = []
  for (const item of items) {
    if (jumped && item.type.startsWith('portal_')) continue
    const a = item.x+.5-x, b = item.y+.5-y
    const proj = a*dx+b*dy, cross = a*dy-b*dx
    const disc = RADIUS*RADIUS-cross*cross
    if (disc < 0) continue
    const h = Math.sqrt(disc), t = Math.max(0,proj-h)
    if (proj+h >= 0 && t <= limit) hits.push({item,t})
  }
  return hits.sort((a,b) => a.t-b.t)
}

export function simulateShot(state, angleRad, options = {}) {
  if (state.status !== 'playing' || !Number.isFinite(angleRad)) throw Error('Invalid shot')
  const next = { ...state, balls: state.balls-1, prisms: [...state.prisms] }
  const segments = [], events = []
  let x = cannonX, y = cannonY, dx = Math.cos(angleRad), dy = -Math.sin(angleRad)
  let free = !!options.superBall, mult = free ? 3 : 1, usedInCurrentShot = false
  let distance = 0, bounces = 0, cornerGrazing = false
  let previewEvictPrismId = null, previewGhostPrism = null
  const emit = (type, data = {}) => events.push({ type, distance, x, y, mult, ...data })
  const remove = item => { next.items = next.items.filter(i => i !== item) }
  const pos = item => ({ id: item.id, x: item.x+.5, y: item.y+.5 })
  function crack(tile) {
    next.tiles = next.tiles.filter(t => t !== tile)
    emit('BLOCK_CRACK', pos(tile))
  }
  function explode(first) {
    const queue = [first]
    remove(first)
    for (const bomb of queue) {
      emit('BOMB_EXPLODE', pos(bomb))
      const near = i => Math.hypot(i.x-bomb.x,i.y-bomb.y) <= BLAST
      for (const i of next.items) {
        if (!near(i)) continue
        if (i.type === 'bomb') { remove(i); queue.push(i) }
        if (isMob(i)) { remove(i); emit('MOB_HIT', { ...pos(i), blast: true }) }
      }
      for (const t of next.tiles) if (t.type === 'fragile_block' && near(t)) crack(t)
    }
  }

  emit('SHOT_FIRED', { angleRad })
  flight: for (;;) {
    const { t, face, corner } = trace(exposedFaces(next.tiles), x, y, dx, dy)
    let last = 0
    function advance(to) {
      const length = to-last
      if (length <= 0) return
      const x2 = x+dx*length, y2 = y+dy*length
      segments.push({ x, y, x2, y2, mult, distance, length })
      x = x2; y = y2; distance += length; last = to
    }
    for (const hit of contacts(next.items,x,y,dx,dy,t,usedInCurrentShot)) {
      const i = hit.item
      advance(hit.t)
      if (isMob(i)) {
        if (mult < threshold(i)) { emit('SHIELD_BLOCK', pos(i)); break flight }
        remove(i)
        emit('MOB_HIT', pos(i))
      } else if (i.type === 'bomb') {
        explode(i)
        break flight
      } else if (i.type === 'energy_orb') {
        remove(i); mult++
        emit('ORB_BOOST', pos(i))
      } else if (i.type.startsWith('portal_')) {
        const exit = next.items.find(p => p.type.startsWith('portal_') && p !== i)
        usedInCurrentShot = true
        emit('PORTAL_JUMP', { ...pos(i), toX: exit.x+.5, toY: exit.y+.5 })
        x = exit.x+.5; y = exit.y+.5
        continue flight
      }
    }
    advance(t)
    if (!face) break
    cornerGrazing = corner
    if (face.tile.type === 'fragile_block') { crack(face.tile); break }
    if (corner || face.tile.type === 'obsidian') break
    const { id, nx, ny, cx, cy } = face
    if (!face.ice && !next.prisms.some(p => p.id === id)) {
      if (!free) {
        if (next.prisms.length === state.fifoLimit) {
          const old = next.prisms.shift()
          previewEvictPrismId = old.id
          emit('PRISM_EVICTED', old)
        }
        previewGhostPrism = { id, x: cx, y: cy, nx, ny, length: face.length }
        next.prisms.push(previewGhostPrism)
        emit('PRISM_PLACED', previewGhostPrism)
        break
      }
      free = false
    }
    const twice = 2*(dx*nx+dy*ny)
    dx -= twice*nx; dy -= twice*ny
    mult++
    emit('BOUNCE', { id, nx, ny })
    if (++bounces === MAX_BOUNCES) break
    x += EPS*nx; y += EPS*ny
  }
  if (!next.items.some(isMob)) { next.status = 'win'; emit('LEVEL_WIN') }
  else if (!next.balls) { next.status = 'lose'; emit('LEVEL_LOSE') }
  return { nextState: next, segments, events, previewEvictPrismId, previewGhostPrism, cornerGrazing }
}
