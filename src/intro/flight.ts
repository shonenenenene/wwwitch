export const flightDuration = 3
export const landingDuration = 1.35

// Наблюдение и высадка идут по разным часам. Сколько бы ни стояло меню,
// дрон не снижается до команды. Ось взгляда всегда вертикальна.
export function droneView(seconds: number, portrait: boolean, reduced = false, landing = 0) {
  const t = reduced ? 1 : Math.max(0, Math.min(1, seconds / flightDuration))
  const travel = (1 - t) * (1 - t*t)
  const k = Math.max(0, Math.min(1, landing / landingDuration))
  const descent = k*k*(3 - 2*k)
  const offset = Math.max(0, 1 - k*1.6)
  return {
    x: 16 * travel,
    y: 108 * Math.pow(4 / 108, descent),
    z: 61 * travel,
    pitch: -Math.PI / 2,
    fov: portrait ? 61 : 46,
    offsetX: portrait || !offset ? 0 : -.225 * offset,
    offsetY: portrait ? .23 * offset : .015 * offset,
    found: t === 1,
  }
}
