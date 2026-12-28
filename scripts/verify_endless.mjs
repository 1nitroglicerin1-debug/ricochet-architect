import assert from 'node:assert/strict'
import { generateWave, fallbackWave, endlessUnlocked, waveHint } from '../src/core/endless.mjs'
import { initialState, simulateShot, exposedFaces, isMob } from '../src/core/sim.mjs'
import { CHAPTERS, MIN_ANGLE, MAX_ANGLE, RAD } from '../src/core/constants.mjs'
import { Platform } from '../src/sdk/yandex.js'
import { translate } from '../src/ui/i18n.js'

assert.equal(endlessUnlocked({unlockedLevel:3}),false)
assert.equal(endlessUnlocked({unlockedLevel:4}),true)
for(const lang of ['en','tr'])assert.doesNotMatch(JSON.stringify(translate(lang)),/\p{Script=Cyrillic}/u)

function check(level){
  const cells=[...level.tiles,...level.items]
  assert.equal(new Set(cells.map(i=>i.id)).size,cells.length)
  assert.ok(cells.every(i=>i.x>=0 && i.x<7 && i.y>=0 && i.y<8))
  assert.ok(level.items.some(isMob))
  for(const kind of ['wall','wedge','bomb'])assert.ok(cells.some(i=>i.type===kind))
  assert.equal(level.chapterId,CHAPTERS[(level.wave-1)%4])
  assert.equal(level.solution[0],level.hintAngle)
  assert.ok(level.solution.length<level.maxBalls)
  let state=initialState(level)
  for(const angle of level.solution){
    assert.equal(state.status,'playing')
    assert.ok(angle>=MIN_ANGLE && angle<=MAX_ANGLE)
    assert.ok(waveHint(state)!==null)
    const result=simulateShot(state,angle*RAD)
    for(let d=-6;d<=6;d++){
      const probe=simulateShot(state,(angle+d/10)*RAD)
      assert.ok(!probe.cornerGrazing)
      assert.deepEqual(probe.nextState,result.nextState)
    }
    state=result.nextState
  }
  assert.equal(state.status,'win')
  assert.ok(!state.items.some(isMob))
}

const times=[], boards=new Set()
let portals=0, mirrors=0
for(const seed of [0x23456789,0xdeadbeef]){
  for(let wave=1;wave<=50;wave++){
    const start=performance.now()
    const level=generateWave(seed,wave)
    times.push(performance.now()-start)
    assert.deepEqual(generateWave(seed,wave),level)
    check(level)
    boards.add(JSON.stringify([level.tiles,level.items]))
    if(exposedFaces(level.tiles).some(f=>f.ice))mirrors++
    const pair=level.items.filter(i=>i.type.startsWith('portal_'))
    if(pair.length){
      assert.deepEqual(pair.map(p=>p.type),['portal_a','portal_b'])
      portals++
    }
  }
}
assert.ok(boards.size>90 && portals>40 && mirrors>70)
const avg=times.reduce((a,b)=>a+b)/times.length,max=Math.max(...times)
console.log('PASS 100/100, corner-grazing=0, distinct='+boards.size,'portals='+portals,'mirrors='+mirrors,
  'avg='+avg.toFixed(3)+'ms','max='+max.toFixed(3)+'ms')
assert.ok(max<40)
check(fallbackWave(50))

const sdk=new Platform()
assert.equal(await sdk.submitEndless(1),false)
const calls=[]
sdk.sdk={getPlayer:async()=>({isAuthorized:()=>false}),
  leaderboards:{setScore:(...args)=>calls.push(args)}}
assert.equal(await sdk.submitEndless(1),false)
sdk.sdk.getPlayer=async()=>({isAuthorized:()=>true})
assert.equal(await sdk.submitEndless(2),true)
sdk.sdk.leaderboards.setScore=async()=>{throw Error('offline')}
assert.equal(await sdk.submitEndless(3),false)
assert.deepEqual(calls,[['endless',2]])
console.log('PASS fallback, unlock, EN/TR, leaderboard authorization and errors')
