import { clamp, depthAt, drain, drainCenter, lift, liftPose, smooth, streamStart, waterLevel } from './route.ts'
import { cabin } from './home.ts'

export function weather(s: number, y: number, time: number, reduced: boolean, x = 0, liftProgress = s < lift.center ? 0 : 1) {
  const { descent, gate } = liftPose(liftProgress)
  const garden = (1 - .5 * smooth(17, lift.center, s)) * (1 - descent)
  const depth = depthAt(s, y, x)
  // Быстрый провал в шахту и медленный подъём по пандусу требуют разной ширины перехода.
  const range = s < 600 ? 4.5 : .82
  const water = smooth(-range, range, depth)
  const dawn = smooth(803, 895, s) * (1 - water)
  const rain = smooth(285, 365, s) * (1 - smooth(drain + 10, drainCenter, s)) * (1 - water)
  const spray = smooth(437, drain + 7, s) * (1 - smooth(drain + 13, drainCenter + 10, s))
  const night = clamp(1 - garden - dawn - water)
  const storm = (time + 2.8) % 12
  const flash = reduced ? 0 : (1 - smooth(0, .66, storm)) * night * smooth(70, 165, s)
  return { s, depth, garden, night, water, dawn, rain, spray, flash, descent, gate }
}

export type Weather = ReturnType<typeof weather>

// Перемотка, возврат к точке и смена ракурса в режиме уменьшения движения
// сбрасывают следы на воде и капли на экране, даже если пересекли поверхность.
export function waterTransition(previous: Weather | undefined, now: Weather, seek = false) {
  if (seek || !previous || Math.abs(previous.s - now.s) > 10) return 'cut'
  if (previous.depth <= 0 && now.depth > 0) return 'enter'
  if (previous.depth > 0 && now.depth <= 0) return 'leave'
  return null
}

export function stepInWater(x: number, y: number, z: number) {
  if (z > -12 && z < cabin.deck) return Math.abs(x) > 1.64 && Math.abs(x) < 6.2
  if (-z > streamStart && -z < drain) return Math.abs(x) < 6
  return -z > 804 && y < waterLevel + .05 && y > waterLevel - 1.7
}

// Дальний силуэт движется и когда зритель остановился, но не проходит мимо заранее.
export function shadowPosition(s: number, time: number) {
  return 22 + (s - 647) * 1.65 + Math.sin(time * .35) * 5
}
