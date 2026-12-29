import { LEVEL_COUNT } from '../core/constants.mjs?v=18'

import { validDate } from '../core/daily.mjs?v=18'
import { styleUnlocked } from '../core/styles.mjs?v=18'

const count=n=>Number.isSafeInteger(n) && n>0?n:0
const validShots=shots=>Array.isArray(shots) && shots.length<=8 && shots.every(s=>
  Number.isFinite(s?.angle) && s.angle>0 && s.angle<Math.PI && typeof s.superBall==='boolean')

const KEY='ricochet-architect'
function readRun(run){
  if(!Number.isInteger(run?.seed) || run.seed<0 || run.seed>0xffffffff ||
     !Number.isSafeInteger(run.wave) || run.wave<1 || !validShots(run.shots))return null
  return {seed:run.seed,generator:[2,3].includes(run.generator)?run.generator:1,wave:run.wave,shots:run.shots,continued:run.continued===true}
}
export function readSave(){
  let s
  try {s=JSON.parse(localStorage.getItem(KEY))} catch {}
  const stars=Array.from({length:LEVEL_COUNT},(_,i)=>[1,2,3].includes(s?.stars?.[i])?s.stars[i]:0)
  const unlocked=Number.isInteger(s?.unlockedLevel)?s.unlockedLevel:1
  const dailyCompletedDate=validDate(s?.dailyCompletedDate)?s.dailyCompletedDate:null
  const dailyStreak=dailyCompletedDate?count(s.dailyStreak):0
  const prismAdViews=Math.min(2,count(s?.prismAdViews))
  const daily=s?.dailyRun
  return {
    dailyCompletedDate,dailyStreak,dailyBestStreak:Math.max(dailyStreak,count(s?.dailyBestStreak)),
    dailyTotalSolved:count(s?.dailyTotalSolved),
    dailyRun:validDate(daily?.date) && validShots(daily.shots)?{date:daily.date,shots:daily.shots}:null,
    prismAdViews,orbStyle:styleUnlocked({stars,prismAdViews},s?.orbStyle)?s.orbStyle:'classic',
    endlessBestWave:Number.isSafeInteger(s?.endlessBestWave)?Math.max(0,s.endlessBestWave):0,
    endlessRun:readRun(s?.endlessRun),
    playingEndless:s?.playingEndless===true,
    unlockedLevel:Math.max(stars[31]?33:1,Math.min(LEVEL_COUNT,unlocked)),
    userMute:s?.userMute===true,
    language:['ru','en','tr'].includes(s?.language)?s.language:null,
    stock:[0,1,2].includes(s?.stock)?s.stock:2,
    stars
  }
}
export function writeSave(data){
  try {localStorage.setItem(KEY,JSON.stringify(data))} catch {}
}

// Watchdogs: a silent SDK must never freeze the game behind an ad.
const REWARD_TIMEOUT=90000
const FULLSCREEN_TIMEOUT=45000

// Fallback when /sdk.js is missing. It never fakes a shown ad impression.
const mock={
  features:{LoadingAPI:{ready(){}},GameplayAPI:{start(){},stop(){}}},
  on(){},
  adv:{
    showRewardedVideo({callbacks:c}){c.onOpen();c.onRewarded();c.onClose()},
    showFullscreenAdv({callbacks:c}){c?.onClose?.()}
  }
}

export class Platform {
  playing=false
  requested=false
  bannerPref=null
  init(onLanguage,onPlatformPause) {
    if(this.connected)return this.connected
    this.onPlatformPause=onPlatformPause
    const connect=async()=>{
      const script=document.querySelector('script[src="/sdk.js"]')
      if(!script.connection)await new Promise(resolve=>{
        script.addEventListener('load',resolve,{once:true})
        script.addEventListener('error',resolve,{once:true})
      })
      return script.connection
    }
    this.connected=new Promise(resolve=>{
      const fallback=()=>{
        this.sdk=mock
        this.gameplay(this.requested)
        this.applyBanner()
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
        this.bindPlatformEvents(sdk)
        this.applyBanner()
        if(this.painted)this.ready()
        resolve()
      },()=>{clearTimeout(timer);fallback()})
    })
    return this.connected
  }
  ready(){
    this.painted=true
    try {this.sdk?.features?.LoadingAPI?.ready()} catch { /* Optional platform feature. */ }
    this.gameplay(this.requested)
  }
  bindPlatformEvents(sdk) {
    try {
      sdk.on?.('game_api_pause',()=>this.onPlatformPause?.(true))
      sdk.on?.('game_api_resume',()=>this.onPlatformPause?.(false))
    } catch { /* Platform events are optional outside Yandex Games. */ }
  }
  gameplay(active) {
    this.requested=active
    if(!this.sdk || !this.painted || active===this.playing)return
    this.playing=active
    this.sdk.features?.GameplayAPI?.[active?'start':'stop']()
  }
  async submitEndless(bestWave){
    try {
      if(!this.sdk && this.connected)await this.connected
      const sdk=this.sdk
      const player=await sdk?.getPlayer?.()
      if(!player?.isAuthorized?.())return false
      if(sdk.leaderboards?.setScore)await sdk.leaderboards.setScore('endless',bestWave)
      else {
        const board=await sdk.getLeaderboards()
        await board.setLeaderboardScore('endless',bestWave)
      }
      return true
    } catch {return false}
  }
  async reward(onOpen) {
    if(!this.sdk && this.connected)await this.connected
    return new Promise(resolve=>{
      let granted=false,settled=false,timer=0
      const finish=ok=>{
        if(settled)return
        settled=true
        clearTimeout(timer)
        resolve(ok)
      }
      timer=setTimeout(()=>finish(false),REWARD_TIMEOUT)
      try {
        const adv=this.sdk?.adv
        if(typeof adv?.showRewardedVideo!=='function'){finish(false);return}
        const pending=adv.showRewardedVideo({callbacks:{
          onOpen:()=>{if(!settled)onOpen?.()},
          onRewarded:()=>{granted=true},
          onClose:()=>finish(granted),
          onError:()=>finish(false),
          onOffline:()=>finish(false)
        }})
        if(typeof pending?.catch==='function')pending.catch(()=>finish(false))
      } catch {finish(false)}
    })
  }
  async fullscreen(onOpen) {
    if(!this.sdk && this.connected)await this.connected
    return new Promise(resolve=>{
      let opened=false,settled=false,timer=0
      const finish=()=>{
        if(settled)return
        settled=true
        clearTimeout(timer)
        resolve(opened)
      }
      timer=setTimeout(finish,FULLSCREEN_TIMEOUT)
      try {
        const adv=this.sdk?.adv
        if(typeof adv?.showFullscreenAdv!=='function'){finish();return}
        const pending=adv.showFullscreenAdv({callbacks:{
          onOpen:()=>{if(settled)return;opened=true;onOpen?.()},
          onClose:finish,
          onError:finish,
          onOffline:finish
        }})
        if(typeof pending?.catch==='function')pending.catch(finish)
      } catch {finish()}
    })
  }
  showBanner(){this.bannerPref=true;return this.applyBanner()}
  hideBanner(){this.bannerPref=false;return this.applyBanner()}
  async applyBanner() {
    const want=this.bannerPref
    if(want===null)return false
    try {
      if(!this.sdk && this.connected)await this.connected
      if(want!==this.bannerPref)return false
      const adv=this.sdk?.adv
      if(typeof adv?.getBannerAdvStatus!=='function')return false
      await Promise.resolve(adv.getBannerAdvStatus()).catch(()=>null)
      if(want!==this.bannerPref)return false
      const method=want?'showBannerAdv':'hideBannerAdv'
      if(typeof adv[method]!=='function')return false
      await Promise.resolve(adv[method]()).catch(()=>null)
      return true
    } catch {return false}
  }
}
