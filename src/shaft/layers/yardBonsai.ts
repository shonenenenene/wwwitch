import type { Kit } from '../architecture'
import type { XYZ } from '../batch'
import { bonsai } from '../bonsai.ts'
import { randomSequence } from '../random.ts'
import { yardTree } from '../repairYard.ts'

const copper = 0xd48142
const steel = 0x526362
const iron = 0x293533

// Бывшая ванна для промывки деталей, теперь кашпо единственного дерева во дворе.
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

  // Галька и сухие комья земли у корней.
  const rand = randomSequence(504)
  for(const [a,c,r] of [[-.67,-.5,.32],[.41,.4,.34],[.24,-.58,.27],[-.81,.39,.2]]) {
    for(let i=0;i<10;i++) {
      const u=a+(rand()-.5)*r*1.7, v=c+(rand()-.5)*r*1.6
      const size=r*(.15+rand()*.42)
      const top=p(u,.522+size*.54,v)
      const color=i%4 ? [0x504438,0x655441,0x796650] : [0x605e50,0x938873,0xaea38b]
      const edge=(t:number)=>p(u+size*Math.cos(t),.518,v+size*.84*Math.sin(t))
      for(let j=0;j<6;j++) stone.planarTriangle(top,edge(j*Math.PI/3),edge((j+1)*Math.PI/3),color[j%3],1)
    }
  }
  bonsai(foliage,x,z,copper)
}
