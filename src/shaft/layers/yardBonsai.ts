import type { Kit } from '../architecture'
import type { XYZ } from '../batch'
import { bonsai } from '../bonsai.ts'
import { randomSequence } from '../random.ts'
import { yardTree } from '../repairYard.ts'

const copper = 0xd48142
const steel = 0x526362
const iron = 0x293533

// Бывшая ванна для промывки деталей. Медь приходит от моста в восточный штуцер.
export function yardBonsai({ stone, metal, foliage }: Kit) {
  const { x, z, width:w, depth:d } = yardTree
  const p = (a:number, b:number, c:number): XYZ => [x+a,b,z+c]
  const box = metal.box.bind(metal)
  box(x,.07,z,w-.25,.14,d-.25,iron)
  stone.box(x,.285,z,w-.12,.33,d-.12,0xa69b85,2.4)
  box(x,.17,z,w-.07,.065,d-.07,steel)
  box(x,.44,z,w-.06,.06,d-.06,iron)
  box(x,.49,z,w-.17,.06,d-.17,0x473b2b)
  for(const s of [-1,1]) {
    box(x,.51,z+s*(d/2-.075),w,.115,.15,steel)
    box(x+s*(w/2-.075),.51,z,.15,.115,d-.3,steel)
    for(const t of [-1,1]) {
      const u=x+t*(w/2-.28), v=z+s*(d/2-.055)
      box(u,.304,v,.15,.24,.055,iron)
      box(u,.363,v+s*.032,.049,.049,.023,0xb0926b)
      box(u,.239,v+s*.032,.049,.049,.023,0x948469)
    }
    for(let i=-2;i<=2;i++) box(x+i*.17,.304,z+s*(d/2-.058),.1,.052,.022,iron)
  }

  // Сухой кран с маховиком, тусклым индикатором и пустым носиком.
  const pipe = w/2-.33
  box(x+w/2-.11,.095,z+.52,.22,.186,.234,iron)
  box(x+pipe,.78,z+.52,.07,.57,.07,copper)
  box(x+pipe,.59,z+.52,.144,.154,.144,iron)
  box(x+pipe,.83,z+.52,.19,.16,.17,steel)
  box(x+pipe+.099,.83,z+.52,.018,.055,.092,0xc8482c)
  box(x+pipe-.17,1.05,z+.52,.405,.07,.07,copper)
  box(x+pipe-.34,.985,z+.52,.07,.132,.07,copper)
  box(x+pipe-.34,.91,z+.52,.092,.057,.092,iron)
  box(x+pipe,.83,z+.66,.042,.042,.2,iron)
  const wheel = (a:number) => p(pipe+.123*Math.cos(a),.83+.123*Math.sin(a),.767)
  for(let i=0;i<12;i++) {
    metal.beam(wheel(i*Math.PI/6),wheel((i+1)*Math.PI/6),.018,0xa95037)
    if(i%3===0) metal.beam(p(pipe,.83,.767),wheel(i*Math.PI/6),.013,0xb96645)
  }

  // Мох и галька собираются островками у корней, не равномерным шумом.
  const rand = randomSequence(504)
  for(const [a,c,r] of [[-.67,-.5,.32],[.41,.4,.34],[.24,-.58,.27],[-.81,.39,.2]]) {
    for(let i=0;i<10;i++) {
      const u=a+(rand()-.5)*r*1.7, v=c+(rand()-.5)*r*1.6
      const size=r*(.15+rand()*.42)
      const top=p(u,.522+size*.54,v)
      const color=i%4 ? [0x52633a,0x75814b,0x8c914b] : [0x605e50,0x938873,0xaea38b]
      const edge=(t:number)=>p(u+size*Math.cos(t),.518,v+size*.84*Math.sin(t))
      for(let j=0;j<6;j++) foliage.planarTriangle(top,edge(j*Math.PI/3),edge((j+1)*Math.PI/3),color[j%3],1)
    }
  }
  bonsai(foliage,x,z,copper)
}
