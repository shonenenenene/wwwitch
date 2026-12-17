// Standalone regression harness for the previous lock / pump room geometry.
import { checkpoints as active, clamp, exit } from '../src/shaft/route.ts'
import { spawn as createPlayer, reset as resetPlayer } from '../src/shaft/motion.ts'
import { routeAt, swimProfile } from '../src/shaft/poolRoute.ts'
import { intake } from '../src/shaft/swim.ts'
import { weather as climate } from '../src/shaft/journey.ts'
import { initialWaterAccess, hatchS, localPumpDepth, moveInHall, poolEntryS, poolExitS, pumpFootprint, updateWaterAccess, walksInPump } from '../src/shaft/waterAccess.ts'

const checkpoints=active.with(11,823)
export function spawn(index=0) {
  const s=checkpoints[index],{x,y}=routeAt(s)
  return {...createPlayer(index),x,y,z:-s,access:initialWaterAccess(s)}
}
export function reset(p,k,index,fresh=false){
  resetPlayer(p,k,index)
  k.waterAction=false
  p.access=initialWaterAccess(checkpoints[index],!fresh && p.access.outletRequested)
}
export function weather(s,y,t,reduced,x,lift,access){
  const scene=climate(s,y,t,reduced,x,lift)
  const depth=localPumpDepth(x,y,s,access)
  return depth===null ? scene : {...scene,depth,water:clamp(.5+2*depth)}
}
export function step(p, input, dt){
  updateWaterAccess(p,input,dt)
  const walk=walksInPump(p)
  const {forward,side,pitch,yaw}=input
  const thrust=walk ? forward : forward*Math.cos(pitch)
  const up=walk ? 0 : input.vertical || forward*Math.sin(pitch)
  const speed=(walk ? (input.run?7:4.8) : input.run || input.waterBoost ? 14.5 : 7.5)/Math.max(1,Math.hypot(thrust,side,up))
  const sin=Math.sin(yaw),cos=Math.cos(yaw)
  const response=-Math.expm1(-(walk?17:5.4)*dt)
  p.vx+=((side*cos-thrust*sin)*speed-p.vx)*response
  p.vz+=((-side*sin-thrust*cos)*speed-p.vz)*response
  if(walk){
    if(input.jump && p.grounded)p.vy=5.1
    p.vy-=17*dt
    p.y=Math.max(pumpFootprint.floor,p.y)
  }else p.vy+=(up*speed-p.vy)*response
  input.jump=false
  const lastX=p.x,lastS=-p.z
  const wantS=clamp(lastS-p.vz*dt,intake,exit)
  let s=wantS,x=p.x+p.vx*dt,eye=p.y+1.7+p.vy*dt
  if(!walk && p.access.direction===1){
    const depth=localPumpDepth(p.x,p.y+1.7,lastS,p.access)
    if(depth!==null){
      // A swimmer reaches the lowering surface, then descends with it until their feet settle.
      const surface=p.y+1.7+depth
      eye=Math.min(eye,Math.max(pumpFootprint.floor+1.7,surface-.16))
      if(eye<pumpFootprint.floor+1.7)eye=Math.min(pumpFootprint.floor+1.7,Math.max(eye,p.y+1.7+1.7*dt))
    }
  }
  if(p.access.hatch<.96){
    if(lastS<=hatchS && s>hatchS-.54)s=hatchS-.54
    else if(lastS>hatchS && s<hatchS+.54)s=hatchS+.54
  }
  if(lastS>=poolEntryS && lastS<=poolExitS || s>=poolEntryS && s<=poolExitS){
    if(walk)eye=clamp(eye,pumpFootprint.floor+1.7,pumpFootprint.roof-.42)
    ;({x,eye,s}=moveInHall(p,x,eye,s,walk))
  }
  if(s<poolEntryS){
    const axis=routeAt(s),r=2.62
    const dx=x-axis.x,dy=eye-(axis.y+1.7),d=Math.hypot(dx,dy)
    if(d>r){
      x=axis.x+dx/d*r; eye=axis.y+1.7+dy/d*r
      const outward=Math.max(0,(p.vx*dx+p.vy*dy)/d)
      p.vx-=outward*dx/d; p.vy-=outward*dy/d
    }
  }else if(s>poolExitS){
    const profile=swimProfile(s)
    const offset=clamp(x-profile.x,.55-profile.half,profile.half-.55)
    const corner=Math.max(0,Math.abs(offset)/profile.half-.68)
    const rise=5+(profile.rise-5)*clamp((s-poolExitS)/8)
    const ceiling=Math.max(0,rise*(1-corner)-.53)
    x=profile.x+offset
    const target=clamp(eye,profile.eye-ceiling,profile.eye+ceiling)
    if(target!==eye)p.vy=0
    eye=target
  }
  if(s!==wantS)p.vz=0
  if(s===intake)p.vz=Math.min(0,p.vz)
  p.z=-s;p.x=x;p.y=eye-1.7
  p.falling=false
  p.grounded=s===exit || walk && p.y<=pumpFootprint.floor+.004
  if(p.grounded){
    p.vy=0
    if(walk)p.travel+=Math.hypot(x-lastX,s-lastS)
  }
  p.grace=p.grounded ? .09 : 0
  p.checkpoint=Math.max(8,checkpoints.findLastIndex(mark=>s>=mark))
  return false
}
