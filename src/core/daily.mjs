import { generateWave } from './endless.mjs?v=17'

const DAY=86400000
export const today=()=>new Date().toISOString().slice(0,10)
export function validDate(date){
  if(typeof date!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(date))return false
  const time=Date.parse(date)
  return Number.isFinite(time) && new Date(time).toISOString().slice(0,10)===date
}
export function dailySeed(date){
  if(!validDate(date))throw RangeError('Invalid daily date')
  return Number(date.replaceAll('-',''))
}

export function generateDaily(date=today()){
  const seed=dailySeed(date)
  const day=1+(Date.parse(date)-Date.parse(date.slice(0,4)+'-01-01'))/DAY
  // Five full biome cycles skip the introductory waves. Endless verifies
  // the solution and its tolerance, including the bounded fallback route.
  const {wave,...board}=generateWave(seed,40+day)
  return {...board,id:'daily',dailyDate:date}
}

export function completeDaily(save,date){
  if(!validDate(date) || (save.dailyCompletedDate && date<=save.dailyCompletedDate))return
  const consecutive=Date.parse(date)-Date.parse(save.dailyCompletedDate)===DAY
  save.dailyStreak=consecutive?save.dailyStreak+1:1
  save.dailyBestStreak=Math.max(save.dailyBestStreak,save.dailyStreak)
  save.dailyCompletedDate=date
  save.dailyTotalSolved++
}

export function currentStreak(save,date){
  return Date.parse(date)-Date.parse(save.dailyCompletedDate)<=DAY?save.dailyStreak:0
}
