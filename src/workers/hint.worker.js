import { search } from '../core/solver.mjs?v=17'

self.onmessage = ({data:{state,superBall,deadline}}) => {
  const iter=search(state,{superBall})
  while (performance.timeOrigin+performance.now()<deadline) {
    const {done,value}=iter.next()
    if(done){ self.postMessage(value?.[0].angle ?? null); return }
  }
  self.postMessage(null)
}
