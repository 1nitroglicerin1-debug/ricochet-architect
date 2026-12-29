import { CHAPTERS, RAD, cannonX, cannonY, BLAST, cannonClear } from './constants.mjs?v=17'
import { initialState, simulateShot, exposedFaces } from './sim.mjs?v=17'
import { parse, levels } from './levels.mjs?v=17'
import { stateKey } from './solver.mjs?v=17'

export const endlessUnlocked = save => save.unlockedLevel >= 4
export const newRun = seed => ({seed:seed>>>0, generator:3, wave:1, shots:[], continued:false})
export const nextWave = run => ({...newRun(run.seed), wave:run.wave+1})

function random(seed,wave){
  let x=seed^Math.imul(wave,0x9e3779b9)
  return n=>{
    x=(x+0x6d2b79f5)|0
    let t=Math.imul(x^(x>>>15),1|x)
    t^=t+Math.imul(t^(t>>>7),61|t)
    return Math.floor(((t^(t>>>14))>>>0)/4294967296*n)
  }
}

const degrees=(dx,dy)=>Math.round(Math.atan2(dy,dx)/RAD*10)/10
function layout(rand,wave){
  const cells=new Map(), angles=[]
  function put(code,x,y,side=''){
    const id=String(x)+y
    if(cells.has(id))return false
    cells.set(id,code+id+side)
    return true
  }
  // Blast pocket, reached through a portal in the later biomes.
  const portal=wave>=9 && wave%3!==1
  const bx=portal?(rand(2)?1:5):2+rand(3), by=portal?1:4+rand(3)
  put('x',bx,by)
  put('3',bx+(bx<3?1:-1),by-1)
  if(portal){
    put('a',3,6+rand(2))
    put('b',bx,3)
    angles.push(90)
  }else angles.push(degrees(bx+.5-cannonX,cannonY-by-.5))

  // Reflect the target across the chosen bank to derive a candidate bearing.
  // Reserve only the contact tile. Obstacles and other targets can invalidate it.
  const left=rand(2)
  for(let i=0;i<(wave>=5?2:1);i++){
    const sign=i===left?-1:1, bank=sign*(1.5+rand(2))
    let placed=false
    for(let k=0;k<12;k++){
      const x=2+rand(3), y=2+rand(5)
      const dx=2*bank-(x-3), dy=cannonY-y-.5
      const contact=cannonY-bank/dx*dy, row=Math.floor(contact)
      if(row>7 || row<3 || Math.abs(contact-row-.5)>.39)continue
      if(Math.hypot(x-bx,y-by)<=BLAST || cells.has(String(x)+y))continue
      const tx=cannonX+bank-(sign>0?0:1)
      if(!put('w',tx,row,i?(sign>0?'L':'R'):''))continue
      put('2',x,y)
      angles.push(degrees(dx,dy))
      put('w',tx,row-1)
      put('w',tx,Math.min(row+1,7))
      if(tx===1 || tx===5)put('w',tx+sign,row)
      placed=true
      break
    }
    if(!placed)return null
  }
  for(const x of [0,6]){
    const y=1+rand(3)
    put('w',x,y)
    put(x?'TR':'TL',x,y+1)
    put('w',x,y-1)
  }
  const top=1+rand(4)
  put('w',top,0)
  put('w',top+1,0)
  put(rand(2)?'TL':'TR',top,1)
  if(![...cells.values()].some(t=>t.startsWith('T')))return null
  return { ...parse([...cells.values()].join(' ')), angles }
}

function stable(state,angle,next){
  const key=stateKey(next)
  for(const d of [-6,6,-5,5,-4,4,-3,3,-2,2,-1,1]){
    const probe=simulateShot(state,(angle+d/10)*RAD)
    if(probe.cornerGrazing || stateKey(probe.nextState)!==key)return false
  }
  return true
}

// Reject perturbed formations at the centre bearings before sweeping 12
// extra samples per shot. Only accept the prefix that actually clears it.
function checkRoute(start,angles){
  const states=[start]
  for(const angle of angles){
    const shot=simulateShot(states.at(-1),angle*RAD)
    if(shot.cornerGrazing || shot.nextState.status==='lose')return null
    states.push(shot.nextState)
    if(shot.nextState.status==='win'){
      const path=angles.slice(0,states.length-1)
      return path.every((a,i)=>stable(states[i],a,states[i+1]))?path:null
    }
  }
  return null
}

// Bounded depth-first solver. Test the order of the candidate bearings with
// real FIFO, shields, portal jumps and blasts. Never accept a grazing route.
function solveWave(start,angles){
  const seen=new Set()
  let budget=60
  function visit(state,path){
    if(state.status==='win')return path
    if(state.status!=='playing' || path.length>=5 || budget<=0)return null
    const key=stateKey(state)
    if(seen.has(key))return null
    seen.add(key)
    for(const angle of angles){
      if(--budget<0)return null
      const shot=simulateShot(state,angle*RAD)
      if(shot.cornerGrazing || seen.has(stateKey(shot.nextState)))continue
      const next=shot.nextState
      if(!stable(state,angle,next))continue
      const route=visit(next,[...path,angle])
      if(route)return route
    }
    return null
  }
  return visit(start,[])
}

export function waveHint(state){
  // A turn can change only the phase. Prefer the verified suffix over spending
  // extra balls to cycle the barriers back into their initial configuration.
  const remaining=state.solution.slice(Math.max(0,state.maxBalls-state.balls))
  if(checkRoute(state,remaining))return remaining[0]
  return solveWave(state,[...new Set(state.solution)])?.[0] ?? null
}

// Unlock an encounter from each new biome on every circuit. Reflect the
// formation, open a wall, add a bank and seed new blast and boost positions.
// The campaign bearings are candidates only. Re-simulate the modified board.
const encounters=[
  [35,36,39,40,39],
  [44,46,45,48,46],
  [51,52,54,55,54],
  [58,61,63,64,63]
]
function encounter(rand,wave,chapter,generator){
  const pool=encounters[chapter-4], cycle=Math.floor((wave-1)/8)
  let source=levels[pool[cycle<pool.length?cycle:rand(pool.length)]-1]
  // Rebuild an in-progress v2 wave with the original cells and RNG sequence.
  // Mount the badge sideways so even this older layout clears the barrel.
  if(generator===2 && source.id===35){
    source={...source,solution:[72.4,90,113.4],items:source.items.map(i=>
      i.id==='44'?{...i,id:'37',x:3,y:7,sideBadge:true}:i)}
  }
  const mirror=rand(2)
  function flip(t){
    if(!mirror)return {...t}
    const cell={...t,x:6-t.x,id:String(6-t.x)+t.y}
    const reverse={W:'E',E:'W',L:'R',R:'L',TL:'TR',TR:'TL',BL:'BR',BR:'BL'}
    for(const k of ['ice_mirror','orientation','shieldDir'])if(reverse[t[k]])cell[k]=reverse[t[k]]
    if(t.type==='rotary_relay')cell.angle=(180-t.angle)%180
    return cell
  }
  const tiles=source.tiles.map(flip), items=source.items.map(flip)
  const free=[]
  for(let x=0;x<7;x++)for(let y=0;y<8;y++){
    const id=String(x)+y
    if(!tiles.some(t=>t.id===id) && !items.some(i=>i.id===id))free.push({id,x,y})
  }
  const place=type=>items.push({...free.splice(rand(free.length),1)[0],type})
  if(!items.some(i=>i.type==='bomb'))place('bomb')
  place(wave>=21?['energy_orb','oneway_gate','spore_mine','spore_pad'][rand(4)]:'energy_orb')
  if(items.at(-1).type==='oneway_gate')items.at(-1).orientation=rand(2)?'N':'S'
  if(!tiles.some(t=>t.type==='wedge')){
    const edge=free.filter(t=>t.x===0 || t.x===6)
    const cell=edge[rand(edge.length)]
    tiles.push({...cell,type:'wedge',orientation:cell.x?'TR':'TL'})
  }
  const walls=tiles.filter(t=>t.type==='wall' && !t.ice_mirror)
  const cut=walls[rand(walls.length)]
  if(rand(2))cut.type='fragile_block'
  else tiles.splice(tiles.indexOf(cut),1)
  const banks=exposedFaces(tiles).filter(f=>!f.ice && f.tile.type==='wall' && !f.tile.ice_mirror)
  const bank=banks[rand(banks.length)]
  const terrain=tiles.map(t=>t===bank?.tile?{...t,ice_mirror:bank.side}:t)
  const angles=source.solution.map(a=>mirror?Math.round((180-a)*10)/10:a)
  return {tiles:terrain,items,angles,ordered:true}
}

function validate(candidate,wave,legacy=false){
  if(!candidate)return null
  const {tiles,items,angles}=candidate
  if(!items.every(cannonClear) || !tiles.every(cannonClear))return null
  const level={id:'endless', wave, chapterId:CHAPTERS[(wave-1)%(legacy?4:CHAPTERS.length)], tiles,items,
    maxBalls:7, fifoLimit:wave>=5?3:2}
  const solution=candidate.ordered ? checkRoute(initialState(level),angles) : solveWave(initialState(level),angles)
  if(!solution || solution.length<3)return null
  return {...level, solution, hintAngle:solution[0], par:solution.length,
    maxBalls:solution.length+(wave>12?1:2)}
}

export function fallbackWave(wave,legacy=false){
  const level=validate({...parse('w15 w16 w06 w55 w56 w66 TL02 TR62 x36 325 233'),angles:[90,63]},wave,legacy)
  if(!level)throw Error('Invalid Endless fallback')
  return level
}

export function generateWave(runSeed,waveNumber,generator=3){
  if(!Number.isInteger(runSeed) || !Number.isSafeInteger(waveNumber) || waveNumber<1)
    throw RangeError('Invalid Endless seed or wave')
  const rand=random(runSeed,waveNumber)
  const chapter=(waveNumber-1)%CHAPTERS.length, legacy=generator===1
  if(!legacy && chapter>=4){
    for(let i=0;i<6;i++){
      const level=validate(encounter(rand,waveNumber,chapter,generator),waveNumber)
      if(level)return level
    }
  }
  // Deterministic work budget instead of a wall-clock race on slow devices.
  for(let attempt=0;attempt<12;attempt++){
    const level=validate(layout(rand,waveNumber),waveNumber,legacy)
    if(level)return level
  }
  return fallbackWave(waveNumber,legacy)
}
