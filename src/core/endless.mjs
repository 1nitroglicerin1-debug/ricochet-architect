import { CHAPTERS, RAD, cannonX, cannonY, BLAST } from './constants.mjs?v=13'
import { initialState, simulateShot } from './sim.mjs?v=13'
import { parse } from './levels.mjs?v=13'
import { stateKey } from './solver.mjs?v=13'

export const endlessUnlocked = save => save.unlockedLevel >= 4
export const newRun = seed => ({seed:seed>>>0, wave:1, shots:[], continued:false})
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
      // Ensure that a small aiming error still gives the same outcome.
      if([-6,6,-5,5,-4,4,-3,3,-2,2,-1,1].some(tenth=>{
        const probe=simulateShot(state,(angle+tenth/10)*RAD)
        return probe.cornerGrazing || stateKey(probe.nextState)!==stateKey(next)
      }))continue
      const route=visit(next,[...path,angle])
      if(route)return route
    }
    return null
  }
  return visit(start,[])
}

export function waveHint(state){
  return solveWave(state,[...new Set(state.solution)])?.[0] ?? null
}

function validate(candidate,wave){
  if(!candidate)return null
  const {tiles,items,angles}=candidate
  const level={id:'endless', wave, chapterId:CHAPTERS[(wave-1)%4], tiles,items,
    maxBalls:7, fifoLimit:wave>=5?3:2}
  const solution=solveWave(initialState(level),angles)
  if(!solution || solution.length<3)return null
  return {...level, solution, hintAngle:solution[0], par:solution.length,
    maxBalls:solution.length+(wave>12?1:2)}
}

export function fallbackWave(wave){
  const level=validate({...parse('w15 w16 w06 w55 w56 w66 TL02 TR62 x36 325 233'),angles:[90,63]},wave)
  if(!level)throw Error('Invalid Endless fallback')
  return level
}

export function generateWave(runSeed,waveNumber){
  if(!Number.isInteger(runSeed) || !Number.isSafeInteger(waveNumber) || waveNumber<1)
    throw RangeError('Invalid Endless seed or wave')
  const rand=random(runSeed,waveNumber)
  // Deterministic work budget instead of a wall-clock race on slow devices.
  for(let attempt=0;attempt<12;attempt++){
    const level=validate(layout(rand,waveNumber),waveNumber)
    if(level)return level
  }
  return fallbackWave(waveNumber)
}
