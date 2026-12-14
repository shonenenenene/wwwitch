import type { Kit } from '../architecture'
import type { XYZ } from '../batch'
import { lift } from '../route.ts'

const radius = 11.2, inner = radius-.58, cx = -2, cz = -31.4
const arc = (t: number, y: number, r = radius): XYZ =>
  [cx+Math.sin(t)*r,y,cz+Math.cos(t)*r]
const steel = 0x45524f, edge = 0x87958a, iron = 0x303b39
const entry = (x: number) => Math.asin((x-cx)/radius)
const exit = (x: number) => Math.PI-entry(x)

// Обе грани стенки и откосы проёмов. Линии разреза попадут точно в косяки,
// даже если число граней изменится. Нижний мост выходит из ствола с обратной стороны.
export function liftDrum({stone,metal,stencil,red}: Kit) {
  const sector = (start: number, end: number, aperture?: [number,number]) => {
    const count=Math.ceil((end-start)*radius/2.5)
    for (let i=0;i<count;i++) {
      const a=start+(end-start)*i/count, b=start+(end-start)*(i+1)/count
      const u=(b-a)*radius/6
      const panel = (lo: number, hi: number, color: number) => {
        stone.quad(arc(a,lo),arc(b,lo),arc(b,hi),arc(a,hi),color,u,(hi-lo)/6)
        stone.quad(arc(b,lo,inner),arc(a,lo,inner),arc(a,hi,inner),arc(b,hi,inner),
          0x414d49,u,(hi-lo)/6)
      }
      const lip = (y:number, up:boolean, outer=radius, inside=inner) => {
        const points:[XYZ,XYZ,XYZ,XYZ]=[arc(a,y,outer),arc(b,y,outer),arc(b,y,inside),arc(a,y,inside)]
        if (!up) points.reverse()
        stone.quad(...points,up?0x758175:0x303936,u,.12)
      }
      const concrete = i%3===0 ? 0x738174 : 0x69776d
      if (aperture) {
        const [low,high]=aperture
        panel(-92,low,0x59645f)
        panel(high,112,concrete)
        lip(low,true)
        lip(high,false)
      } else {
        panel(-92,112,concrete)
      }
      lip(-92,false)
      lip(112,true)
      // Пояса связывают опалубку на тех же отметках, что и галереи вокруг.
      for (const y of [-22.8,-3.8,7.6,22.8,38,53.2]) {
        const r=radius+.41
        stone.quad(arc(a,y,r),arc(b,y,r),arc(b,y+.54,r),arc(a,y+.54,r),0x7d8b7e,u,.11)
        lip(y,false,r,radius)
        lip(y+.54,true,r,radius)
        metal.beam(arc(a,y-.13),arc(b,y-.13),.125,steel)
      }
      if (!aperture && i%3===1) {
        for (const dt of [-.017,.017]) {
          metal.beam(arc(a+dt,-70),arc(a+dt,83),.158,steel)
        }
      }
    }
    if (aperture) {
      const [low,high]=aperture
      for (const t of [start,end]) {
        const wall: [XYZ,XYZ,XYZ,XYZ]=[arc(t,low),arc(t,low,inner),arc(t,high,inner),arc(t,high)]
        if (t===end) wall.reverse()
        stone.quad(...wall,0x4b5952,.12,1)
      }
    }
  }
  const half = lift.width/2+.27
  sector(entry(-half),entry(half),[-.36,4.52])
  sector(entry(half),exit(4.65))
  sector(exit(4.65),exit(-4.65),[lift.bottom-.4,lift.bottom+5.8])
  sector(exit(-4.65),entry(-half)+2*Math.PI)

  // Отметка службы на скруглении читается с острова, до поворота к лифту.
  const plate = (t:number, y:number, r:number, w:number, h:number, tint:number, batch=metal) => {
    const [x,,z]=arc(t,y,r)
    const p=(u:number,v:number):XYZ => [x+Math.cos(t)*u,y+v,z-Math.sin(t)*u]
    batch.quad(p(-w/2,-h/2),p(w/2,-h/2),p(w/2,h/2),p(-w/2,h/2),tint)
  }
  const direction=.96
  plate(direction,3.8,radius+.06,3.72,4.2,0x35443f)
  plate(direction,3.8,radius+.10,3.54,4.02,0x764d41)
  plate(direction,3.95,radius+.15,2.88,2.98,0xe3dbc5,stencil)
  for (let k=0;k<3;k++) {
    plate(direction,2.06+k*.095,radius+.15,2.85,.042,0xbfa487)
  }
  for (const dt of [-.22,.22]) {
    const t=direction+dt
    metal.beam(arc(t,-3.5,radius+.1),arc(t,7.6,radius+.1),.115,iron)
    for (const y of [0,2.4,4.8,7.2]) metal.beam(arc(t,y),arc(t,y,radius+.27),.16,steel)
  }

  // Утолщённые простенки перекрывают стык цилиндра с прямым порталом.
  for (const side of [-1,1]) {
    const x=side*3.13
    stone.box(x,2.65,-21.32,1.25,5.3,3.08,0x748177,4)
    metal.box(x,2.44,-19.74,.94,4.88,.17,iron)
    metal.box(x,2.44,-19.64,.77,4.7,.11,steel)
    metal.box(x,2.47,-19.57,.14,3.34,.08,0xf7cb8d)
    for (const y of [.55,1.55,3.4,4.35]) {
      metal.box(x,y,-19.5,1.03,.12,.17,edge)
    }
    for (let i=0;i<6;i++) {
      metal.box(side*3.91,.54+i*.32,-21.54,.48,.12,1.8,steel)
    }
  }
  stone.box(0,5.16,-21.24,8.52,1.56,3.45,0x788377,4)
  metal.box(0,5.1,-19.45,7.59,1.14,.24,iron)
  metal.box(0,5.1,-19.3,2.12,1.08,.12,0x864f43)
  stencil.quad([-.66,4.64,-19.22],[.66,4.64,-19.22],[.66,5.55,-19.22],[-.66,5.55,-19.22],0xe9e9d8)
  for (const side of [-1,1]) {
    for (let i=0;i<4;i++) metal.box(side*2.39,4.8+i*.2,-19.3,2.22,.07,.08,steel)
  }
  metal.box(0,4.35,-19.8,7.74,.17,1.39,steel)
  metal.box(0,4.22,-19.84,2.38,.13,.34,0xffcf9a)
  red.push([0,4.22,-19.56])
}
