// Consume the immutable shot log in real seconds. Equal-distance events share
// one impact pause, including simultaneous shards and chained explosions.
export const FINISH_TIME=.26, FINISH_RATE=.38
export class Playback {
  age=0
  distance=0
  index=0
  freeze=0
  stopBudget=.12
  slow=0
  kills=0
  bursts=0
  tracks=new Map()
  constructor(shot){
    this.shot=shot
    for(const segment of shot.segments){
      if(!this.tracks.has(segment.ballId))this.tracks.set(segment.ballId,[])
      this.tracks.get(segment.ballId).push(segment)
    }
  }
  impact(){
    if(this.freeze || !this.stopBudget)return
    this.freeze=Math.min(.03,this.stopBudget)
    this.stopBudget-=this.freeze
  }
  advance(dt,emit){
    this.age+=dt
    const {events,distance}=this.shot
    while(dt>0){
      if(this.freeze>0){
        const held=Math.min(dt,this.freeze)
        this.freeze-=held
        dt-=held
        continue
      }
      const rate=18*(this.slow>0 ? FINISH_RATE : 1)
      const step=this.slow>0?Math.min(dt,this.slow):dt
      const next=events[this.index]?.distance ?? distance
      const travel=Math.max(0,(next-this.distance)/rate)
      const elapsed=Math.min(step,travel)
      dt-=elapsed
      this.slow=Math.max(0,this.slow-elapsed)
      if(travel>step){
        this.distance+=elapsed*rate
        continue
      }
      this.distance=next
      if(this.index===events.length)return true
      while(events[this.index]?.distance===next)emit(events[this.index++])
    }
    return false
  }
}
