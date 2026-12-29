import { MIN_ANGLE, MAX_ANGLE, STEP, RAD } from './constants.mjs?v=16'
import { simulateShot } from './sim.mjs?v=16'

const ids = list => list.map(i => i.id).join(',')
export const stateKey = s => [
  s.items.map(i=>i.type==='rotary_relay' ? i.id+'@'+(i.angle ?? 0) : i.id).join(','),
  ids(s.tiles),ids(s.prisms),s.tick ?? 0
].join('|')

// One yield per sample. Consumers can bound work without introducing clocks in core.
export function* buckets(state, options = {}, seen = new Set()) {
  const minWidth=state.id>32 ? 1.2 : 4
  const runs = []
  let previous, run
  for (let k = 0; k <= (MAX_ANGLE-MIN_ANGLE)/STEP; k++) {
    const deg = (MIN_ANGLE*10+k*STEP*10)/10
    const shot = simulateShot(state, deg*RAD, options)
    const key = shot.cornerGrazing ? null : stateKey(shot.nextState)
    if (key && key === previous) run.maxAngle = deg
    else if (key) {
      run = { key, minAngle: deg, maxAngle: deg, state: shot.nextState }
      runs.push(run)
    }
    previous = key
    yield
  }
  // Check intermediate tenths inside promising runs for narrow corner gaps.
  const safe = []
  for (const r of runs) {
    if (seen.has(r.key) || r.maxAngle*10-r.minAngle*10 < minWidth*10) continue
    let part = { ...r, maxAngle:r.minAngle }
    for (let k=r.minAngle*10+1; k<=r.maxAngle*10; k++) {
      if ((k-r.minAngle*10)%4) {
        const sample = simulateShot(state,k/10*RAD,options)
        yield
        if (sample.cornerGrazing || stateKey(sample.nextState)!==r.key) {
          safe.push(part)
          part = { ...r, minAngle:(k+1)/10, maxAngle:k/10 }
          continue
        }
      }
      part.maxAngle=k/10
    }
    safe.push(part)
  }
  return safe.map(r => ({
    ...r, width: Math.round((r.maxAngle-r.minAngle)*10)/10,
    angle: Math.round((r.maxAngle+r.minAngle)*5)/10
  })).filter(r => r.width >= minWidth).sort((a,b) => b.width-a.width)
}

export function* search(start, options = {}) {
  const seen = new Set(options.superBall ? [] : [stateKey(start)])
  const queue = [{ state: start, path: [] }]
  for (const {state,path} of queue) {
    const choices = yield* buckets(state, path.length ? {} : options, seen)
    for (const { key, state: child, ...step } of choices) {
      if (seen.has(key)) continue
      seen.add(key)
      const route = [...path,step]
      if (child.status === 'win') return route
      if (child.status === 'playing' && route.length < (options.maxDepth ?? start.balls))
        queue.push({ state: child, path: route })
    }
  }
  return null
}

export function solve(state, options) {
  const iterator = search(state, options)
  let result
  do { result = iterator.next() } while (!result.done)
  return result.value
}
