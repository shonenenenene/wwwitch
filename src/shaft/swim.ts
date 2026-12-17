import { checkpoints, clamp, exit, routeAt, waterLevel } from './route.ts'
import type { Player, Input } from './motion.ts'

export const intake = 535
export const pipeMouth = 572

export const swimmingAt = (s:number) => s >= intake && s < exit

// В воде маршрут задаёт ось напорной трубы, не пол. Дно, боковые скосы
// и верхняя кромка в меше и коллизиях читают один профиль.
export function swimProfile(s:number){
  const {x,y,width,span}=routeAt(s)
  const extent=(width:number,y:number)=>Math.max(0,Math.min(width*.46,(waterLevel-y-1.7)*.85))
  const a=extent(span.width,span.y), b=extent(span.tw,span.ty)
  return {x,eye:y+1.7,half:width*.5,rise:a+(b-a)*clamp((s-span.s)/(span.to-span.s))}
}

export function propel(p:Player, input:Input, dt:number){
  const {forward,side,pitch,yaw}=input
  const thrust=forward*Math.cos(pitch)
  const up=input.vertical || forward*Math.sin(pitch)
  const speed=(input.run || input.waterBoost ? 14.5 : 7.5)/Math.max(1,Math.hypot(thrust,side,up))
  const sin=Math.sin(yaw),cos=Math.cos(yaw)
  const response=-Math.expm1(-5.4*dt)
  p.vx+=((side*cos-thrust*sin)*speed-p.vx)*response
  p.vz+=((-side*sin-thrust*cos)*speed-p.vz)*response
  p.vy+=(up*speed-p.vy)*response
  input.jump=false

  const s=clamp(-p.z-p.vz*dt,intake,exit)
  const {x,eye,half,rise}=swimProfile(s)
  const dx=p.x+p.vx*dt-x
  const offset=clamp(dx,.55-half,half-.55)
  const corner=Math.max(0,Math.abs(offset)/half-.68)
  const ceiling=Math.max(0,rise*(1-corner)-.53)
  const dy=p.y+p.vy*dt+1.7-eye
  const height=clamp(dy,-ceiling,ceiling)
  if(offset!==dx)p.vx=0
  if(height!==dy)p.vy=0
  if(s===intake)p.vz=Math.min(0,p.vz)
  p.z=-s
  p.x=x+offset
  p.y=eye+height-1.7
  p.falling=false
  p.grounded=s===exit
  p.grace=p.grounded ? .09 : 0
  p.checkpoint=Math.max(8,checkpoints.findLastIndex(mark=>s>=mark))
}
