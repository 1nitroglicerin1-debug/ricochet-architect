import assert from 'node:assert/strict'
import { generateWave, fallbackWave, endlessUnlocked, waveHint } from '../src/core/endless.mjs'
import { initialState, simulateShot, exposedFaces, isMob, devices } from '../src/core/sim.mjs'
import { cannonClear, CHAPTERS, MIN_ANGLE, MAX_ANGLE, RAD } from '../src/core/constants.mjs'
import { Platform, readSave } from '../src/sdk/yandex.js'
import { translate } from '../src/ui/i18n.js'

assert.equal(endlessUnlocked({unlockedLevel:3}),false)
assert.equal(endlessUnlocked({unlockedLevel:4}),true)
for(const lang of ['en','tr'])assert.doesNotMatch(JSON.stringify(translate(lang)),/\p{Script=Cyrillic}/u)

function check(level){
  const cells=[...level.tiles,...level.items]
  for(const obj of cells)assert.ok(cannonClear(obj),`cannon-clearance wave ${level.wave} at ${obj.id}`)
  assert.equal(new Set(cells.map(i=>i.id)).size,cells.length)
  assert.ok(cells.every(i=>i.x>=0 && i.x<7 && i.y>=0 && i.y<8))
  assert.ok(level.items.some(isMob))
  for(const kind of ['wall','wedge','bomb'])assert.ok(cells.some(i=>i.type===kind))
  assert.equal(level.chapterId,CHAPTERS[(level.wave-1)%CHAPTERS.length])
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

const times=[], boards=new Set(), biomes=new Set(), mechanics=new Set()
let portals=0, mirrors=0
for(const seed of [0x23456789,0xdeadbeef]){
  for(let wave=1;wave<=50;wave++){
    const start=performance.now()
    const level=generateWave(seed,wave)
    times.push(performance.now()-start)
    assert.deepEqual(generateWave(seed,wave),level)
    check(level)
    biomes.add(level.chapterId)
    for(const i of level.items){
      mechanics.add(i.type)
      if(i.trait)mechanics.add(i.trait)
      if(i.shieldDir)mechanics.add('shield')
      if(i.linkId)mechanics.add('twins')
    }
    boards.add(JSON.stringify([level.tiles,level.items]))
    if(exposedFaces(level.tiles).some(f=>f.ice))mirrors++
    const pair=level.items.filter(i=>i.type.startsWith('portal_'))
    if(pair.length){
      assert.deepEqual(pair.map(p=>p.type),['portal_a','portal_b'])
      portals++
    }
  }
}
console.log('biomes',biomes.size,'mechanics',[...mechanics].join(','),'distinct',boards.size,'portals',portals,'mirrors',mirrors)
assert.equal(biomes.size,8)
for(const name of [...devices,'volatile','splitter','twins','shield'])assert.ok(mechanics.has(name),name)
assert.ok(boards.size>90 && portals>40 && mirrors>70)
const avg=times.reduce((a,b)=>a+b)/times.length,max=Math.max(...times)
assert.ok(max<40,'maximum generation time '+max+' ms')
console.log('PASS 100/100, cannon-clearance=0 violations, corner-grazing=0, distinct='+boards.size,'portals='+portals,'mirrors='+mirrors,
  'avg='+avg.toFixed(3)+'ms','max='+max.toFixed(3)+'ms')
check(fallbackWave(50))
const v2=generateWave(821,5,2)
assert.deepEqual(v2.solution,[107.6,90,66.6])
check(v2)

// Saves predating the eight-biome rotation must replay the original wave.
const legacy={unlockedLevel:32,stars:Array(32).fill(3),playingEndless:true,
  endlessRun:{seed:821,wave:5,shots:[]}}
globalThis.localStorage={getItem:()=>JSON.stringify(legacy)}
const save=readSave()
assert.equal(save.stars.length,64)
assert.equal(save.unlockedLevel,33)
assert.equal(save.endlessRun.generator,1)
assert.equal(generateWave(821,5,save.endlessRun.generator).chapterId,'forest')
assert.equal(generateWave(821,5).chapterId,'sunken')
for(const generator of [2,3]){
  legacy.endlessRun.generator=generator
  assert.equal(readSave().endlessRun.generator,generator)
}
legacy.stars[31]=0
assert.equal(readSave().unlockedLevel,32)
delete globalThis.localStorage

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
const banner=[],pauses=[],events={},timeouts=[]
sdk.sdk={on(key,fn){events[key]=fn},adv:{
  getBannerAdvStatus:async()=>({}),showBannerAdv(){banner.push(true)},hideBannerAdv(){banner.push(false)},
  showFullscreenAdv(){},showRewardedVideo(){}
}}
sdk.onPlatformPause=value=>pauses.push(value)
sdk.bindPlatformEvents(sdk.sdk)
events.game_api_pause()
events.game_api_resume()
assert.deepEqual(pauses,[true,false])
await sdk.showBanner()
await sdk.hideBanner()
assert.deepEqual(banner,[true,false])
const timer=globalThis.setTimeout
try{
  globalThis.setTimeout=(fn,delay)=>{timeouts.push(delay);queueMicrotask(fn)}
  assert.equal(await sdk.fullscreen(),false)
  assert.equal(await sdk.reward(),false)
  assert.deepEqual(timeouts,[45000,90000])
}finally{globalThis.setTimeout=timer}
console.log('PASS fallback, legacy save, unlock, EN/TR, leaderboard, sticky, pause and watchdogs')
