import assert from 'node:assert/strict'
import { levels } from '../src/core/levels.mjs'
import { initialState, simulateShot, exposedFaces, isMob, polygon } from '../src/core/sim.mjs'
import { waveHint } from '../src/core/endless.mjs'
import { solve } from '../src/core/solver.mjs'
import { cannonClear, RAD, CHAPTERS, MIN_ANGLE, MAX_ANGLE, BLAST, WIDTH, HEIGHT } from '../src/core/constants.mjs'

// Give the player every reflection, all orbs and a clear board. A miss in
// this relaxed model rules out a shortcut even after blocks have been broken.
// Count physical bounces before contact, independently of the damage multiplier.
function requiredBounces(start) {
  const tiles=start.tiles.filter(t=>t.type!=='fragile_block')
  const prisms=exposedFaces(tiles)
  const bombs=start.items.filter(i=>i.type==='bomb')
  const items=start.items.filter(i=>!isMob(i) && i.type!=='bomb')
  let required=0
  for(const mob of start.items.filter(isMob)){
    const probe={...start,tiles,prisms,items:[...items,mob]}
    let shortest=Infinity
    for(let k=MIN_ANGLE*10;k<=MAX_ANGLE*10;k++){
      let bounces=0
      for(const event of simulateShot(probe,k/10*RAD).events){
        if(event.type==='BOUNCE')bounces++
        if(event.type==='MOB_HIT')shortest=Math.min(shortest,bounces)
      }
    }
    if(start.id>8)assert.ok(shortest>0,'direct kill '+start.id+' at '+mob.id)
    if(bombs.some(b=>Math.hypot(mob.x-b.x,mob.y-b.y)<=BLAST))continue
    required=Math.max(required,shortest)
  }
  return required
}

const minimum=[1,1,2,2,2,2,2,2, 2,2,2,2,2,3,3,3,
               2,2,2,2,3,3,3,3, 3,3,3,3,3,3,4,4]
assert.equal(levels.length,64)
for(const l of levels)for(const obj of [...l.items,...l.tiles])
  assert.ok(cannonClear(obj),`cannon-clearance level ${l.id} at ${obj.id} (${obj.type})`)
let min = Infinity, max = 0, allMax = 0
for (const l of levels.slice(0,32)) {
  const {id} = l
  assert.equal(l.chapterId,CHAPTERS[Math.floor((id-1)/8)])
  assert.equal(l.maxBalls,l.par+2)
  assert.ok([2,3].includes(l.fifoLimit))
  const objects = [...l.items,...l.tiles]
  assert.equal(new Set(objects.map(i=>i.id)).size,objects.length)
  assert.ok(objects.every(i=>i.x<7 && i.y<9))
  const count = t => objects.filter(i=>i.type===t).length
  assert.ok(count('fragile_block')<=2)
  assert.equal(count('portal_a'),Number(id>24))
  assert.equal(count('portal_b'),count('portal_a'))
  for (const tile of l.tiles.filter(t=>t.ice_mirror))
    assert.ok(exposedFaces(l.tiles).some(f=>f.tile===tile && f.ice),id+' hidden mirror')
  const faces=exposedFaces(l.tiles)
  const slots=faces.filter(f=>!f.ice && ['wall','wedge'].includes(f.tile.type) &&
    f.cx>0 && f.cx<WIDTH && f.cy>0 && f.cy<HEIGHT)
  assert.ok(new Set(slots.map(f=>f.tile)).size>=l.fifoLimit+4,'decoy walls '+id)
  const isolated=l.tiles.filter(t=>faces.filter(f=>f.tile===t).length===polygon(t).length)
  assert.ok(isolated.length*4<=l.tiles.length,'isolated blocks '+id)
  const start = initialState(l), path = solve(start)
  const choices=new Set()
  for(let k=MIN_ANGLE*10;k<=MAX_ANGLE*10;k++){
    const shot=simulateShot(start,k/10*RAD)
    if(shot.previewGhostPrism)choices.add(shot.previewGhostPrism.id)
    assert.notEqual(shot.nextState.status,'win','one-shot win '+id)
  }
  assert.ok(choices.size>l.fifoLimit,'first-shot choices '+id)
  assert.equal(path?.length,l.par,'par '+id)
  assert.equal(path[0].angle,l.hintAngle,'hint '+id)
  let state=start, longest=0
  for (const step of path) {
    assert.ok(step.width>=4)
    min=Math.min(min,step.width)
    const result=simulateShot(state,step.angle*RAD)
    assert.ok(!result.cornerGrazing)
    let bounces=0
    for(const event of result.events){
      if(event.type==='BOUNCE')bounces++
      if(event.type==='MOB_HIT' && !event.blast)longest=Math.max(longest,bounces)
    }
    for (let k=step.minAngle*10; k<=step.maxAngle*10; k++) {
      const probe = simulateShot(state,k/10*RAD)
      assert.ok(!probe.cornerGrazing)
      assert.deepEqual(probe.nextState,result.nextState)
    }
    state=result.nextState
  }
  assert.equal(state.status,'win')
  const required=requiredBounces(start)
  assert.equal(required,minimum[id-1],'ricochets '+id)
  assert.ok(required<=longest && longest<=(id<=30?3:4),'route '+id)
  let wins=0, seed=0x65fe02+id
  for(let j=0;j<300;j++) {
    let s=start
    while(s.status==='playing') {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      s=simulateShot(s,(12+156*seed/4294967296)*RAD).nextState
    }
    if(s.status==='win') wins++
  }
  console.log(id, 'par',l.par, 'minBounces',required,'window',Math.min(...path.map(s=>s.width)), 'random',wins+'/300')
  allMax=Math.max(allMax,wins)
  if(id>2) {
    max=Math.max(max,wins)
    assert.ok(wins<15,'random '+id)
  }
}
console.log('PASS 32/32, corner-grazing=0, min',min,'max random 3–32',max+'/300, overall',allMax+'/300')

// Search independently of stored hints. Sweep the entire interval, including
// the two endpoints, comparing complete states (relay angle, FIFO and phase).
for(const l of levels.slice(32)){
  const {id,solution,par}=l
  const cells=[...l.tiles,...l.items]
  assert.equal(new Set(cells.map(i=>i.id)).size,cells.length,'duplicate cell '+id)
  assert.ok(cells.every(i=>i.x<WIDTH && i.y<HEIGHT-1))
  assert.equal(l.chapterId,CHAPTERS[Math.floor((id-1)/8)])
  assert.equal(l.maxBalls,par+2)
  assert.equal(solution.length,par)
  assert.equal(l.hintAngle,solution[0])
  let state=initialState(l)
  const path=solve(state,{maxDepth:par})
  assert.deepEqual(path?.map(step=>step.angle),solution,'solver route '+id)
  for(const angle of solution){
    assert.equal(waveHint(state),angle,`hint ${id}`)
    const shot=simulateShot(state,angle*RAD)
    for(let d=-6;d<=6;d++){
      const a=(Math.round(angle*10)+d)/10
      assert.ok(a>=MIN_ANGLE && a<=MAX_ANGLE)
      const probe=simulateShot(state,a*RAD)
      assert.ok(!probe.cornerGrazing && !probe.events.some(e=>e.type==='STEP_LIMIT'),id+' at '+a)
      assert.deepEqual(probe.nextState,shot.nextState,id+' at '+a)
    }
    state=shot.nextState
  }
  assert.equal(state.status,'win')
  assert.equal(state.balls,2)
  console.log(id,'par',par,'angles',solution.join(', '),'window',Math.min(...path.map(s=>s.width)))
}
console.log('PASS 64/64, cannon-clearance=0 violations, corner-grazing=0, expansion tolerance ±0.6°')
