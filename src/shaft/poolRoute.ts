// Archived hall and outlet share their original geometry with the pump simulation.
// Keep it separate from the elevated glass conduit used by the game.
import { clamp, exit, routeAt as active, waterLevel } from './route.ts'

const anchors=[
  [805,2,-67,4.8],[823,0,-63,4.8],[841,0,-56,4.8],
  [864,0,-47,5.6],[exit,0,-39.7,6],
]
export function routeAt(s:number){
  if(s<805)return active(s)
  const i=anchors.findIndex(k=>k[0]>s)
  const [to,x1,y1,w1]=anchors[i<0?anchors.length-1:i]
  const [from,x0,y0,w0]=anchors[i<0?anchors.length-2:i-1]
  const t=clamp((s-from)/(to-from))
  return {x:x0+t*(x1-x0),y:y0+t*(y1-y0),width:w0+t*(w1-w0)}
}

export function swimProfile(s:number){
  const {x,y,width}=routeAt(s)
  return {x,eye:y+1.7,half:width*.5,rise:clamp((waterLevel-y-1.7)*.85,0,width*.46)}
}
