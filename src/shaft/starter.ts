export const homeX = 25
export const homeZ = 2.35
export const transformer = { x:29.4, z:30.5 }
export const islandRadius = 11.6
export const risers=3, tread=.4, rise=.18
export const deckHeight=risers*rise
export const stairRun=(risers-1)*tread

// Расстояние от верхней кромки, общее для северного и восточного выходов.
export function starterHeight(x:number,z:number,smooth=false){
  const distance=Math.max(-z,x-homeX)-islandRadius
  const down=smooth ? distance/tread+.5 : Math.floor(distance/tread)+1
  return rise*(risers-Math.min(risers,Math.max(0,down)))
}
export const spineZ = -16
export const gateX = -20.8
export const bulkheadX = 47.4
// Воротам и обзору с острова нужна плоскость портала. Подвижный настил
// начинается глубже, чтобы середина кабины пришлась точно на ось башни.
const axis = 31.4
export const lift = {
  portal: 22, entry: axis-3, center: axis, exit: axis+3,
  width: 5, bottom: -12, seconds: 3.6,
}

export const approach = [
  { x0: 22.4, x1: 28.4, z0: -18.8, z1: -8.7 },
  { x0: -21, x1: 28.4, z0: -19, z1: -13 },
  { x0: -lift.width/2, x1: lift.width/2, z0: -lift.entry, z1: -15.4 },
  { x0: 34, x1: 48, z0: -4, z1: 2 },
] as const

export function starterFloor(x: number, z: number) {
  return Math.hypot(x - homeX, z) <= islandRadius - .22 ||
    approach.some(a => x >= a.x0 + .22 && x <= a.x1 - .22 && z >= a.z0 + .22 && z <= a.z1 - .22) ||
    (Math.abs(x) <= lift.width/2-.25 && z >= -lift.exit && z <= -lift.portal)
}

export const starterPath = [[homeX,homeZ],[homeX,spineZ+.2],[.35,spineZ],[0,-lift.center]] as const

// Arc-length sampling keeps the tour out of the empty space inside the L.
export function starterView(t: number) {
  const segments = starterPath.slice(1).map(([x,z],i) =>
    Math.hypot(x - starterPath[i][0], z - starterPath[i][1]))
  const total = segments.reduce((a,b)=>a+b,0)
  const point = (fraction: number) => {
    let left = Math.min(1, Math.max(0, fraction)) * total
    for (let i=0;i<segments.length;i++) {
      const length = segments[i]
      if(left <= length || i===segments.length-1) {
        const [x,z]=starterPath[i], [nx,nz]=starterPath[i+1]
        const k=Math.min(1,left/length)
        return { x:x+(nx-x)*k, z:z+(nz-z)*k }
      }
      left-=length
    }
    return { x: 0, z: -lift.center }
  }
  const p=point(t), a=point(t-.025), b=point(t+.04)
  return {...p,yaw:Math.atan2(a.x-b.x,a.z-b.z)}
}
