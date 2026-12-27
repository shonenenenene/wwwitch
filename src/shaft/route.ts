import { blackNodes } from './blackRoute.ts'
import { homeWalls } from './home.ts'
import { yardWalls } from './repairYard.ts'
import { bulkheadX, gateX, homeX, homeZ, lift, spineZ } from './starter.ts'

// Метры вдоль оси −Z. Единый профиль для коллизий, геометрии и автотура.
export { lift }
export const drain = 505
export const drainCenter = drain + 20
export const waterLevel = -38
export const streamStart = 456
export const tubeDiameter = 14.4
export const waterfall = { lip:822, impact:858, pool:866, height:46.7, speed:11.67 }
export const exit = 884
export const stairTop = 901
export const end = 988
export const layers = ['Вагончик', 'Чёрная шахта', 'Утилизация', 'После грозы']

// Этим профилем задаются вершины воронки, положение камеры относительно
// поверхности и момент переключения звука. Глубина чаши в центре — 11 м.
export function basinHeight(radius: number) {
  const bowl = 1 - smooth(0, 15, radius)
  return waterLevel - 11 * bowl * bowl
}

// Section through the inlet bell and the quarter-turn below it. The water
// carries the camera along the centreline, including the vertical portion.
export function inletAxis(progress:number){
  const bend=clamp((progress-525)/10)*Math.PI*.5
  return {
    z:-drainCenter-10*(1-Math.cos(bend)),
    y:-58.3+Math.max(0,525-progress)*1.872-10*Math.sin(bend),
    bend,
  }
}

export function depthAt(s: number, y: number, x: number) {
  // Inside the suspended conduit immersion depends on the outlet, not sea level.
  if (s >= 574) return Math.max(waterLevel - y, Math.min(12, waterfall.lip - s))
  return basinHeight(Math.hypot(s - drainCenter, x)) - y
}

export function layerAt(s: number, y = routeAt(s).y + 1.7, x = 0) {
  if (s < lift.entry || (s < lift.center && y > lift.bottom + 5)) return 0
  if (s >= waterfall.lip) return s < exit ? 2 : 3
  if (depthAt(s, y, x) > 0) return 2
  return s < drainCenter + 10 ? 1 : 3
}

export function clamp(v: number, min = 0, max = 1) {
  return Math.max(min, Math.min(max, v))
}

export function smooth(a: number, b: number, v: number) {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}

// Сначала закрывается вход со стороны острова. Обе пары створок остаются закрыты на всём ходу.
export function liftPose(progress: number) {
  const entryOpen = 1 - smooth(0, .12, progress)
  const descent = smooth(.12, .86, progress)
  return { y: lift.bottom * descent, entryOpen, gate: smooth(.86, 1, progress), descent }
}

type Border = 'wall' | 'rail' | 'free' | 'lift' | 'drop'
type Node = [s: number, x: number, y: number, width: number, border: Border]
const nodes: Node[] = [
  [-9, 0, 0, 15, 'wall'], [7, 0, 0, 15, 'wall'], [13, 0, 0, 5, 'wall'],
  [lift.entry, 0, 0, lift.width, 'lift'], [lift.exit, 0, lift.bottom, lift.width, 'wall'],
  ...blackNodes(lift.bottom),
  // The pressurised horizontal intake widens before the transparent rising main.
  [535, 0, -70, tubeDiameter, 'wall'], [574, 0, -70, tubeDiameter, 'wall'],
  [596, 0, -64, tubeDiameter, 'wall'], [796, 0, 5, tubeDiameter, 'wall'],
  [800, 0, 6, tubeDiameter, 'wall'], [810, 0, 7, tubeDiameter, 'wall'],
  [waterfall.lip, 0, waterLevel + waterfall.height - 1.7, tubeDiameter, 'free'],
  [waterfall.impact, 0, waterLevel - 1.7, 16, 'free'],
  [waterfall.pool, 0, -44, 16, 'free'], [874, 0, -42.6, 12, 'wall'],
  [exit, 0, -39.7, 6, 'rail'], [stairTop, 0, -34, 11, 'rail'], [913, 0, -34, 11, 'rail'],
  [929, -6, -32, 6, 'rail'], [951, -6, -30, 6, 'rail'],
  [971, 0, -29, 13, 'rail'], [end + 8, 0, -29, 19, 'rail'],
]

export const sections = nodes.slice(0, -1).map(([s, x, y, width, border], i) => {
  const [to, tx, ty, tw] = nodes[i + 1]
  return { s, x, y, width, border, to, tx, ty, tw }
})

export function routeAt(s: number, liftProgress = s < lift.center ? 0 : 1) {
  const span = sections.find(a => a.to > s) ?? sections[sections.length - 1]
  const t = clamp((s - span.s) / (span.to - span.s))
  // Подхваченный потоком игрок сначала ускоряется, затем тормозит в воде.
  const k = span.s === waterfall.lip ? t*t
    : span.s === waterfall.impact ? t*(2-t)
    : span.border === 'drop' ? smooth(0, 1, t) : t
  return {
    x: span.x + (span.tx - span.x) * t,
    y: span.border === 'lift' ? liftPose(liftProgress).y : span.y + (span.ty - span.y) * k,
    width: span.width + (span.tw - span.width) * t,
    span,
  }
}

// Centred on the lookout, about 5.5 m short of its end rail.
const lanternS=end+2.3, lookout=routeAt(lanternS)
export const finalLantern={x:lookout.x,y:lookout.y,z:-lanternS,yaw:Math.PI/2}

export const checkpoints = [0, lift.center, 124, 191, 289, 353, 419, 479, 548, 607, 702, 805, 892, 902, 934, 971]

export function checkpointAt(s:number){
  for(let i=checkpoints.length-1;i>=0;i--)if(s>=checkpoints[i])return i
  return 0
}

// x, z, ширина, глубина и необязательный угол поворота во дворе.
export const courtyardWalls = [
  ...homeWalls.map(([x,z,w,d,yaw=0]) => [x+homeX,z+homeZ,w,d,yaw]),
  ...yardWalls,
  [gateX-.10, spineZ, .20, 6], [bulkheadX+.3, -1, .60, 6],
]

export function heading(s: number) {
  return Math.atan2(routeAt(s).x - routeAt(s + 8).x, 8)
}
