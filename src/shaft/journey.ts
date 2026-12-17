import { clamp, depthAt, drain, drainCenter, lift, liftPose, smooth, streamStart, waterLevel } from './route.ts'

export function weather(s: number, y: number, time: number, reduced: boolean, x = 0, liftProgress = s < lift.center ? 0 : 1) {
  liftProgress = clamp(liftProgress)
  const { descent, gate, entryOpen } = liftPose(liftProgress)
  const garden = 1 - descent
  const depth = depthAt(s, y, x)
  // Быстрый провал в шахту и медленный подъём по пандусу требуют разной ширины перехода.
  const range = s < 600 ? 4.5 : .82
  const water = smooth(-range, range, depth)
  const dawn = smooth(803, 895, s) * (1 - water)
  const rain = smooth(drain, drain + 9, s) * (1 - smooth(drain + 10, drainCenter, s)) * (1 - water)
  const spray = smooth(437, drain + 7, s) * (1 - smooth(drain + 13, drainCenter + 10, s))
  const night = clamp(1 - garden - dawn - water)
  // Одиночные вспышки; только часть разрядов пробивается сквозь дымку.
  const elapsed = time + 2.8
  const series = Math.floor(elapsed / 16)
  const cycle = elapsed - 16 * series
  const beat = cycle>=10.48 ? 2 : cycle>=4.35 ? 1 : 0
  const phase = cycle - (beat===2 ? 10.48 : beat===1 ? 4.35 : 0)
  const strength = (beat===1 ? .78 : .90)
    * smooth(lift.exit, 53, s) * (1 - smooth(493, drain, s)) * night
  const pulse = smooth(0,.098,phase)*(1-smooth(.128,.83,phase))
  const flash = reduced ? 0 : strength*pulse
  const showBolt = beat===0 || (beat===2 && series%2===1)
  const bolt = !reduced && showBolt && strength>.17
    ? strength*smooth(.022,.095,phase)*(1-smooth(.125,.37,phase)) : 0
  const bearing = .23*Math.sin((series*3+beat)*2.399+.8)
  const storm = phase<.92 && strength>.17 ? { id:series*3+beat, age:phase, bearing, strength } : null
  return { s, depth, garden, night, water, dawn, rain, spray, flash, bolt, storm, descent, gate, entryOpen, liftProgress }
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
  if (-z > streamStart && -z < drain) return Math.abs(x) < 6
  return -z > 804 && y < waterLevel + .05 && y > waterLevel - 1.7
}
