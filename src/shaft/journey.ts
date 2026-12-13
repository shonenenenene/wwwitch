import { clamp, drain, smooth, waterLevel } from './route.ts'

export function weather(s: number, y: number, time: number, reduced: boolean) {
  const garden = 1 - smooth(17, 33, s)
  const water = smooth(waterLevel + .45, waterLevel - 1.15, y)
  const dawn = smooth(803, 895, s) * (1 - water)
  const rain = smooth(285, 365, s) * (1 - smooth(drain + 9, drain + 17, s)) * (1 - water)
  const spray = smooth(450, drain + 10, s) * (1 - smooth(drain + 10, drain + 22, s))
  const night = clamp(1 - garden - dawn - water)
  const storm = (time + 2.8) % 12
  const flash = reduced ? 0 : (1 - smooth(0, .66, storm)) * night * smooth(70, 165, s)
  return { garden, night, water, dawn, rain, spray, flash }
}

export type Weather = ReturnType<typeof weather>

// Дальний силуэт движется и когда зритель остановился, но не проходит мимо заранее.
export function shadowPosition(s: number, time: number) {
  return 22 + (s - 647) * 1.65 + Math.sin(time * .35) * 5
}
