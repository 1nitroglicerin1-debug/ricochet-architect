export class Sound {
  index=0
  until=0
  get playing(){return !!this.ctx && !this.silent && this.ctx.currentTime<this.until}
  unlock() {
    if(!globalThis.AudioContext)return
    if(!this.ctx){
      const ctx=this.ctx=new AudioContext()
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
  play(type){
    if(!this.ctx || this.silent)return
    switch(type){
      case 'LEVEL_WIN':
        this.tone(660,.46,'sine',0,880,.33)
        this.tone(1320,.53,'sine',.04,1760,.17)
        break
      case 'SHOT_FIRED': this.index=0; this.tone(470,.18,'triangle',0,72); break
      case 'MOB_HIT':
      case 'GATE_PASS':
      case 'PAD_BOOST':
      case 'ORB_BOOST':
      case 'BOUNCE': {
        const i=this.index++%20
        const hz=330*2**(([0,2,4,7,9][i%5]+12*Math.floor(i/5))/12)
        this.tone(hz,.29);this.tone(hz*2,.14,'sine',.018,hz*2,.17)
        break
      }
      case 'LINK_REVIVE':
      case 'BALL_SPLIT':
      case 'PRISM_PLACED':
      case 'PORTAL_JUMP':
        this.tone(1070,.39);this.tone(1605,.37,'sine',.067);break
      case 'SHIELD_BLOCK':this.tone(140,.21,'triangle',0,58);break
      case 'BLOCK_CRACK':
      case 'BOMB_EXPLODE':{
        const c=this.ctx,d=type==='BLOCK_CRACK'?.19:.55
        const b=c.createBuffer(1,c.sampleRate*d,c.sampleRate), data=b.getChannelData(0)
        for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(1-i/data.length)**3
        const src=c.createBufferSource(),filter=c.createBiquadFilter()
        src.buffer=b;filter.frequency.value=d<.2?2400:550
        src.connect(filter);filter.connect(this.master);src.start()
        this.tone(137,d,'triangle',0,34,.97);break
      }
    }
  }
}
