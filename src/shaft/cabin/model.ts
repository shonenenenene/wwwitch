import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three'
import type { XYZ } from '../batch'
import { cabin, desk, diningChairs, furniture } from '../home.ts'
import { regions } from './regions.ts'

type Finish = keyof typeof regions | number
const { half, front, back, height } = cabin
const tint = new Color()
const blockers = [...Object.values(furniture), ...diningChairs, [desk.x, desk.z, desk.width, desk.depth]]
const lamps = [-2.84, 0, 2.84]

// Прямоугольники основания предметов на столах, в метрах.
const equipment = [
  [-3.23,-1.827,.252,.432], [-2.688,-1.79,.379,.216], [-2.677,-1.47,.615,.174],
  [-2.18,-1.478,.349,.29], [-1.203,-1.55,.345,.27], [-1.297,-1.936,.272,.24], [-1.58,-1.972,.12,.112],
  [-1.69,-1.831,.32,.2], [-2.043,-1.937,.228,.212], [-1.834,-1.505,.1,.1],
  [-.819,1.1,.539,.385], [-.418,.957,.16,.16], [.085,1.031,.368,.346],
  [-1.57,1.02,.583,.484], [3.93,.97,.392,.23],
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
function light(x: number, y: number, z: number, n: Vector3, table = false) {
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

// Единый буфер для обшивки, мебели и мелких деталей, одна карта материалов.
export class CabinMesh {
  private positions: number[] = []
  private colors: number[] = []
  private uv: number[] = []
  private indices: number[] = []

  face(a: XYZ, b: XYZ, c: XYZ, d: XYZ, finish: Finish, shade = 1) {
    const origin = new Vector3(...a)
    const u = new Vector3(...b).sub(origin), v = new Vector3(...d).sub(origin)
    const n = new Vector3().crossVectors(u,v).normalize()
    const base = this.positions.length / 3
    const [left,top,right,bottom] = regions[typeof finish === 'number' ? 'white' : finish]
    tint.setHex(typeof finish === 'number' ? finish : 0xffffff)
    const lit = finish === 0xfff9df || finish === 0xff4924
    const table = a[1] > .74 && a[1] < .98 && n.y > .99 && u.length() > .7 && v.length() > .44
    const thin = Math.min(u.length(), v.length()) < .08
    const step = table ? .05 : thin ? .95 : a[1] < .04 && n.y > .99 ? .12 : .33
    const w = Math.ceil(u.length()/step), h = Math.ceil(v.length()/step)
    for (let j=0; j<=h; j++) for (let i=0; i<=w; i++) {
      const fx = i/w, fy = j/h
      const x = (a[0]*(1-fx)+b[0]*fx)*(1-fy)+(d[0]*(1-fx)+c[0]*fx)*fy
      const y = (a[1]*(1-fx)+b[1]*fx)*(1-fy)+(d[1]*(1-fx)+c[1]*fx)*fy
      const z = (a[2]*(1-fx)+b[2]*fx)*(1-fy)+(d[2]*(1-fx)+c[2]*fx)*fy
      const k = lit ? 1 : light(x,y,z,n,table)*shade
      this.positions.push(x,y,z)
      const indoors = Math.abs(x) < half && z > front && z < back
      this.colors.push(tint.r*k, tint.g*k, tint.b*k*(indoors ? .94 : 1.08))
      // Общая высота профиля обшивки над и под каждым проёмом.
      const row = finish === 'siding' ? (y-.41)/(height-.41) : fy
      this.uv.push((left+(right-left)*fx)/1024, 1-(bottom+(top-bottom)*row)/1024)
      if (i===w || j===h) continue
      const q = base + j*(w+1)+i
      this.indices.push(q,q+1,q+w+2, q,q+w+2,q+w+1)
    }
  }

  // Знак ширины задаёт сторону, с которой читается рисунок.
  panel(x:number,y:number,z:number,w:number,h:number,finish:Finish,shade=1) {
    this.face([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],finish,shade)
  }
  end(x:number,y:number,z:number,d:number,h:number,finish:Finish,shade=1) {
    this.face([x,y-h/2,z+d/2],[x,y-h/2,z-d/2],[x,y+h/2,z-d/2],[x,y+h/2,z+d/2],finish,shade)
  }
  top(x:number,y:number,z:number,w:number,d:number,finish:Finish,shade=1) {
    this.face([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],finish,shade)
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,f:Finish,shade=1) {
    this.panel(x,y,z+d/2,w,h,f,shade)
    this.panel(x,y,z-d/2,-w,h,f,shade)
    this.end(x+w/2,y,z,d,h,f,shade)
    this.end(x-w/2,y,z,-d,h,f,shade)
    this.top(x,y+h/2,z,w,d,f,shade)
    this.top(x,y-h/2,z,-w,d,f,shade)
  }
  rod(a:XYZ,b:XYZ,r:number,f:Finish,segments=5,topRadius=r) {
    const from = new Vector3(...a), to = new Vector3(...b)
    const axis = to.clone().sub(from).normalize()
    const u = new Vector3(0,1,0)
    if (Math.abs(axis.y) > .96) u.set(1,0,0)
    u.cross(axis).normalize()
    const v = axis.clone().cross(u)
    const ring = Array.from({length:segments},(_,i) => {
      const angle = 2*Math.PI*i/segments
      return u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(v,Math.sin(angle))
    })
    for (let i=0; i<segments; i++) {
      const j = (i+1)%segments
      const p = from.clone().addScaledVector(ring[i],r).toArray()
      const q = from.clone().addScaledVector(ring[j],r).toArray()
      const s = to.clone().addScaledVector(ring[j],topRadius).toArray()
      const t = to.clone().addScaledVector(ring[i],topRadius).toArray()
      this.face(p,q,s,t,f)
    }
    // Крышки цилиндра собираются веером, с непрерывным рисунком на столешнице.
    const [left,top,right,bottom] = regions[typeof f === 'number' ? 'white' : f]
    tint.setHex(typeof f === 'number' ? f : 0xffffff)
    for (const sign of [-1,1]) {
      const center = sign === 1 ? to : from
      const radius = sign === 1 ? topRadius : r
      const normal = axis.clone().multiplyScalar(sign)
      const base = this.positions.length/3
      for (let i=0;i<segments;i++) {
        const point = center.clone().addScaledVector(ring[i],radius)
        const k = light(point.x,point.y,point.z,normal)
        this.positions.push(point.x,point.y,point.z)
        this.colors.push(tint.r*k,tint.g*k,tint.b*k)
        this.uv.push((left+(right-left)*(.5+ring[i].x*.5))/1024,
          1-(top+(bottom-top)*(.5+ring[i].z*.5))/1024)
        if (i>=2) this.indices.push(base,base+i-1,base+i)
      }
    }
  }

  geometry() {
    const g = new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(this.positions,3))
    g.setAttribute('color',new Float32BufferAttribute(this.colors,3))
    g.setAttribute('uv',new Float32BufferAttribute(this.uv,2))
    g.setIndex(this.indices)
    return g
  }
}
