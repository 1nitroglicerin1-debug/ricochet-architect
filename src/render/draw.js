export function paint(c,fill,line,width) {
  if (fill) { c.fillStyle=fill; c.fill() }
  if (line) { c.strokeStyle=line; c.lineWidth=width; c.stroke() }
}
export function oval(c,x,y,rx,ry,fill,line,width,rotation=0) {
  c.beginPath()
  c.ellipse(x,y,rx,ry,rotation,0,Math.PI*2)
  paint(c,fill,line,width)
}
export function rect(c,x,y,w,h,r,fill,line,width) {
  c.beginPath(); c.roundRect(x,y,w,h,r)
  paint(c,fill,line,width)
}
export function poly(c,points,fill,line,width) {
  c.beginPath(); c.moveTo(points[0],points[1])
  for (let i=2;i<points.length;i+=2) c.lineTo(points[i],points[i+1])
  if(fill) c.closePath()
  paint(c,fill,line,width)
}
export function grad(c,y,h,colors) {
  const g=c.createLinearGradient(0,y,0,y+h)
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
  return g
}
export function glow(c,x,y,r,color) {
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color); g.addColorStop(1,color.slice(0,7)+'00')
  oval(c,x,y,r,r,g)
}
export function seedRandom(seed=81) {
  return () => (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
}
export function spark(c,x,y,r,color) {
  poly(c,[x,y-r,x+r*.23,y-r*.22,x+r*.78,y,x+r*.23,y+r*.22,x,y+r,x-r*.23,y+r*.22,x-r*.78,y,x-r*.23,y-r*.22],color)
}
