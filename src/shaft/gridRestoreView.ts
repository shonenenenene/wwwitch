import type { XYZ } from './batch.ts'
import { restoreTravelSeconds } from './gridTimeline.ts'

type View = { eye: XYZ; target: XYZ; fov: number }
const mix=(a:number,b:number,t:number)=>a+(b-a)*t

export function gridRestoreView(active:boolean,reduced:boolean,aspect:number,age=0,cart?:{x:number;z:number}):View|null {
  if(!active||reduced)return null
  // Start inside the yard, clear of the transfer arch. The same rail works
  // for every screen, even during rotation. Only the framing adapts.
  const u=Math.min(1,Math.max(0,(age-.46)/(restoreTravelSeconds+1.79)))
  const t=u*u*(3-2*u)
  // A parked bonsai can occupy this strip. Pick the other side of the
  // yard before the reveal, never displacing the cart itself.
  const opposite=cart && cart.z < -3 && cart.x>18 && cart.x<25.55
  const eye:XYZ=[opposite?mix(29.35,27.82,t):mix(20.95,23.32,t),1.46+.19*t, mix(-8.98,-5.75,t)-.49*Math.sin(Math.PI*t)]
  const narrow=Math.min(1,Math.max(0,(1.24-aspect)/.63))
  // Follow the feed down to the lit doorway, holding the last composition
  // through the stable part of the power cue.
  const target:XYZ=[opposite?mix(25.64,25.74,t)+narrow*.22:mix(25.85,24.85,t)-narrow*mix(.27,.57,t),
    mix(5.37,2.38,t)+narrow*mix(.79,.48,t),mix(1.37,.19,t)]
  const vertical=mix(59,49,t)
  const fit=2*Math.atan(mix(.49,.414,t)/Math.max(.32,aspect))*180/Math.PI
  return {eye,target,fov:Math.max(vertical,fit)}
}
