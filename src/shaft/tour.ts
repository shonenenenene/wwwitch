import { clamp, drain, edge, end, exit, heading, routeAt, smooth } from './route.ts'

export type Mode = 'title' | 'play' | 'tour' | 'pause' | 'finish'
export const duration = 60

export function usesTourCamera(mode: Mode, source: 'play' | 'tour') {
  return mode === 'tour' || (mode === 'finish' && source === 'tour')
}

// Время, место, высота взгляда над горизонтом, поворот в радианах.
// Камера замедляется на кромках и смотрит вверх на пролёты.
const keys = [
  [0, 0, .04, 0], [4, 14, .08, 0], [6, edge, -.3, 0],
  [7.6, 34, .05, 0], [11, 126, .42, -.14], [14, 214, .18, .16],
  [18, 336, .09, 0], [22, 474, .08, 0], [23.3, 500, -.08, 0],
  [23.9, drain, -.52, 0], [24.8, 515, -1.02, .04],
  [25.6, 525, -.48, .01], [26.4, 535, .11, 0], [28.8,602,.26,-.53],
  [30, 630, .54, -.1], [31.45,651,.83,-.2], [34, 711, .32, .15],
  [38, 805, .34, 0], [42, exit, .18, 0], [44, 920, .12, .08],
  [48, 1030, .31, .04], [53, 1170, .22, -.17], [56, 1256, .18, 0],
  [59, 1315, .08, 0], [duration, end, .095, 0],
]
export function advanceTour(t: number, dt: number, mode: Mode, hidden: boolean) {
  return mode === 'tour' && !hidden ? Math.min(duration, t + dt) : t
}

export function tourView(t: number, reduced = false) {
  if (reduced) {
    t = [0, 4, 8, 11, 15, 20, 23, 24, 26, 30, 34, 38, 43, 48, 53, 56, 60]
      .filter(mark => mark <= t).at(-1) ?? 0
  }
  const i = keys.findIndex(k => k[0] > t)
  const b = i < 0 ? keys.at(-1)! : keys[i]
  const a = i < 0 ? b : keys[Math.max(i - 1, 0)]
  const f = clamp((t - a[0]) / (b[0] - a[0] || 1))
  const blend = smooth(0, 1, f)
  const s = a[1] + (b[1] - a[1]) * f
  const p = routeAt(s)
  return {
    s, x: p.x, y: p.y + 1.7,
    pitch: a[2] + (b[2] - a[2]) * blend,
    yaw: (heading(s - 9) + heading(s) + heading(s + 8)) / 3 + a[3] + (b[3] - a[3]) * blend,
  }
}
