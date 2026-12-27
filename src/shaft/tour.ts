import { basinHeight, inletAxis, clamp, drain, end, exit, heading, lift, routeAt, smooth, waterfall } from './route.ts'

import { starterView, starterHeight } from './starter.ts'

export type Mode = 'title' | 'landing' | 'play' | 'tour' | 'pause' | 'finish'
const extraDescent = lift.seconds - 3.6
export const duration = 60 + extraDescent
export const liftStart = 5.6
const liftEnd = liftStart + lift.seconds
// The first electrical surge coincides with the view over the circuit board.
export const tourCircuitTime = (time:number)=>time-(33+extraDescent)

export function usesTourCamera(mode: Mode, source: 'play' | 'tour') {
  return mode === 'tour' || (mode === 'finish' && source === 'tour')
}

// Время, место, высота взгляда над горизонтом, поворот в радианах.
// На время спуска камера остаётся в центре платформы.
const keys = [
  [0, 0, .04, 0], [3.6, 14, .04, 0], [liftStart, lift.center, -.12, 0],
  [liftStart + lift.seconds * .49, lift.center, -.22, 0], [liftEnd, lift.center, -.05, 0],
  ...[
  [9.9, 37, .04, 0], [12.4, 126, .36, -.22], [14.9, 214, .18, .16],
  [18, 336, .09, 0], [22, 474, -.29, 0], [23.3, 500, -.44, 0],
  [23.9, drain, -.52, 0], [24.8, 515, -1.02, .04],
  [25.6, 525, -1.32, .01], [26.4, 535, .11, 0],
  [29.5, 587, .23, 0], [31.3, 612, .04, .39], [33, 642, -.51, 1.18],
  [34.4, 664, .22, -1.12], [36.35, 694, .12, -1.46], [38, 720, .02, -1.64],
  [39.8, 743, -.42, 1.13], [41.8, 789, .32, 0],
  [43.3, waterfall.lip, -.21, 0], [44.8, 839.5, -.8, -.06],
  [46.4, waterfall.impact, -.72, 0], [47, waterfall.pool, .13, 0],
  [48.5, exit, .33, 0], [51, 905, .38, .29], [54, 934, .36, -.42],
  [57, 965, .59, .28], [59, 985, .48, -.04], [60, end, .39, -.17],
  ].map(([t,s,pitch,yaw])=>[t+extraDescent,s,pitch,yaw]),
]

export function advanceTour(t: number, dt: number, mode: Mode, hidden: boolean) {
  return mode === 'tour' && !hidden ? Math.min(duration, t + dt) : t
}

export function tourView(t: number, reduced = false) {
  if (reduced) {
    t = [0, 4, 6, 8, 10, 12, ...[10, 12, 15, 20, 23, 24, 26, 30, 34, 38, 43, 48, 53, 56, 60].map(t=>t+extraDescent)]
      .filter(mark => mark <= t).at(-1) ?? 0
  }
  if (t < liftStart) {
    const p = starterView(t / liftStart)
    return { s: -p.z || 0, x: p.x, y: starterHeight(p.x,p.z,true)+1.7, liftProgress: 0, pitch: .04, yaw: p.yaw }
  }
  const i = keys.findIndex(k => k[0] > t)
  const b = i < 0 ? keys.at(-1)! : keys[i]
  const a = i < 0 ? b : keys[Math.max(i - 1, 0)]
  const f = clamp((t - a[0]) / (b[0] - a[0] || 1))
  const blend = smooth(0, 1, f)
  const s = a[1] + (b[1] - a[1]) * f
  const liftProgress = clamp((t - liftStart) / lift.seconds)
  const p = routeAt(s, liftProgress)
  const elbow=s>=520 && s<535 ? inletAxis(s) : null
  const descent=s>=drain && s<520 ? (s-drain)/15 : 0
  return {
    s:elbow?-elbow.z:s+descent*5, x:p.x,
    y:elbow?elbow.y:descent?basinHeight(20*(1-descent))+1.64-1.58*smooth(.45,1,descent):p.y+1.7, liftProgress,
    pitch: a[2] + (b[2] - a[2]) * blend,
    yaw: (heading(s - 9) + heading(s) + heading(s + 8)) / 3 + a[3] + (b[3] - a[3]) * blend,
  }
}
