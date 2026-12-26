const KEY='ricochet-architect'
export function readSave(){
  let s
  try {s=JSON.parse(localStorage.getItem(KEY))} catch {}
  return {
    unlockedLevel:Number.isInteger(s?.unlockedLevel)?Math.max(1,Math.min(32,s.unlockedLevel)):1,
    userMute:s?.userMute===true,
    language:['ru','en','tr'].includes(s?.language)?s.language:null,
    stock:[0,1,2].includes(s?.stock)?s.stock:2,
    stars:Array.from({length:32},(_,i)=>[1,2,3].includes(s?.stars?.[i])?s.stars[i]:0)
  }
}
export function writeSave(data){
  try {localStorage.setItem(KEY,JSON.stringify(data))} catch {}
}

const mock={
  features:{LoadingAPI:{ready(){}},GameplayAPI:{start(){},stop(){}}},
  adv:{showRewardedVideo({callbacks:c}){c.onOpen();c.onRewarded();c.onClose()}}
}

export class Platform {
  playing=false
  requested=false
  init(onLanguage) {
    if(this.connected)return this.connected
    const connect=async()=>{
      if(!globalThis.YaGames)await new Promise(resolve=>{
        const script=document.querySelector('script[src="/sdk.js"]')
        script.addEventListener('load',resolve,{once:true})
        script.addEventListener('error',resolve,{once:true})
      })
      return globalThis.YaGames?.init()
    }
    this.connected=new Promise(resolve=>{
      const fallback=()=>{
        this.sdk=mock
        this.gameplay(this.requested)
        resolve()
      }
      const timer=setTimeout(fallback,3000)
      connect().then(sdk=>{
        clearTimeout(timer)
        if(!sdk){fallback();return}
        // A late SDK can replace the mock. Apply language before enabling gameplay.
        const language=sdk.environment?.i18n?.lang
        if(language)onLanguage(language)
        this.playing=false
        this.sdk=sdk
        sdk.features?.LoadingAPI?.ready()
        this.gameplay(this.requested)
        resolve()
      },()=>{clearTimeout(timer);fallback()})
    })
    return this.connected
  }
  gameplay(active) {
    this.requested=active
    if(!this.sdk || active===this.playing)return
    this.playing=active
    this.sdk.features?.GameplayAPI?.[active?'start':'stop']()
  }
  async reward(onOpen) {
    if(!this.sdk)await this.connected
    return new Promise(resolve=>{
      let granted=false,closed=false
      const finish=ok=>{closed=true;resolve(ok)}
      try {
        this.sdk.adv.showRewardedVideo({callbacks:{
          onOpen:()=>{if(!closed)onOpen()},
          onRewarded:()=>{granted=true},
          onClose:()=>finish(granted),
          onError:()=>finish(false)
        }})
      } catch {finish(false)}
    })
  }
}
