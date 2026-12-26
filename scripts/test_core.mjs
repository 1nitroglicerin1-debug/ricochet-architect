import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { initialState, simulateShot, exposedFaces } from '../src/core/sim.mjs'
import { MAX_BOUNCES, EPS, RAD, cannonX, cannonY } from '../src/core/constants.mjs'
import { parse, levels } from '../src/core/levels.mjs'
import { Effects } from '../src/render/effects.js'
import { manifest, assetVersion, projectile } from '../src/render/assets.js'

const state = layout => initialState({...parse(layout), fifoLimit:2,maxBalls:8})
const run = (layout,angle=90,options) => simulateShot(state(layout),angle*RAD,options)
const tags = shot => shot.events.map(e=>e.type)
const has = (shot,tag) => tags(shot).includes(tag)
const near = (a,b) => assert.ok(Math.abs(a-b)<1e-8,a+' != '+b)
function blocked(shot){
  assert.equal(shot.previewGhostPrism,null)
  assert.equal(shot.previewEvictPrismId,null)
  assert.ok(!has(shot,'PRISM_PLACED'))
}

test('standalone pure core and exact asset whitelist',()=>{
  const root=new URL('../src/core/',import.meta.url)
  for(const name of readdirSync(root))assert.doesNotMatch(readFileSync(new URL(name,root),'utf8'),/\b(document|window|Canvas|Math\.random)\b/)
  assert.equal(manifest.length,68)
  assert.equal(new Set(manifest).size,68)
  assert.ok(manifest.every(s=>s.endsWith('.webp')))
  const index=new URL('../assets/manifest.json',import.meta.url)
  assert.deepEqual(JSON.parse(readFileSync(index,'utf8')),{version:assetVersion,files:manifest})
  for(const id of ['forest','lava','glacier','desert']){
    assert.ok(manifest.includes('ui/'+projectile(id)+'.webp'))
    assert.ok(manifest.includes('bg/bg_'+id+'.webp'))
    assert.ok(manifest.includes('bg/bg_'+id+'_mobile.webp'))
  }
})
test('repeatable, immutable input and analytic reflection on a vertical wall',()=>{
  const s=initialState(levels[0]),copy=structuredClone(s)
  const first=simulateShot(s,63*RAD)
  assert.deepEqual(first,simulateShot(s,63*RAD))
  assert.deepEqual(s,copy)
  assert.equal(first.previewGhostPrism.id,'56:L')
  near(first.previewGhostPrism.length,1)
  near(first.previewGhostPrism.y,6.5)
  const shot=simulateShot(first.nextState,63*RAD)
  const [a,b]=shot.segments
  near((a.x2-a.x)/a.length,-(b.x2-b.x)/b.length)
  near((a.y2-a.y)/a.length,(b.y2-b.y)/b.length)
  near(b.x,a.x2-EPS)
  assert.equal(b.mult,2)
  assert.equal(shot.nextState.status,'win')
})
test('horizontal surface, shared faces, real diagonal normals in all orientations',()=>{
  const s=run('w33B 101')
  near(s.segments[1].y,4+EPS)
  assert.equal(s.segments[1].y2,10)
  assert.equal(exposedFaces(parse('w33 w34').tiles).length,6)
  for(const type of ['TL','TR','BR','BL']){
    const face=exposedFaces(parse(type+'33D').tiles).find(f=>f.ice)
    near(Math.abs(face.nx),Math.SQRT1_2);near(Math.abs(face.ny),Math.SQRT1_2)
  }
  for(const type of ['TL','TR']){
    const one=run(type+'34 101')
    near(one.previewGhostPrism.length,Math.SQRT2)
    const two=simulateShot(one.nextState,90*RAD)
    const b=two.segments[1]
    near(b.y2,b.y)
    near(b.x2,type==='TL'?7:0)
    assert.equal(b.mult,2)
  }
})
test('FIFO is ordered and only full slots evict',()=>{
  const s=state('w16 w56 w33 101')
  const a=simulateShot(s,62*RAD),b=simulateShot(a.nextState,118*RAD),d=simulateShot(b.nextState,90*RAD)
  assert.equal(b.previewEvictPrismId,null)
  assert.equal(d.previewEvictPrismId,a.previewGhostPrism.id)
  assert.deepEqual(d.nextState.prisms.map(p=>p.id),['16:R','33:B'])
  assert.deepEqual(tags(d),['SHOT_FIRED','PRISM_EVICTED','PRISM_PLACED'])
})
test('piercing kills by t regardless of storage order, then plants',()=>{
  const shot=run('132 136 w31 134')
  assert.deepEqual(shot.events.filter(e=>e.type==='MOB_HIT').map(e=>e.id),['36','34','32'])
  assert.equal(shot.previewGhostPrism.id,'31:B')
  assert.equal(tags(shot).at(-1),'LEVEL_WIN')
})
test('shields stop too weak beams, ×2 and ×3 are pierced at threshold',()=>{
  for(const layout of ['235 w33','335 w33','335 e36 w33']){
    const shot=run(layout)
    blocked(shot)
    assert.equal(tags(shot).at(-1),'SHIELD_BLOCK')
  }
  for(const layout of ['235 e36 w33','335 e36 e37 w33']){
    const shot=run(layout)
    assert.equal(shot.nextState.items.length,0)
    assert.ok(has(shot,'PRISM_PLACED'))
    assert.ok(!has(shot,'BOUNCE'))
  }
})
test('orb consumed even before blocked shield, fragile clears passage next turn',()=>{
  const one=run('e37 335 w33')
  assert.deepEqual(one.nextState.items.map(i=>i.type),['mob_3'])
  const shot=run('f36 134 w31')
  blocked(shot)
  assert.ok(has(shot,'BLOCK_CRACK'))
  assert.equal(simulateShot(shot.nextState,90*RAD).nextState.status,'win')
})
test('obsidian, outer boundary and grazing corner absorb even super shots',()=>{
  for(const superBall of [false,true]){
    blocked(run('o35 101',90,{superBall}))
    blocked(run('101',90,{superBall}))
    const shot=simulateShot(state('w35 101'),Math.atan2(cannonY-6,4-cannonX),{superBall})
    assert.ok(shot.cornerGrazing);blocked(shot)
    assert.ok(!has(shot,'BOUNCE'))
  }
})
test('chain blast ignores shields, preserves stone, prisms and distant targets',()=>{
  const s=state('x36 x45 x54 363 225 f55 f25 w16 101')
  const armed=simulateShot(s,118*RAD).nextState
  const shot=simulateShot(armed,90*RAD)
  blocked(shot)
  assert.equal(tags(shot).filter(t=>t==='BOMB_EXPLODE').length,3)
  assert.deepEqual(shot.nextState.items.map(i=>i.id),['01'])
  assert.deepEqual(shot.nextState.tiles.map(i=>i.id),['16'])
  assert.deepEqual(shot.nextState.prisms,armed.prisms)
})
test('permanent mirror uses no slots and bounce ceiling stops closed path',()=>{
  const s=run('w36B w39T 101')
  assert.equal(tags(s).filter(t=>t==='BOUNCE').length,MAX_BOUNCES)
  assert.equal(s.nextState.prisms.length,0)
  blocked(s)
})
test('portals preserve direction and multiplier, only once even on return',()=>{
  for(const layout of ['a35 b37','b35 a37']){
    const s=run(layout+' e38 w34B w39T 101')
    assert.equal(tags(s).filter(t=>t==='PORTAL_JUMP').length,1)
    const after=s.segments.find(seg=>seg.y===5.5)
    assert.equal(after.mult,2)
    near(after.x2,after.x)
    assert.equal(tags(s).filter(t=>t==='BOUNCE').length,MAX_BOUNCES)
    assert.equal(tags(s).filter(t=>t==='ORB_BOOST').length,1)
  }
})
test('super ×3 pierces, reflects once for free, then plants normally',()=>{
  const shot=run('336 TL34 w54',90,{superBall:true})
  assert.deepEqual(tags(shot),['SHOT_FIRED','MOB_HIT','BOUNCE','PRISM_PLACED','LEVEL_WIN'])
  assert.equal(shot.events[1].mult,3)
  assert.equal(shot.events[2].mult,4)
  assert.equal(shot.previewGhostPrism.id,'54:L')
})
test('last shot resolves win before loss',()=>{
  for(const [layout,end] of [['135','LEVEL_WIN'],['235','LEVEL_LOSE']]){
    const shot=simulateShot({...state(layout),balls:1},90*RAD)
    assert.equal(tags(shot).at(-1),end)
  }
})

test('chain VFX stay bounded, freeze on pause and return the camera to zero',()=>{
  const fx=new Effects()
  assert.equal(fx.active,false)
  for(let n=0;n<40;n++){
    fx.emit({type:'BOMB_EXPLODE',x:n,y:3})
    fx.emit({type:'BLOCK_CRACK',x:n,y:2})
  }
  assert.equal(fx.blasts.length,3)
  assert.equal(fx.active,true)
  assert.equal(fx.sparks.length,48)
  assert.equal(fx.blasts[0].puffs.length,12)
  assert.equal(fx.blasts[0].rays.length,15)
  near(Math.hypot(...fx.offset()),5)
  fx.advance(1)
  near(fx.blasts[0].age,.05)
  const frozen=structuredClone(fx)
  fx.advance(0)
  assert.deepEqual(structuredClone(fx),frozen)
  for(let i=0;i<3;i++)fx.advance(.05)
  assert.deepEqual(fx.offset(),[0,0])
  for(let i=0;i<14;i++)fx.advance(.05)
  assert.deepEqual(fx.blasts,[])
  assert.deepEqual(fx.sparks,[])
  assert.equal(fx.active,false)
  fx.emit({type:'BOMB_EXPLODE',x:3,y:3})
  fx.clear()
  assert.deepEqual(fx.offset(),[0,0])
})
