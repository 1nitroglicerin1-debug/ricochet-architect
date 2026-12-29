import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { initialState, simulateShot, exposedFaces } from '../src/core/sim.mjs'
import { MAX_BOUNCES, EPS, RAD, cannonX, cannonY, cannonClear } from '../src/core/constants.mjs'
import { stateKey } from '../src/core/solver.mjs'
import { parse, levels } from '../src/core/levels.mjs'
import { dailySeed, generateDaily, completeDaily, currentStreak } from '../src/core/daily.mjs'
import { styles, styleUnlocked } from '../src/core/styles.mjs'
import { readSave } from '../src/sdk/yandex.js'
import { Playback } from '../src/render/playback.js'
import { Sound } from '../src/audio/sound.js'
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
  assert.equal(manifest.length,112)
  assert.equal(new Set(manifest).size,112)
  assert.ok(manifest.every(s=>s.endsWith('.webp')))
  const index=new URL('../assets/manifest.json',import.meta.url)
  assert.deepEqual(JSON.parse(readFileSync(index,'utf8')),{version:assetVersion,files:manifest})
  for(const id of ['forest','lava','glacier','desert','sunken','mushroom','crystal','clockwork']){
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

const item=(type,x,y,extra={})=>({id:String(x)+y,type,x,y,...extra})
const arena=(items,tiles=[])=>initialState({items,tiles,maxBalls:5,fifoLimit:3})
function shoot(items,tiles=[],angle=90){
  const before=arena(items,tiles), copy=structuredClone(before)
  const shot=simulateShot(before,angle*RAD)
  assert.deepEqual(before,copy)
  assert.deepEqual(shot,simulateShot(copy,angle*RAD))
  assert.ok(shot.events.every((e,n,a)=>!n || a[n-1].distance<=e.distance))
  near(shot.distance,Math.max(...shot.segments.map(s=>s.distance+s.length)))
  assert.ok(!has(shot,'STEP_LIMIT'))
  return shot
}
const events=(shot,type)=>shot.events.filter(e=>e.type===type)
const mob=(x,y,extra={})=>item('mob_1',x,y,extra)
const device=(type,extra={})=>item(type,3,6,extra)
const vector=s=>[(s.x2-s.x)/s.length,(s.y2-s.y)/s.length]

test('140 degree shield uses the contact normal, including numeric directions',()=>{
  for(const shieldDir of ['S',-Math.PI/2,-20*RAD]){
    const s=shoot([mob(3,5,{shieldDir})])
    assert.equal(s.nextState.items.length,1)
    assert.ok(has(s,'SHIELD_BLOCK'))
    assert.equal(s.segments[1].mult,2)
    near(vector(s.segments[1])[1],1)
  }
  for(const shieldDir of ['N','W','E',-19*RAD])
    assert.equal(shoot([mob(3,5,{shieldDir})]).nextState.status,'win')
})

test('volatile emits four cardinal shards on contact or blast, optional diagonal pattern',()=>{
  for(const cause of [[],[device('bomb')]]){
    const s=shoot([...cause,mob(3,5,{trait:'volatile'}),mob(0,5),item('mob_3',6,5)])
    assert.equal(s.segments.filter(z=>z.shard && z.distance===events(s,'SPORE_BURST')[0].distance).length,4)
    assert.equal(s.nextState.status,'win')
  }
  const s=shoot([mob(3,5,{trait:'volatile',pattern:'diagonal'}),mob(5,3),mob(1,7)])
  assert.equal(s.nextState.status,'win')
  for(const z of s.segments.filter(z=>z.shard))near(Math.abs(vector(z)[0]),Math.SQRT1_2)
})

test('mine chains across fragile block, shards bounce twice and cannot place mirrors',()=>{
  const s=shoot([device('spore_mine'),item('spore_mine',5,6),mob(5,1)],
    [item('fragile_block',4,6),item('wall',0,6),item('wall',6,6)])
  assert.equal(events(s,'SPORE_BURST').length,2)
  assert.equal(s.nextState.status,'win')
  assert.ok(has(s,'BLOCK_CRACK'))
  assert.ok(!has(s,'PRISM_PLACED'))
  const bounces=events(s,'BOUNCE').map(e=>e.ballId)
  assert.ok(bounces.length>0)
  assert.ok(bounces.every(id=>bounces.filter(other=>other===id).length===2))
  const bomb=shoot([device('bomb'),item('spore_mine',4,6),mob(4,1)])
  assert.equal(bomb.nextState.status,'win')
})

test('echo mob and crystal split symmetrically at contact, both branches fly together',()=>{
  for(const [target,angle] of [[mob(3,6,{trait:'splitter'}),24],[device('crystal_prism'),28]]){
    const s=shoot([target,mob(2,5),mob(4,5)])
    const [split]=events(s,'BALL_SPLIT')
    assert.equal(split.degrees,angle)
    const children=s.segments.filter(z=>z.distance===split.distance)
    assert.equal(children.length,2)
    near(vector(children[0])[0],-Math.sin(angle*RAD))
    near(vector(children[1])[0],Math.sin(angle*RAD))
    assert.ok(children.every(z=>z.mult===1))
  }
})

test('nested splits cap concurrent balls at four and preserve prism cooldown on return',()=>{
  const splitter=(x,y)=>mob(x,y,{trait:'splitter'})
  const s=shoot([device('crystal_prism'),splitter(2,5),splitter(4,5),splitter(2,3),splitter(4,3)])
  assert.equal(events(s,'BALL_SPLIT').length,3)
  assert.equal(new Set(s.segments.map(z=>z.ballId)).size,4)
  assert.equal(s.nextState.status,'win')
  const loop=shoot([device('crystal_prism'),item('anemone_bumper',2,5),item('anemone_bumper',4,5)])
  assert.equal(events(loop,'BALL_SPLIT').length,1)
  assert.equal(events(loop,'BOUNCE').length,2)
})

test('linked twins revive only at end of shot, including on last ball',()=>{
  const twin=(x,y)=>mob(x,y,{linkId:'A'})
  const s=shoot([twin(3,5),twin(1,5)])
  assert.deepEqual(s.nextState.items,[twin(3,5),twin(1,5)])
  near(events(s,'LINK_REVIVE')[0].distance,s.distance)
  assert.equal(shoot([twin(3,5),twin(3,2)]).nextState.status,'win')
  assert.equal(simulateShot({...s.nextState,balls:1},90*RAD).nextState.status,'lose')
})

test('one-way gate gives +1 along the arrow, reverse and phase use a plane',()=>{
  const pass=shoot([device('oneway_gate',{orientation:'N'}),item('mob_2',3,4)])
  assert.equal(pass.nextState.status,'win')
  assert.equal(events(pass,'GATE_PASS')[0].mult,2)
  const back=shoot([device('oneway_gate',{orientation:'S'})])
  near(back.segments[0].y2,6.5)
  near(back.segments[1].y2,10)
  assert.ok(!has(back,'GATE_PASS'))
})

test('anemone reflects radially at grazing incidence',()=>{
  const s=shoot([device('anemone_bumper')],[],86)
  const [a,b]=s.segments
  const nx=(a.x2-3.5)/.36, ny=(a.y2-6.5)/.36
  const [dx,dy]=vector(a)
  near(vector(b)[0],dx-2*(nx*dx+ny*dy)*nx)
  assert.equal(b.mult,2)
  assert.ok(has(s,'BUMPER_HIT'))
})

test('pad charges once per pass and consumes exactly one pierce',()=>{
  const pad=device('spore_pad'), shield=y=>mob(3,y,{shieldDir:'S'})
  const s=shoot([pad,shield(4),shield(2)])
  assert.equal(events(s,'PAD_BOOST')[0].mult,3)
  assert.deepEqual(events(s,'MOB_HIT').map(e=>e.id),['34'])
  assert.equal(events(s,'PAD_BOOST').length,2)
  const f=shoot([pad,shield(2)],[item('fragile_block',3,4)])
  assert.ok(has(f,'BLOCK_CRACK') && has(f,'SHIELD_BLOCK'))
  assert.equal(events(f,'MOB_HIT').length,0)
})

test('phase parity persists between shots and changes solver state',()=>{
  for(const phase of [0,1]){
    const a=arena([device('phase_barrier',{phase}),mob(0,0)])
    const b=simulateShot(a,90*RAD),c=simulateShot(b.nextState,90*RAD)
    assert.equal(has(b,'BOUNCE'),phase===0)
    assert.equal(has(c,'BOUNCE'),phase===1)
    assert.notEqual(stateKey(a),stateKey(b.nextState))
  }
})

test('relay rotates 45 degrees per real arrival, persists and wraps',()=>{
  const relay=device('rotary_relay',{angle:0})
  const s=shoot([relay,mob(0,0)])
  assert.equal(s.nextState.items[0].angle,45)
  const t=simulateShot(s.nextState,90*RAD)
  near(vector(t.segments[1])[0],1)
  assert.equal(t.nextState.items[0].angle,90)
  const again=shoot([relay,mob(0,0)],[item('wall',3,9,{ice_mirror:'T'})])
  assert.equal(events(again,'RELAY_TURN').length,2)
  assert.equal(shoot([{...relay,angle:135}]).nextState.items[0].angle,0)
})

test('gear toggles all barriers before return and rotates every relay',()=>{
  const s=shoot([device('clock_gear'),item('phase_barrier',3,7,{phase:1}),
    item('phase_barrier',0,4,{phase:0}),item('rotary_relay',1,5,{angle:135}),
    item('rotary_relay',5,5,{angle:45})])
  const turns=events(s,'RELAY_TURN')
  assert.deepEqual(turns.slice(0,2).map(e=>e.angle),[0,90])
  assert.deepEqual(events(s,'BOUNCE').slice(0,2).map(e=>e.id),['36','37'])
  assert.equal(events(s,'BOUNCE')[0].mult,2)
  assert.equal(events(s,'PHASE_SHIFT').length,events(s,'GEAR_HIT').length+1)
})

test('simultaneous branches cannot skip their second plane, earlier gear reroutes later branch',()=>{
  const gates=[1,5].map(x=>item('oneway_gate',x,3,{orientation:'N'}))
  const s=shoot([device('crystal_prism'),...gates])
  assert.equal(events(s,'GATE_PASS').length,2)
  near(...events(s,'GATE_PASS').map(e=>e.distance))
  const barrier=item('phase_barrier',5,3,{phase:1})
  const t=shoot([device('crystal_prism'),item('clock_gear',2,5),barrier])
  assert.deepEqual(events(t,'BOUNCE').slice(0,2).map(e=>e.id),['25','53'])
  assert.equal(t.nextState.tick,0)
})

test('split cooldown survives a direct return on both branches',()=>{
  const dx=Math.sin(28*RAD),dy=Math.cos(28*RAD)
  const bumpers=[-1,1].map(side=>item('anemone_bumper',3+side*dx*2,6+.36-dy*2))
  const s=shoot([device('crystal_prism'),...bumpers])
  assert.equal(events(s,'BALL_SPLIT').length,1)
  const returning=s.segments.filter(z=>z.y2>z.y)
  assert.equal(returning.length,2)
  for(const z of returning)near(z.x+(6.86-z.y)*(z.x2-z.x)/(z.y2-z.y),3.5)
})

test('cannon exclusion checks centres, corridor boundaries and the original level 35 badge',()=>{
  assert.equal(cannonClear(item('bomb',3,7.12)),false)
  assert.equal(cannonClear(item('oneway_gate',4.25,7.16)),false)
  assert.equal(cannonClear(item('oneway_gate',4.25,7.15)),true)
  assert.equal(cannonClear(item('mob_2',3,7)),false)
  assert.equal(cannonClear(item('mob_3',2,7)),true)
  assert.ok(levels[34].items.every(cannonClear))
})

test('hit-stop groups simultaneous impacts, caps at 120 ms and preserves the shot log',()=>{
  const shot={segments:[],events:[0,0,1,2,3,4,5,6].map(distance=>({distance})),distance:18}
  const copy=structuredClone(shot)
  for(const fps of [20,60,144]){
    const f=new Playback(shot),seen=[]
    const onEvent=e=>{seen.push(e);f.impact()}
    f.advance(0,onEvent)
    assert.equal(seen.length,0)
    f.advance(.025,onEvent)
    near(f.distance,0)
    near(f.stopBudget,.09)
    while(!f.advance(1/fps,onEvent))assert.ok(f.age<1.13)
    assert.ok(f.age>=1.12-1e-8 && f.age<=1.12+1/fps)
    assert.deepEqual(seen,shot.events)
    assert.deepEqual(shot,copy)
  }
})

test('finisher scales only playback for 260 ms, then returns to full speed',()=>{
  const shot=run('136')
  const original=structuredClone(shot)
  const f=new Playback(shot)
  const onEvent=e=>{if(e.type==='MOB_HIT')f.slow=.26}
  const hit=shot.events.find(e=>e.type==='MOB_HIT').distance
  f.advance(hit/18+.26,onEvent)
  near(f.distance,hit+18*.38*.26)
  f.advance(.05,onEvent)
  near(f.distance,hit+18*(.38*.26+.05))
  assert.deepEqual(shot,original)
})

test('bounce tones saturate at ten pentatonic steps and respect mute',()=>{
  const s=new Sound(),hz=[]
  s.play('BOUNCE')
  s.ctx={state:'running'}
  s.tone=f=>hz.push(f)
  s.play('SHOT_FIRED')
  for(const semitone of [0,2,4,7,9,12,14,16,19,21,21]){
    s.play('MOB_HIT')
    hz.length=0
    s.play('BOUNCE')
    near(hz[0],330*2**(semitone/12))
  }
  s.play('SHOT_FIRED')
  hz.length=0
  s.play('BOUNCE',true)
  near(hz[0],330)
  assert.equal(hz.length,4)
  s.mute(true)
  s.play('LEVEL_WIN')
  assert.equal(hz.length,4)
})

test('normal sparks, directional shake and one transient chain banner',()=>{
  const fx=new Effects()
  fx.emit({type:'BOUNCE',x:3,y:4,nx:-1,ny:0},{metal:true})
  assert.equal(fx.sparks.length,7)
  assert.ok(fx.sparks.every(s=>s.dx<0))
  fx.emit({type:'SPORE_BURST',x:3,y:4},{incoming:{x:1,y:4,x2:3,y2:4}})
  assert.deepEqual(fx.offset(),[4,0])
  assert.equal(fx.rings.length,1)
  for(const y of [0,3,4])fx.label({x:0,y},'CHAIN!',true)
  assert.equal(fx.labels.length,1)
  for(let n=0;n<3;n++)fx.advance(.05)
  assert.deepEqual(fx.offset(),[0,0])
  for(let n=0;n<11;n++)fx.advance(.05)
  assert.equal(fx.active,false)
})

test('UTC seed, leap dates and no Endless identity on a daily board',()=>{
  assert.equal(dailySeed('2028-02-29'),20280229)
  assert.throws(()=>dailySeed('2027-02-29'),RangeError)
  const daily=generateDaily('2028-03-01')
  assert.deepEqual(daily,generateDaily('2028-03-01'))
  assert.equal(daily.wave,undefined)
  assert.equal(daily.chapterId,'sunken')
})

test('daily series counts distinct days across UTC year boundaries and resets after a gap',()=>{
  const save={dailyBestStreak:0,dailyTotalSolved:0}
  for(const date of ['2026-12-31','2027-01-01','2027-01-01','2026-12-30'])completeDaily(save,date)
  assert.equal(save.dailyStreak,2)
  assert.equal(currentStreak(save,'2027-01-03'),0)
  completeDaily(save,'2027-01-03')
  assert.deepEqual(save,{dailyCompletedDate:'2027-01-03',dailyStreak:1,dailyBestStreak:2,dailyTotalSolved:3})
})

test('old saves keep campaign, stock and Endless while migrating daily and style fields',()=>{
  const old={stars:[3,2],unlockedLevel:3,stock:1,language:'tr',userMute:true,
    endlessRun:{seed:821,wave:5,generator:2,shots:[],continued:false}}
  const original=globalThis.localStorage
  globalThis.localStorage={getItem:()=>JSON.stringify(old)}
  try{
    const s=readSave()
    assert.deepEqual(s.endlessRun,old.endlessRun)
    assert.deepEqual(s.stars.slice(0,2),old.stars)
    for(const k of ['stock','language','userMute','unlockedLevel'])assert.equal(s[k],old[k])
    assert.equal(s.dailyCompletedDate,null)
    assert.equal(s.orbStyle,'classic')
    for(const k of ['dailyStreak','dailyBestStreak','dailyTotalSolved','prismAdViews'])assert.equal(s[k],0)
    old.orbStyle='solar'
    old.prismAdViews=1
    assert.equal(readSave().orbStyle,'classic')
    old.prismAdViews=2
    assert.equal(readSave().orbStyle,'solar')
  }finally{
    if(original===undefined)delete globalThis.localStorage
    else globalThis.localStorage=original
  }
})

test('styles unlock by earned stars or two rewarded views for solar only',()=>{
  assert.deepEqual(styles.map(s=>s.cost),[0,24,64,120,168])
  for(const {id,cost} of styles){
    const save={stars:[cost],prismAdViews:0}
    assert.ok(styleUnlocked(save,id))
    if(cost){
      save.stars=[cost-1]
      assert.equal(styleUnlocked(save,id),false)
      save.prismAdViews=2
      assert.equal(styleUnlocked(save,id),id==='solar')
    }
  }
})
