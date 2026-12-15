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

export function spannerRack(m:Batch,x:number,z:number) {
  const jaw:XY[]=[
    [-.022,.056],[-.046,.03],[-.057,.001],[-.052,-.026],[-.03,-.051],
    [-.028,-.006],[0,.011],[.028,-.006],[.03,-.051],[.052,-.026],
    [.057,.001],[.046,.03],[.022,.056],
  ]
  for(let i=0;i<4;i++){
    const u=x-.622-i*.181, k=.765+i*.154
    const v=z-.111, top=1.773, end=top-(.297+i*.054)
    const circle=(r:number,n:number):XY[]=>Array.from({length:n},(_,j)=>{
      const a=j*Math.PI*2/n
      return [r*k*Math.cos(a),r*k*Math.sin(a)]
    })
    m.box(u,top+.011,z-.063,.017,.021,.162,dark)
    m.box(u,top+.022,v-.028,.02,.034,.017,iron)
    plate(m,u,top,v,.024,0xc0c3b9,circle(.038,12),circle(.023,6))
    const r=.017*k
    plate(m,u,end,v,.018,0xa7aaa0,[
      [-r*1.39,.035],[-r,.087],[-r,top-end-.062],[-r*1.32,top-end-.022],
      [r*1.32,top-end-.022],[r,top-end-.062],[r,.087],[r*1.39,.035],
    ])
    m.box(u,(top+end)/2+.014,v-.011,r*.83,top-end-.163,.006,0x69746c)
    // Рожок повёрнут относительно рукоятки. Грани зева идут параллельно.
    plate(m,u+.012*k,end,v,.026,0xc7c9bc,jaw.map(([a,b])=>[k*(a*.966-b*.259),k*(a*.259+b*.966)]))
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
