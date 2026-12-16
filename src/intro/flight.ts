import { homeX, homeZ, deckHeight } from '../shaft/starter.ts'

export const flightDuration = 2.8
export const landingDuration = 3.2

const unit = (value: number) => Math.min(1, Math.max(0,value))
const ease = (value: number) => {
  const t = unit(value)
  return t*t*t*(t*(t*6-15)+10)
}
const interval = (from: number, to: number, value: number) => ease((value-from)/(to-from))
const hoverY=5.1, hoverZ=-10.55, eyeY=1.7

// The scene never changes: first find the actual cabin, then descend in front of it,
// turn slowly towards the route and back through the open doorway at eye height.
export function droneView(seconds: number, portrait: boolean, reduced = false, landing = 0) {
  const t = reduced ? 1 : unit(seconds / flightDuration)
  const travel = 1-ease(t)
  const k = unit(landing / landingDuration)
  const orbitX = 8.6*travel
  const x = homeX + orbitX
  const y = k === 1 ? eyeY : hoverY + 9.2*travel - (hoverY-eyeY)*interval(.02,.62,k)
  const z = k === 1 ? homeZ : hoverZ+(homeZ-hoverZ)*ease(k) - 1.3*travel
  const turn = interval(.06,.89,k)
  const pitch = k === 1 ? 0 : -Math.atan2(y-.8,Math.hypot(orbitX, homeZ+.65-z)) * (1-turn)
  const yaw = Math.atan2(orbitX,z-homeZ-.65) + Math.PI*turn
  const framing = portrait ? 70 : 61
  return {
    x, y:y+deckHeight, z, pitch, yaw, fov: framing + (74-framing)*interval(.06,.95,k),
    found: t === 1,
  }
}
