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
export const exit = 884
export const end = 1320
export const layers = ['Вагончик', 'Чёрная шахта', 'Глубина', 'После грозы']

// Этим профилем задаются вершины воронки, положение камеры относительно
// поверхности и момент переключения звука. Глубина чаши в центре — 11 м.
export function basinHeight(radius: number) {
  const bowl = 1 - smooth(0, 15, radius)
  return waterLevel - 11 * bowl * bowl
}

export function depthAt(s: number, y: number, x: number) {
  return basinHeight(Math.hypot(s - drainCenter, x)) - y
}

export function layerAt(s: number, y = routeAt(s).y + 1.7, x = 0) {
  if (s < lift.entry || (s < lift.center && y > lift.bottom + 5)) return 0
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
  // В Глубине высота — опорная линия свободного погружения и автотура.
  [535, 0, -70, 5.6, 'wall'], [552, 0, -70, 5.6, 'wall'],
  [566, 3, -69, 5.6, 'wall'], [572, 3, -69, 6.2, 'wall'],
  [592, 9, -64, 37, 'wall'], [621, 20, -62, 52, 'wall'],
  [659, 20, -62, 52, 'wall'], [689, 6, -72, 20, 'wall'],
  [703, 0, -73, 14, 'wall'], [727, -15, -72, 43, 'wall'],
  [746, -19, -67, 56, 'wall'], [777, -19, -67, 56, 'wall'],
  [799, -9, -61, 39, 'wall'], [822, 5, -56, 20, 'wall'],
  [841, 5, -53, 12, 'wall'], [864, 0, -47, 10, 'wall'],
  [exit, 0, -39.7, 10, 'wall'],
  // Из горловины на балкон, в контрфорсы и через разрыв к свету.
  [905, 0, -34, 13, 'rail'], [936, 11, -34, 20, 'rail'],
  [955, 11, -33, 7, 'rail'], [992, -9, -28, 7, 'wall'],
  [1020, -28, -24, 8, 'wall'], [1044, -28, -24, 14, 'rail'],
  [1074, -12, -20, 7, 'rail'], [1114, 17, -10, 7, 'rail'],
  [1130, 20, -7, 8, 'rail'], [1159, 20, -7, 22, 'rail'],
  [1182, 13, -5, 7, 'rail'], [1215, -4, 1, 7, 'rail'],
  [1249, -4, 1, 8, 'wall'], [1282, 5, 3, 10, 'rail'],
  [1303, 5, 3, 14, 'rail'], [end + 8, 5, 3, 26, 'rail'],
]

export const sections = nodes.slice(0, -1).map(([s, x, y, width, border], i) => {
  const [to, tx, ty, tw] = nodes[i + 1]
  return { s, x, y, width, border, to, tx, ty, tw }
})

export function routeAt(s: number, liftProgress = s < lift.center ? 0 : 1) {
  const span = sections.find(a => a.to > s) ?? sections[sections.length - 1]
  const t = clamp((s - span.s) / (span.to - span.s))
  // Подхваченный потоком игрок сначала ускоряется, затем тормозит в воде.
  const k = span.border === 'drop' ? smooth(0, 1, t) : t
  return {
    x: span.x + (span.tx - span.x) * t,
    y: span.border === 'lift' ? liftPose(liftProgress).y : span.y + (span.ty - span.y) * k,
    width: span.width + (span.tw - span.width) * t,
    span,
  }
}

export const checkpoints = [0, lift.center, 124, 191, 289, 353, 419, 479, 548, 638, 744, 823, 912, 1022, 1163, 1255]

// x, z, ширина, глубина и необязательный угол поворота во дворе.
export const courtyardWalls = [
  ...homeWalls.map(([x,z,w,d,yaw=0]) => [x+homeX,z+homeZ,w,d,yaw]),
  ...yardWalls,
  [gateX-.10, spineZ, .20, 6], [bulkheadX+.3, -1, .60, 6],
]

export function heading(s: number) {
  return Math.atan2(routeAt(s).x - routeAt(s + 8).x, 8)
}
