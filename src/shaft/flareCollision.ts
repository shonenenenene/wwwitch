import { Box3, DoubleSide, Line3, Ray, Vector3, type BufferGeometry } from 'three'
import { MeshBVH, type ExtendedTriangle } from 'three-mesh-bvh'

const flareRadius=.034, skin=.002
type Position={ x:number, y:number, z:number }
type Hit={ t:number, nx:number, ny:number, nz:number, push:number }
export type FlareCollision=((p:Position,dx:number,dy:number,dz:number,r?:number)=>Hit|null) & {
  lampProbe?:(p:Position,dx:number,dy:number,dz:number)=>number
}

// Те же треугольники, что и у видимых плит, лестниц и прутьев.
// Непрямой индекс не переставляет грани отрисовки. Никаких объектов на каждый бросок.
export function createFlareCollision(geometry:readonly BufferGeometry[]):FlareCollision{
  const options={indirect:true,maxLeafTris:10,setBoundingBox:false}
  const index=geometry.map(mesh=>new MeshBVH(mesh,options))
  const start=new Vector3(),end=new Vector3(),delta=new Vector3(),sweep=new Box3()
  const face=new Vector3(),center=new Vector3(),closest=new Vector3(),n=new Vector3()
  const toward=new Vector3(),section=new Line3(),segmentPoint=new Vector3()
  const hit:Hit={t:1,nx:0,ny:0,nz:0,push:0}
  let best=Infinity, len2=0, radius=flareRadius

  function accept(t:number,normal:Vector3,extra=0){
    if(t<0 || t>1 || t>=best || normal.dot(delta)>=-1e-8)return
    best=t
    hit.t=t
    hit.nx=normal.x;hit.ny=normal.y;hit.nz=normal.z
    hit.push=skin+extra
  }

  function triangle(tri:ExtendedTriangle){
    tri.getNormal(face)
    if(face.lengthSq()<.5)return false
    const signed=toward.subVectors(start,tri.a).dot(face)
    const velocity=delta.dot(face)
    // Плоскость даёт точное время касания даже в середине большой
    // стены; поиск только по краям такую стену мог бы пропустить.
    if(Math.abs(velocity)>1e-8){
      const offset=signed>=0 ? radius : -radius
      const t=(offset-signed)/velocity
      if(t>=0 && t<=1 && t<best){
        center.copy(start).addScaledVector(delta,t)
        closest.copy(center).addScaledVector(face,-offset)
        if(tri.containsPoint(closest))accept(t,n.copy(face).multiplyScalar(Math.sign(offset)))
      }
    }
    const limit=Math.min(best,1)
    if(limit<=0)return false
    section.start.copy(start)
    section.end.copy(start).addScaledVector(delta,limit)
    if(tri.closestPointToSegment(section,closest,segmentPoint)>radius)return false
    tri.closestPointToPoint(start,closest)
    const separation=n.subVectors(start,closest).length()
    if(separation<radius){
      if(separation>1e-7)n.multiplyScalar(1/separation)
      else n.copy(face).multiplyScalar(velocity>0 ? -1 : 1)
      accept(0,n,radius-separation)
      return false
    }
    // Расстояние до выпуклого треугольника вдоль отрезка выпукло:
    // ищем первое касание ребра между началом и ближайшей точкой.
    let lo=0, hi=Math.max(0,Math.min(limit,toward.subVectors(segmentPoint,start).dot(delta)/len2))
    if(hi<=0)return false
    for(let i=0;i<9;i++){
      const mid=(lo+hi)*.5
      center.copy(start).addScaledVector(delta,mid)
      tri.closestPointToPoint(center,closest)
      if(center.distanceToSquared(closest)>radius*radius)lo=mid
      else hi=mid
    }
    center.copy(start).addScaledVector(delta,hi)
    tri.closestPointToPoint(center,closest)
    n.subVectors(center,closest).normalize()
    accept(hi,n)
    return false
  }

  const query={intersectsBounds:(box:Box3)=>box.intersectsBox(sweep),intersectsTriangle:triangle}
  const trace:FlareCollision=(p,dx,dy,dz,r=flareRadius)=>{
    radius=r
    delta.set(dx,dy,dz)
    len2=delta.lengthSq()
    if(len2<1e-12)return null
    start.set(p.x,p.y,p.z)
    end.copy(start).add(delta)
    sweep.min.copy(start).min(end).addScalar(-radius)
    sweep.max.copy(start).max(end).addScalar(radius)
    best=Infinity
    for(const tree of index)tree.shapecast(query)
    return Number.isFinite(best) ? hit : null
  }
  const beam=new Ray()
  trace.lampProbe=(p,dx,dy,dz)=>{
    beam.origin.set(p.x,p.y,p.z);beam.direction.set(dx,dy,dz)
    const reach=beam.direction.length()
    if(reach<1.e-6)return 1
    beam.direction.divideScalar(reach)
    let nearest=reach
    for(const tree of index){
      const stop=tree.raycastFirst(beam,DoubleSide,.002,nearest)
      if(stop)nearest=Math.min(nearest,stop.distance)
    }
    return nearest/reach
  }
  return trace
}
