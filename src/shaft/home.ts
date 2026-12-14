// Общие размеры вагончика для модели, движения и действий у предметов.
export const cabin = { half: 3.42, front: -2.2, back: 2.8, door: .9, deck: -2.46 }
export const desk = { x: -1.94, z: -1.58, width: 1.94, depth: .98 }
export const tree = { x: 2.34, z: -2.96, width: 1.7, depth: .92 }
const { half, front, back, door } = cabin
export const homeWalls = [
  ...[-1, 1].flatMap(side => [
    [side * half, (front + back) / 2, .14, back - front],
    [side * (half + door) / 2, front, half - door, .14],
  ]),
  [0, back, half * 2, .14],
  [desk.x, desk.z, desk.width, desk.depth],
  [tree.x, tree.z, tree.width, tree.depth],
  [-1.86, 2.16, 2.66, 1.04],
  [2.78, 2.13, .94, 1.08],
]

export function nearby(x: number, z: number) {
  if (z > front && (z >= back || Math.abs(x) >= half)) return null
  if (z > front && Math.hypot(x - desk.x, z - desk.z) < 2.65) return 'desk'
  if (Math.hypot(x - tree.x, z - tree.z) < 2.05) return 'tree'
  return null
}
