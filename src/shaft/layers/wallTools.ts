import { ShapeUtils, Vector2 } from 'three'
import type { Batch, XYZ } from '../batch.ts'
import { dark, iron, steel } from './machinery.ts'

type XY=[number,number]

// Плоские детали с настоящими отверстиями. Передняя и задняя стороны видны при обходе.
function plate(m:Batch,x:number,y:number,z:number,thickness:number,tint:number,outline:XY[],hole?:XY[]){
  const rings=(hole ? [outline,hole] : [outline]).map((points,index)=>{
    const ring=points.map(([u,v])=>new Vector2(x+u,y+v))
    return ShapeUtils.isClockWise(ring)===(index===1) ? ring : ring.reverse()
  })
  const triangles=ShapeUtils.triangulateShape(rings[0],rings.slice(1))
  const side=(p:Vector2,s:number):XYZ=>[p.x,p.y,z+thickness*s*.5]
  const vertices=rings.flat()
  for(const [a,b,c] of triangles){
    m.planarTriangle(side(vertices[a],1),side(vertices[b],1),side(vertices[c],1),tint,1)
    m.planarTriangle(side(vertices[c],-1),side(vertices[b],-1),side(vertices[a],-1),tint,1)
  }
  for(const ring of rings)for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length]
    m.quad(side(a,-1),side(b,-1),side(b,1),side(a,1),a.x>b.x ? steel : iron)
  }
}

export function handsaw(m:Batch,x:number,z:number) {
  const y=1.465
  const blade:XY[]=[[-.01,.102],[.756,.047],[.725,-.046]]
  for(let i=0;i<26;i++){
    const u=.725-i*.027
    const h=-.046-.068*(.725-u)
    blade.push([u-.011,h-.021],[u-.027,h-.002])
  }
  blade.push([-.028,-.106])
  plate(m,x,y,z,.014,0xaeb4ad,blade)
  plate(m,x,y,z,.054,0xa34b24,[
    [-.257,.137],[-.182,.135],[-.135,.098],[.05,.116],[.087,.069],
    [.041,-.137],[-.036,-.137],[-.071,-.105],[-.167,-.116],
    [-.198,-.166],[-.26,-.159],[-.211,-.074],[-.219,.071],
  ],[[-.157,.054],[-.074,.042],[-.084,-.056],[-.162,-.06]])
  for(const dy of [-.067,.006,.071])m.box(x-.015,y+dy,z+.03,.028,.028,.014,0xd1ae62)
  for(const u of [-.118,.623]) {
    const h=u<0 ? y-.023 : y-.057
    m.box(x+u,1.657,z-.166,.038,.045,.086,steel)
    m.beam([x+u,1.657,z-.145],[x+u,h,z-.077],.015,iron)
    m.beam([x+u,h,z-.077],[x+u,h,z+.043],.015,iron)
    m.box(x+u,h+.014,z+.038,.025,.048,.025,dark)
  }
}
