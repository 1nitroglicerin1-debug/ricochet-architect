import assert from 'node:assert/strict'
import { generateDaily } from '../src/core/daily.mjs'
import { initialState, simulateShot, devices } from '../src/core/sim.mjs'
import { RAD, CHAPTERS, MIN_ANGLE, MAX_ANGLE, cannonClear } from '../src/core/constants.mjs'
import { waveHint } from '../src/core/endless.mjs'

const times=[],biomes=new Set(),mechanics=new Set(),boards=new Set()
for(let day=0;day<60;day++){
  const date=new Date(Date.UTC(2028,0,1+day)).toISOString().slice(0,10)
  const start=performance.now()
  const l=generateDaily(date)
  times.push(performance.now()-start)
  assert.deepEqual(l,generateDaily(date))
  assert.equal(l.dailyDate,date)
  assert.equal(l.chapterId,CHAPTERS[day%8])
  biomes.add(l.chapterId)
  boards.add(JSON.stringify([l.tiles,l.items]))
  for(const i of [...l.tiles,...l.items]){
    assert.ok(cannonClear(i),date+' cannon-clearance '+i.id)
    if(devices.includes(i.type))mechanics.add(i.type)
    if(i.trait)mechanics.add(i.trait)
    if(i.linkId)mechanics.add('twins')
  }
  assert.ok(l.par>=3 && l.par<l.maxBalls)
  let state=initialState(l)
  for(const angle of l.solution){
    assert.equal(waveHint(state),angle)
    const result=simulateShot(state,angle*RAD)
    for(let d=-6;d<=6;d++){
      const a=(Math.round(angle*10)+d)/10
      assert.ok(a>=MIN_ANGLE && a<=MAX_ANGLE)
      const probe=simulateShot(state,a*RAD)
      assert.ok(!probe.cornerGrazing && !probe.events.some(e=>e.type==='STEP_LIMIT'),date+' '+a)
      assert.deepEqual(probe.nextState,result.nextState,date+' '+a)
    }
    state=result.nextState
  }
  assert.equal(state.status,'win')
}
assert.equal(biomes.size,8)
assert.ok(mechanics.size>=6)
const max=Math.max(...times), avg=times.reduce((a,b)=>a+b)/times.length
assert.ok(max<40,'generation '+max+'ms')
console.log('PASS 60/60, ±0.6°, corner-grazing=0, cannon-clearance=0 violations, biomes=8, distinct='+boards.size,
  'avg='+avg.toFixed(3)+'ms','max='+max.toFixed(3)+'ms',[...mechanics].join(','))
