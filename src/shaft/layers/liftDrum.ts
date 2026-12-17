import type { Kit } from '../architecture'
import type { XYZ } from '../batch'
import { lift } from '../route.ts'

const radius = 11.2, inner = radius-.58, cz = -lift.center
const arc = (t: number, y: number, r = radius): XYZ =>
  [Math.sin(t)*r,y,cz+Math.cos(t)*r]
const steel = 0x45524f, edge = 0x87958a, iron = 0x303b39
const entry = (x: number) => Math.asin(x/radius)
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

  liftPortal({stone,metal,stencil,red})
}

// Сквозная галерея от входной арки к платформе. Свет остаётся у порога,
// дальше видны только габаритные огни и тусклый маяк над кабиной.
function liftPortal({stone,metal,stencil,red}: Pick<Kit,'stone'|'metal'|'stencil'|'red'>) {
  const mouth = -lift.portal
  const face = mouth + 2.4
  const jamb = lift.width/2
  const black = 0x1b2425, rust = 0x864f43, ochre = 0xb18a54
  const span = lift.entry-lift.portal
  const center = mouth-span/2

  // За обшивкой свода не должно просвечивать небо из ствола.
  stone.box(0,4.52,center,6.6,.68,span,0x434d47,4)
  for(const side of [-1,1]){
    stone.box(side*(jamb+.46),1.81,center,.84,5.02,span,0x39463f,3.8)
    metal.box(side*(jamb+.04),.2,center,.09,.4,span,black)
    metal.box(side*(jamb+.02),1.18,center,.07,.07,span,0x98744c)
    // Два трубопровода проходят под балками по всей длине, без свободных концов.
    for(const offset of [1.32,1.58]){
      metal.beam([side*offset,3.75,mouth-.11],[side*offset,3.75,-lift.entry+.11],.099,iron)
    }
    metal.box(side*1.94,.008,center,.28,.016,span,0x424e47)
    for(let i=0;i<24;i++){
      const z=mouth-(i+.5)*span/24
      metal.quad([side*1.94-.108,.019,z+.037],[side*1.94+.108,.019,z+.037],
        [side*1.94+.108,.019,z-.037],[side*1.94-.108,.019,z-.037],black)
    }
  }
  for(let i=0;i<=3;i++){
    const z=mouth-.11-(span-.22)*i/3
    metal.box(0,4.01,z,lift.width+.35,.36,.19,black)
    for(const side of [-1,1]){
      const x=side*jamb
      metal.box(x,2,z,.17,4,.21,iron)
      metal.beam([x,3.05,z],[side*1.58,4.06,z],.13,steel)
      metal.box(side*(jamb-.08),.34,z,.07,.16,.26,black)
      metal.box(side*(jamb-.122),.34,z,.025,.05,.19,i===1 ? 0x6a4e38 : 0xe9a957)
      if(i===0 || i===3){
        metal.box(side*1.45,3.95,z,.56,.77,.21,iron)
        metal.box(side*1.45,3.71,z,.61,.09,.24,steel)
      } else {
        metal.box(side*1.45,3.64,z,.54,.06,.12,steel)
      }
    }
  }
  // Низкая полоса на неподвижной стороне стыка не заходит под подвижный настил.
  const sill=-lift.entry+.16
  metal.box(0,.01,sill,lift.width-.14,.02,.29,black)
  for(let i=-6;i<=6;i++){
    const x=i*.35
    metal.quad([x-.14,.023,sill+.12],[x,.023,sill+.12],
      [x+.14,.023,sill-.12],[x,.023,sill-.12],i%4===0 ? 0x967850 : ochre)
  }
  metal.box(0,3.76,-lift.entry+.14,.82,.22,.33,black)
  metal.box(0,3.74,-lift.entry+.34,.42,.094,.084,0xd54724)
  red.push([0,3.74,-lift.entry+.41])

  // Опорные щёки, утопленные фонари за прутьями, болты на широких хомутах.
  for(const side of [-1,1]){
    const x=side*(jamb+.63)
    stone.box(x,2.65,mouth+.68,1.25,5.3,3.08,0x748177,4)
    metal.box(x,2.25,face-.14,1.06,4.5,.18,black)
    metal.box(x,2.21,face-.05,.93,4.36,.1,steel)
    metal.box(x,2.4,face+.012,.47,2.58,.082,black)
    metal.box(x,2.45,face+.06,.106,2.08,.04,0xffcb86)
    for (const dx of [-.125,.125]) metal.box(x+dx,2.44,face+.103,.032,2.25,.04,edge)
    for(let i=0;i<6;i++) metal.box(x,1.42+i*.41,face+.113,.45,.029,.06,iron)
    for(const y of [.23,1.23,3.61,4.12]){
      metal.box(x,y,face+.054,1.06,.145,.18,iron)
      for(const dx of [-.39,.39]) metal.box(x+dx,y,face+.155,.068,.07,.047,edge)
    }
    for(let i=0;i<3;i++){
      const y=.32+i*.24
      metal.quad([x-.41,y,face+.013],[x+.41,y+.14,face+.013],
        [x+.41,y+.27,face+.013],[x-.41,y+.13,face+.013],i===0?0x896948:ochre)
    }
    for(let i=0;i<6;i++) metal.box(side*3.91,.54+i*.32,mouth+.46,.48,.12,1.8,steel)
  }

  stone.box(0,5.16,mouth+.76,8.52,1.56,3.45,0x788377,4)
  metal.box(0,5.1,face+.15,7.59,1.14,.24,iron)
  metal.box(0,5.1,face+.3,2.12,1.08,.12,rust)
  stencil.quad([-.66,4.64,face+.38],[.66,4.64,face+.38],
    [.66,5.55,face+.38],[-.66,5.55,face+.38],0xe9e9d8)
  for(const side of [-1,1]){
    const x=side*2.39
    metal.box(x,5.1,face+.29,2.31,.86,.084,black)
    for(let i=0;i<5;i++) metal.box(x,4.79+i*.153,face+.36,2.22,.058,.14,steel)
    for(const y of [4.73,5.48]) metal.box(side*.91,y,face+.369,.077,.077,.041,edge)
    // Косяки переходят в потолочные раскосы, сохраняя просвет для прыжка.
    metal.beam([side*(jamb+.14),3.24,face-.29],[side*1.57,4.34,face-.29],.164,iron)
  }
  metal.box(0,4.35,face-.2,7.74,.17,1.39,steel)
  metal.box(0,4.16,face-.24,2.63,.24,.46,black)
  metal.box(0,4.1,face-.04,2.38,.13,.16,0xffcf9a)
  for(let i=-3;i<=3;i++) metal.box(i*.36,4.12,face+.065,.044,.27,.11,iron)
}
