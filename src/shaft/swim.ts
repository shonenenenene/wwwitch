import { checkpoints, clamp, exit, routeAt, waterfall, waterLevel } from './route.ts'
import type { Player, Input } from './motion.ts'

export const intake = 535
export const pipeMouth = 572

export const swimmingAt = (s:number) => s >= intake && s < exit

// Profile of the old service duct, retained for the ramp out of the tiled hall.
export function swimProfile(s:number){
  const {x,y,width,span}=routeAt(s)
  const extent=(width:number,y:number)=>Math.max(0,Math.min(width*.46,(waterLevel-y-1.7)*.85))
  const a=extent(span.width,span.y), b=extent(span.tw,span.ty)
  return {x,eye:y+1.7,half:width*.5,rise:a+(b-a)*clamp((s-span.s)/(span.to-span.s))}
}

// Past the lip the current carries the player along the same parabola as the
// falling sheet. There is no input requirement or way to swim back up the jet.
function swept(p:Player,dt:number){
  const next=Math.min(waterfall.pool,-p.z+waterfall.speed*dt)
  const {y}=routeAt(next)
  p.x*=Math.exp(-dt*1.6)
  p.y=y
  p.z=-next
  p.vx=p.vy=p.vz=0
  p.grounded=p.falling=false
  p.grace=0
}

export function propel(p:Player, input:Input, dt:number){
  input.jump=false
  if(-p.z<waterfall.lip){
    const s=-p.z
    const speed=19.5-4.2*clamp((s-580)/26)+3.5*clamp((s-780)/34)
    const next=Math.min(waterfall.lip,s+speed*dt)
    const axis=routeAt(next)
    const ride=clamp((next-intake)/12)*clamp((waterfall.lip-next)/15)
    p.z=-next
    p.x=axis.x+.54*Math.sin(next*.106)*ride
    p.y=axis.y+.31*Math.sin(next*.174)*ride
    p.vx=p.vy=p.vz=p.grace=0
    p.falling=p.grounded=false
    p.checkpoint=Math.max(8,checkpoints.findLastIndex(mark=>next>=mark))
    return
  }
  if(-p.z<waterfall.pool){
    swept(p,dt)
    return
  }
  const {forward,side,pitch,yaw}=input
  const thrust=forward*Math.cos(pitch)
  const up=input.vertical || forward*Math.sin(pitch)
  const speed=(input.run || input.waterBoost ? 14.5 : 8.6)/Math.max(1,Math.hypot(thrust,side,up))
  const sin=Math.sin(yaw),cos=Math.cos(yaw)
  const response=-Math.expm1(-5.4*dt)
  p.vx+=((side*cos-thrust*sin)*speed-p.vx)*response
  p.vz+=((-side*sin-thrust*cos)*speed-p.vz)*response
  p.vy+=(up*speed-p.vy)*response
  const s=clamp(-p.z-p.vz*dt,waterfall.pool,exit)
  const axis=routeAt(s)
  const radius=axis.width*.5-.78
  const vertical=Math.min(1.19,(exit-s)*.16)
  let dx=p.x+p.vx*dt-axis.x,dy=p.y+p.vy*dt-axis.y
  // The current carries the swimmer through bends when looking straight ahead.
  // Releasing forward leaves the player free to hover and inspect machinery.
  const drift=Math.exp(-Math.max(0,-p.vz)*dt*.21)
  if(forward>0 && !side)dx*=drift
  if(forward>0 && !up)dy=(dy+axis.y-routeAt(-p.z).y)*drift
  const length=Math.hypot(dx,dy)
  if(length>radius){
    const outward=Math.max(0,(p.vx*dx+p.vy*dy)/length)
    p.vx-=outward*dx/length
    p.vy-=outward*dy/length
    dx*=radius/length
    dy*=radius/length
  }
  if(Math.abs(dy)>vertical){
    dy=Math.sign(dy)*vertical
    p.vy=0
  }
  if(s===waterfall.pool)p.vz=Math.min(0,p.vz)
  p.z=-s
  p.x=axis.x+dx
  p.y=axis.y+dy
  p.falling=false
  p.grounded=s===exit
  p.grace=p.grounded ? .09 : 0
  p.checkpoint=Math.max(8,checkpoints.findLastIndex(mark=>s>=mark))
}
