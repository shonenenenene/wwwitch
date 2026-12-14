import { homeX, homeZ } from './starter.ts'
import { underShed, yardInteraction } from './repairYard.ts'

// Вход со двора направлен вдоль +Z. Справа от входящего находится −X.
export const cabin = { half: 4.52, front: -2.2, back: 1.42, door: .64, deck: -2.46, height: 2.64 }
export const porch = { half: .92, end: -3.72 }
export const desk = { x: -2.22, z: -1.69, width: 2.52, depth: .84 }
export const furniture = {
  kitchen: [0, 1, 2.2, .66],
  bench: [-3.23, .95, 2.38, .77],
  printer: [-1.57, 1.02, .86, .62],
  sofa: [2.28, .925, 2.26, .81],
  tv: [3.93, .97, .98, .72],
  wardrobe: [3.57, -1.81, 1.7, .61],
  chair: [-2.27, -.84, .54, .52],
  endTable: [-3.94, -.72, .96, .91],
  dining: [1.46, -1.72, .85, .79],
  seat: [1.34, -1.09, .47, .45],
  stool: [.92, -1.74, .4, .45],
} satisfies Record<string, [number, number, number, number]>

const { half, front, back, door } = cabin
export const homeWalls = [
  ...[-1, 1].flatMap(side => [
    [side * half, (front + back) / 2, .16, back - front],
    [side * (half + door) / 2, front, half - door, .16],
    [side * porch.half, porch.end, .065, .065],
  ]),
  [-door, front - .71, .06, 1.26], // открытая наружу дверь
  [0, back, half * 2, .16],
  [desk.x, desk.z, desk.width, desk.depth],
  ...Object.values(furniture),
]

// Высота ног с учётом камеры на 1,7 м, покачивания и светильников.
export function jumpLimit(x: number, z: number) {
  if (underShed(x + homeX,z)) return .49
  z -= homeZ
  if (Math.abs(x) < porch.half + .18 && z > porch.end - .28 && z < front + .32) return .38
  if (Math.abs(x) < half + .12 && z > front - .15 && z < back + .12) return .69
  return Infinity
}

export function nearby(x: number, z: number) {
  const local = x-homeX, localZ = z-homeZ
  if (localZ > front && localZ < back && Math.abs(local) < half) {
    return Math.hypot(local-desk.x,localZ-desk.z)<2.84 ? 'desk' : null
  }
  return yardInteraction(x,z)
}
