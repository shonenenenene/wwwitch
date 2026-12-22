import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, LineBasicMaterial, LineSegments } from 'three'
import { drain, routeAt } from './route.ts'
import type { Weather } from './journey.ts'
import type { XYZ } from './batch.ts'

export function createShaftBolt(){
  const vertices:number[] = [], colors:number[] = []
  function branch(points:XYZ[],brightness:number) {
    for(let i=1;i<points.length;i++){
      vertices.push(...points[i-1],...points[i])
      for(let j=i-1;j<=i;j++){
        const glow=brightness*Math.min(1,points[j][1]/4,(16.3-points[j][1])/3)
        colors.push(glow*.54,glow*.73,glow)
      }
    }
  }
  branch([[-.22,0,-.8],[.72,1.9,-.5],[-.31,3.8,.12],[.45,5.25,.25],
    [-1.12,6.8,.58],[-.44,8.2,.92],[-1.53,10.05,1.25],[-.65,11.3,1.46],
    [-1.68,13.2,1.8],[-1.16,14.2,2.1],[-2.8,16.3,2.53]],1)
  branch([[.45,5.25,.25],[2.12,4.8,.56],[2.76,3.58,.85],[3.93,2.95,1.2]],.49)
  branch([[-.65,11.3,1.46],[-2.16,10.1,1.81],[-3.72,9.72,2.2],[-4.85,7.99,2.56]],.64)
  branch([[-3.72,9.72,2.2],[-3.29,8.27,2.5],[-3.89,7.19,2.78]],.37)
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(vertices,3))
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  const material=new LineBasicMaterial({transparent:true,vertexColors:true,
    blending:AdditiveBlending,depthWrite:false,toneMapped:false})
  const mesh=new LineSegments(geometry,material)
  mesh.visible=false
  mesh.name='StormInOpenSpan'
  let active:number|undefined
  // Нижний конец растворяется в небе за опорами. Стены
  // перекрывают разряд обычным буфером глубины, он не рисуется поверх игры.
  function update(w:Weather) {
    mesh.visible = w.bolt>.055 && !!w.storm && w.s<drain-30
    if(!mesh.visible || !w.storm)return
    if(active!==w.storm.id){
      active=w.storm.id
      if(active===-714 || active===-715){
        mesh.position.set(active===-714?-10:-24,-15,-291)
        mesh.scale.set(active===-714?2.45:-2.95,4.7,1.35)
      }else{
        const route=routeAt(w.s)
        const distance=68+Math.abs(w.storm.bearing)*82
        mesh.position.set(route.x+w.storm.bearing*distance,route.y+distance*.38,-w.s-distance)
        mesh.scale.set(w.storm.bearing<0 ? -3.2 : 3.2,2.62+Math.abs(w.storm.bearing)*4,2.5)
      }
    }
    material.opacity=Math.min(.91,w.bolt)
  }
  return {mesh,update}
}
