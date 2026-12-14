import { homeWalls } from './home.ts'

// Метры вдоль оси −Z. Единый профиль для коллизий, геометрии и автотура.
export const lift = { entry: 22, center: 25, exit: 28, width: 5, bottom: -12, seconds: 3.6 }
export const drain = 505
export const drainCenter = drain + 20
export const waterLevel = -38
export const pondLevel = -.058
export const spring = { x: 3.94, z: -9.45, lip: .83, reach: 1.11 }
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
  if (s < lift.center) return 0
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

// Время хода нормировано от 0 до 1. Ограждение уходит в пол после остановки.
export function liftPose(progress: number) {
  const descent = smooth(.04, .86, progress)
  return { y: lift.bottom * descent, gate: smooth(.86, 1, progress), descent }
}

type Border = 'wall' | 'rail' | 'free' | 'lift' | 'drop'
type Node = [s: number, x: number, y: number, width: number, border: Border]
const nodes: Node[] = [
  [-9, 0, 0, 15, 'wall'], [7, 0, 0, 15, 'wall'], [13, 0, 0, 5, 'wall'],
  [lift.entry, 0, 0, lift.width, 'lift'], [lift.exit, 0, lift.bottom, lift.width, 'wall'],
  [lift.exit + 4, 0, lift.bottom, lift.width, 'rail'], [62, 0, -12, 7, 'rail'],
  [112, 0, -12, 7, 'free'], [128, 0, -12, 32, 'free'], [137, 0, -12, 32, 'rail'],
  [185, -26, -6, 8, 'wall'], [217, -26, -6, 9, 'rail'],
  [279, 9, -14, 8, 'free'], [296, 9, -14, 40, 'free'], [308, 9, -14, 40, 'rail'],
  [344, 9, -14, 9, 'rail'], [409, -17, -17, 8, 'wall'],
  [streamStart, 0, -17, 14, 'wall'], [drain, 0, -17, 12, 'drop'],
  [535, 0, -70, 16, 'wall'], [570, 0, -70, 13, 'rail'],
  [628, 22, -70, 11, 'free'], [657, 22, -70, 24, 'rail'],
  [733, -12, -65, 12, 'wall'], [804, 0, -65, 12, 'rail'],
  [exit, 0, -39.7, 11, 'wall'], [902, 0, -35, 15, 'free'],
  [938, 0, -35, 20, 'rail'], [1010, -31, -27, 8, 'wall'],
  [1058, -31, -27, 10, 'rail'], [1150, 10, -5, 9, 'free'],
  [1180, 10, -5, 24, 'rail'], [1244, 0, 2, 8, 'wall'],
  [1286, 0, 2, 9, 'free'], [end + 8, 0, 2, 26, 'free'],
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

// x, z, ширина и глубина препятствий во дворе.
export const courtyardPier = { x: -6.53, z: -4, width: 1.94, depth: 3.2 }
export const courtyardWalls = [
  ...homeWalls,
  [spring.x, spring.z, 2.7, 1.54],
  [courtyardPier.x, courtyardPier.z, courtyardPier.width, courtyardPier.depth],
  [-3.9, -10, 2.6, 2.8],
  [-3,-11.68,1,1], [3,-11.68,1,1],
]

export function heading(s: number) {
  return Math.atan2(routeAt(s).x - routeAt(s + 8).x, 8)
}
