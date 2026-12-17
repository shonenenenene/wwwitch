import type { Vector3 } from 'three'
import { cabin, desk, diningChairs, furniture } from '../../src/shaft/home.ts'

const { half, front, back, height } = cabin
const blockers = [...Object.values(furniture), ...diningChairs, [desk.x, desk.z, desk.width, desk.depth]]
const lamps = [-2.84, 0, 2.84]

// Прямоугольники основания предметов на столах, в метрах.
const equipment = [
  [-3.241,-1.844,.195,.224], [-2.688,-1.85,.604,.436], [-2.688,-1.47,.582,.212],
  [-2.18,-1.478,.349,.29], [-1.203,-1.55,.345,.27], [-1.297,-1.936,.272,.24], [-1.58,-1.972,.12,.112],
  [-1.69,-1.831,.32,.2], [-2.043,-1.937,.228,.212], [-1.834,-1.505,.1,.1],
  [-.819,1.1,.539,.385], [-.418,.957,.16,.16], [.085,1.031,.368,.346],
  [-1.57,1.02,.583,.484], [3.93,.97,.514,.352,.72],
]

function contactShadow(x:number, z:number, obstacles:number[][], radius:number) {
  let distance = radius
  for (const [cx,cz,w,d,yaw=0] of obstacles) {
    const c=Math.cos(yaw), s=Math.sin(yaw)
    const dx = Math.max(0, Math.abs((x-cx)*c-(z-cz)*s)-w/2)
    if (dx >= distance) continue
    const dz = Math.max(0, Math.abs((z-cz)*c+(x-cx)*s)-d/2)
    distance = Math.min(distance, Math.sqrt(dx*dx+dz*dz))
  }
  return 1 - .82*(1-distance/radius)**2
}

// Статический свет вагончика. Цвет вычисляется один раз на вершинах.
// Блики бассейна и тени от бетонных балок с улицы не проходят сквозь крышу.
export function light(x: number, y: number, z: number, n: Vector3, table = false) {
  if (z < front - .03 || z > back + .03 || Math.abs(x) > half + .03 || y > height + .02) {
    const porch = Math.max(0, 1 - Math.abs(x) * .78) * Math.max(0, 1 - Math.abs(z-front) * .55)
    const eaves = Math.min(1,Math.max(0,(height-y)/.32))
    return (.46 + n.y * .3 + n.x * .085 - n.z * .09) * (1 - porch * .59)
      * (.57 + Math.min(.43,y*.43)) * (y > height ? 1 : .53 + .47*eaves)
  }
  const wall = Math.min(half - .08 - Math.abs(x), z-front-.08, back-.08-z)
  let level = .18 + .1*n.y
  for (const lx of lamps) {
    const dx = lx-x, dy = 2.54-y, dz = -.39-z
    const d2 = dx*dx + dy*dy + dz*dz
    const diffuse = Math.max(0, (n.x*dx+n.y*dy+n.z*dz)/Math.sqrt(d2+.18))
    level += (1.12 + diffuse*2.55)/(1.46+d2)
  }
  const corner = Math.min(half - .08 - Math.abs(x), z-front-.08, back-.08-z, y, height-y)
  const contact = Math.max(0, Math.min(1, corner/.15))
  if (Math.abs(n.y) < .99) {
    level *= .68 + .32*Math.min(1, y/.65)
    const edge = Math.abs(n.x) > .99 ? Math.min(z-front-.08,back-.08-z) : half-.08-Math.abs(x)
    level *= .65 + .35*Math.min(1,Math.max(0,Math.min(edge,height-y))/.24)
  } else {
    level *= .67 + .33*Math.max(0,Math.min(1,wall/.21))
  }
  if (y < .04 && n.y > .99) level *= contactShadow(x,z,blockers,.58)
  if (table) level *= contactShadow(x,z,equipment,.19)
  if (Math.abs(n.z) > .99 && wall < .1) {
    const ceilingShadow = Math.max(0,1-(height-y)/.42)
    level *= 1-.34*ceilingShadow
    if(z > 1.26 && Math.abs(x) < 1.16) level *= .68+.32*Math.min(1,Math.abs(y-1.08)*1.6)
  }
  return level * (.93 + .07*contact)
}
