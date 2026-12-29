import { waveHint } from '../core/endless.mjs?v=18'
import { search } from '../core/solver.mjs?v=18'

export function requestAngle(state,superBall) {
  if(!superBall){
    if(state.solution){
      const angle=waveHint(state)
      if(angle!==null)return Promise.resolve(angle)
    }else if(state.balls===state.maxBalls)return Promise.resolve(state.hintAngle)
  }
  return new Promise(resolve=>{
    const end=performance.now()+350
    let worker, finished=false
    const finish=value=>{
      if(finished)return
      finished=true
      worker?.terminate()
      clearTimeout(timer)
      resolve(value)
    }
    const timer=setTimeout(()=>finish(null),350)
    function fallback(){
      const iter=search(state,{superBall})
      function slice(){
        if(finished)return
        const until=Math.min(end,performance.now()+4)
        while(performance.now()<until) {
          const {done,value}=iter.next()
          if(done)return finish(value?.[0].angle ?? null)
        }
        if(performance.now()>=end)finish(null)
        else setTimeout(slice,0)
      }
      slice()
    }
    try {
      worker=new Worker(new URL('../workers/hint.worker.js?v=18',import.meta.url),{type:'module'})
      worker.onmessage=e=>finish(e.data)
      worker.onerror=e=>{e.preventDefault();worker.terminate();fallback()}
      worker.postMessage({state,superBall,deadline:performance.timeOrigin+end})
    } catch {fallback()}
  })
}
