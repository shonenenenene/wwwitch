import { BoxGeometry, BufferGeometry, Color, Float32BufferAttribute, Mesh, Vector3 } from 'three'
import type { Group, Material } from 'three'

const cube = new BoxGeometry()
const { position, normal, uv } = cube.attributes
const faces = cube.index!.array
const tint = new Color()
export type XYZ = [number, number, number]
type QuadTint = number | readonly [number, number, number, number]

// Статические части с общим материалом собираются в один буфер.
// Освещение граней запекается при построении, карты теней не нужны.
export class Batch {
  private positions: number[] = []
  private colors: number[] = []
  private uvs: number[] = []
  private indices: number[] = []

  box(x: number, y: number, z: number, w: number, h: number, d: number, color: number, tile = 8) {
    const base = this.positions.length / 3
    tint.setHex(color)
    for (let i = 0; i < position.count; i++) {
      const nx = normal.getX(i), ny = normal.getY(i)
      const u = nx ? d : w, v = ny ? d : h
      const light = ny === 1 ? 1.65 : ny === -1 ? .19 : nx === -1 ? 1.15 : nx === 1 ? .46 : .75
      const ao = ny ? 1 : .68 + .32 * uv.getY(i)
      const k = light * ao
      this.positions.push(x + position.getX(i) * w, y + position.getY(i) * h, z + position.getZ(i) * d)
      this.colors.push(tint.r * k, tint.g * k, tint.b * k)
      this.uvs.push(uv.getX(i) * u / tile, uv.getY(i) * v / tile)
    }
    for (const index of faces) this.indices.push(base + index)
  }

  // Use world-space UVs so tiled horizontal slabs share one continuous grid.
  planarTriangle(a: XYZ, b: XYZ, c: XYZ, color: number, tile: number) {
    const base = this.positions.length / 3
    tint.setHex(color)
    for (const [x, y, z] of [a, b, c]) {
      this.positions.push(x, y, z)
      this.colors.push(tint.r, tint.g, tint.b)
      this.uvs.push(x / tile, z / tile)
    }
    this.indices.push(base, base + 1, base + 2)
  }

  quad(a: XYZ, b: XYZ, c: XYZ, d: XYZ, color: QuadTint, u = 1, v = 1) {
    const base = this.positions.length / 3
    this.positions.push(...a, ...b, ...c, ...d)
    if(typeof color==='number'){
      tint.setHex(color)
      for(let i=0;i<4;i++)this.colors.push(tint.r,tint.g,tint.b)
    }else for(const shade of color){
      tint.setHex(shade)
      this.colors.push(tint.r,tint.g,tint.b)
    }
    this.uvs.push(0, 0, u, 0, u, v, 0, v)
    this.indices.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }

  // Прямоугольник атласа 1024², начало координат в левом верхнем углу.
  patch(center: XYZ, across: XYZ, up: XYZ, rect: readonly number[], color = 0xffffff) {
    const [x,y,z] = center
    const point = (u:number,v:number):XYZ => [
      x+across[0]*u+up[0]*v,y+across[1]*u+up[1]*v,z+across[2]*u+up[2]*v,
    ]
    this.patchCorners(point(-.5,-.5),point(.5,-.5),point(.5,.5),point(-.5,.5),rect,color)
  }

  patchCorners(bl:XYZ,br:XYZ,tr:XYZ,tl:XYZ,rect:readonly number[],color:QuadTint) {
    const [l,t,r,b] = rect.map(n=>n/1024)
    const offset = this.uvs.length
    this.quad(bl,br,tr,tl,color)
    this.uvs.splice(offset,8,l,1-b,r,1-b,r,1-t,l,1-t)
  }

  // Выпуклый контур с собственными UV внутри листа. Начало UV слева вверху.
  patchPolygon(vertices: [XYZ,number,number][],rect: readonly number[],color=0xffffff) {
    const [l,t,r,b]=rect
    const base=this.positions.length/3
    tint.setHex(color)
    for(const [p,u,v] of vertices){
      this.positions.push(...p)
      this.colors.push(tint.r,tint.g,tint.b)
      this.uvs.push((l+u*(r-l))/1024,1-(t+v*(b-t))/1024)
    }
    for(let i=2;i<vertices.length;i++)this.indices.push(base,base+i-1,base+i)
  }

  // Квадратное сечение подходит и для тонких проводов, и для раскосов моста.
  beam(a: XYZ, b: XYZ, radius: number, color: number) {
    const start = new Vector3(...a), end = new Vector3(...b)
    const axis = end.clone().sub(start).normalize()
    const right = new Vector3(0, 1, 0)
    if (Math.abs(axis.y) > .99) right.set(1, 0, 0)
    right.cross(axis).setLength(radius)
    const up = axis.clone().cross(right)
    const rim = [right, up, right.clone().negate(), up.clone().negate()]
    const corner = (p: Vector3, i: number) => p.clone().add(rim[i % 4]).toArray()
    for (let i = 0; i < 4; i++) {
      this.quad(corner(start, i), corner(start, i + 1), corner(end, i + 1), corner(end, i), color)
    }
  }

  // Поворачиваем только что добавленную деталь вокруг её оси, оставаясь в одном меше.
  rotatedY(x:number, z:number, yaw:number, build:()=>void) {
    const start=this.positions.length, c=Math.cos(yaw), s=Math.sin(yaw)
    build()
    for (let i=start; i<this.positions.length; i+=3) {
      const dx=this.positions[i]-x, dz=this.positions[i+2]-z
      this.positions[i]=x+c*dx+s*dz
      this.positions[i+2]=z-s*dx+c*dz
    }
  }

  buildGeometry() {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3))
    geometry.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    geometry.setAttribute('uv', new Float32BufferAttribute(this.uvs, 2))
    geometry.setIndex(this.indices)
    return geometry
  }

  attach(parent: Group, material: Material) {
    if (this.positions.length === 0) return
    parent.add(new Mesh(this.buildGeometry(), material))
  }
}
