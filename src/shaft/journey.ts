import { clamp, depthAt, drain, drainCenter, lift, liftPose, smooth, streamStart, waterfall, waterLevel } from './route.ts'

const strikes=[0,4.35,7.92,12.63]

export function weather(s: number, y: number, time: number, reduced: boolean, x = 0, liftProgress = s < lift.center ? 0 : 1) {
  liftProgress = clamp(liftProgress)
  const { descent, gate, entryOpen } = liftPose(liftProgress)
  const garden = 1 - descent
  const depth = depthAt(s, y, x)
  // Быстрый провал в шахту и выход из трубы требуют разной ширины перехода.
  const range = s < 600 ? 2.2 : .82
  const water = smooth(-range, range, depth)
  const dawn = smooth(790, waterfall.lip, s) * (1 - water)
  const rain = smooth(246, 281, s) * (1 - smooth(drain + 10, drainCenter, s)) * (1 - water)
  const mist = smooth(waterfall.lip-5,waterfall.lip+3,s) * (1-smooth(waterfall.impact,waterfall.pool+8,s))
  const spray = smooth(437, drain + 7, s) * (1 - smooth(drain + 13, drainCenter + 10, s))
    + mist*(.16+.50*smooth(waterfall.lip+16,waterfall.impact,s))
  const night = clamp(1 - garden - dawn - water)
  // Одиночные вспышки; только часть разрядов пробивается сквозь дымку.
  const elapsed = time + 2.8
  const series = Math.floor(elapsed / 16)
  const cycle = elapsed - 16 * series
  let beat=0
  while(beat+1<strikes.length && cycle>=strikes[beat+1])beat++
  const phase = cycle-strikes[beat]
  const id = series*strikes.length+beat
  const strength = (beat===1 ? .78 : .90)
    * smooth(lift.exit, 53, s) * (1 - smooth(493, drain, s)) * night
  const pulse = smooth(0,.098,phase)*(1-smooth(.16,.89,phase))
  const flash = reduced ? 0 : strength*pulse
  const showBolt = beat===0 || beat===2 || (beat===3 && series%2===1)
  const bolt = !reduced && showBolt && strength>.17
    ? strength*smooth(.022,.095,phase)*(1-smooth(.125,.37,phase)) : 0
  const bearing = .23*Math.sin(id*2.399+.8)
  const storm = phase<.92 && strength>.17 ? { id, age:phase, bearing, strength } : null
  return { s, depth, garden, night, water, dawn, rain, spray, flash, bolt, storm, descent, gate, entryOpen, liftProgress }
}

export type Weather = ReturnType<typeof weather>

// A single longer discharge on approach. Rearm only after returning to the earlier tunnel.
export function createLanceCue(){
  let age=-1
  return (w:Weather,dt:number,reduced:boolean)=>{
    if(w.s<280)age=-1
    if(reduced||w.s>340)return
    if(age<0 && w.s>=315 && w.s<325)age=0
    if(age<0 || age>1.82)return
    const pulse=smooth(0,.13,age)*(1-smooth(.53,1.82,age))
    w.flash=Math.max(w.flash,1.62*pulse)
    w.bolt=Math.max(w.bolt,pulse)
    w.storm={id:-714,age,bearing:-.26,strength:1.28}
    age+=dt
  }
}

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
