export const styles=[
  {id:'classic',cost:0},
  {id:'comet',cost:24},
  {id:'lightning',cost:64},
  {id:'astral',cost:120},
  {id:'solar',cost:168}
]
export const totalStars=save=>save.stars.reduce((sum,n)=>sum+n,0)
export function styleUnlocked(save,id){
  const style=styles.find(s=>s.id===id)
  return !!style && (totalStars(save)>=style.cost || (id==='solar' && save.prismAdViews>=2))
}
