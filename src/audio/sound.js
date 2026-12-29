const pentatonic=[0,2,4,7,9,12,14,16,19,21]

export class Sound {
  index=0
  until=0
  get playing(){return !!this.ctx && !this.silent && this.ctx.currentTime<this.until}
  unlock() {
    if(this.silent || !globalThis.AudioContext || globalThis.navigator?.userActivation?.hasBeenActive===false)return
    if(!this.ctx){
      try {this.ctx=new AudioContext()} catch {return}
      const ctx=this.ctx
      this.master=ctx.createGain()
      this.master.connect(ctx.destination)
      this.mute(this.silent)
    }
    if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{})
  }
  mute(value){
    this.silent=value
    if(this.master)this.master.gain.value=value?0:.26
  }
  tone(hz,duration,type='sine',delay=0,to=hz,level=.52){
    const c=this.ctx, start=c.currentTime+delay
    this.until=Math.max(this.until,start+duration)
    const env=c.createGain(), osc=c.createOscillator()
    osc.type=type
    osc.frequency.setValueAtTime(hz,start)
    osc.frequency.exponentialRampToValueAtTime(to,start+duration)
    env.gain.setValueAtTime(.0001,start)
    env.gain.exponentialRampToValueAtTime(level,start+.006)
    env.gain.exponentialRampToValueAtTime(.0001,start+duration)
    osc.connect(env);env.connect(this.master)
    osc.start(start);osc.stop(start+duration)
  }
  play(type,metal=false){
    if(type==='SHOT_FIRED')this.index=0
    const step=this.index
    if(type==='BOUNCE')this.index=Math.min(step+1,pentatonic.length-1)
    if(!this.ctx || this.silent || this.ctx.state==='closed')return
    switch(type){
      case 'LEVEL_WIN':
        for(const [i,hz] of [330,415.3,493.88,659.26].entries())
          this.tone(hz,.68,'sine',i*.018,hz,.23-i*.024)
        break
      case 'SHOT_FIRED': this.tone(470,.18,'triangle',0,72); break
      case 'MOB_HIT':
      case 'GATE_PASS':
      case 'PAD_BOOST':
      case 'ORB_BOOST':
        this.tone(type==='MOB_HIT'?247:659,.18,'triangle',0,330,.32)
        break
      case 'BOUNCE': {
        const hz=330*2**(pentatonic[step]/12)
        const level=.46/(1+.065*step)
        this.tone(hz,.25,'sine',0,hz,level)
        this.tone(hz*2,.12,'sine',.009,hz*2,level*.34)
        if(metal){
          this.tone(hz*2.71,.32,'sine',0,hz*2.69,level*.42)
          this.tone(hz*4.13,.089,'sine',0,hz*4.1,level*.23)
        }
        break
      }
      case 'LINK_REVIVE':
      case 'BALL_SPLIT':
      case 'PORTAL_JUMP':
      case 'PRISM_PLACED':
        if(metal)this.tone(2360,.22,'sine',0,2352,.21)
        this.tone(1070,.39);this.tone(1605,.37,'sine',.067);break
      case 'SHIELD_BLOCK':this.tone(140,.21,'triangle',0,58);break
      case 'BLOCK_CRACK':
      case 'SPORE_BURST':
      case 'BOMB_EXPLODE':{
        const c=this.ctx,d=type==='BLOCK_CRACK'?.19:.55
        const b=c.createBuffer(1,c.sampleRate*d,c.sampleRate), data=b.getChannelData(0)
        for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(1-i/data.length)**3
        const src=c.createBufferSource(),filter=c.createBiquadFilter()
        src.buffer=b;filter.frequency.value=d<.2?2400:550
        src.connect(filter);filter.connect(this.master);src.start()
        this.tone(137,d,'triangle',0,34,.69)
        if(d>.2)this.tone(type==='SPORE_BURST'?105:88,.42,'sine',0,37,.83)
        break
      }
    }
  }
}
