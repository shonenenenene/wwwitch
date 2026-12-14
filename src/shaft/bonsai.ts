import type { Batch, XYZ } from './batch'
import { randomSequence } from './random.ts'

export function bonsai(leaves: Batch, x: number, z: number, copper: number) {
  const rand = randomSequence(117)
  const point = (a:number,b:number,c=0):XYZ => [x+a,b,z+c]
  function branch(radius:number,...points:XYZ[]) {
    for(let i=1;i<points.length;i++){
      const a=points[i-1], b=points[i]
      leaves.beam(a,b,radius,0x37291e)
      leaves.beam([a[0],a[1],a[2]+radius],[b[0],b[1],b[2]+radius],radius*.21,0x59422e)
      radius*=.84
    }
  }
  for (let i=0;i<8;i++) branch(.052,point(-.07,1.21),point(Math.cos(i)*.27,1.13,Math.sin(i)*.21))
  branch(.126,point(-.06,1.1),point(-.13,1.32),point(.09,1.55),point(-.02,1.76),point(.15,1.97),point(.07,2.15))
  branch(.059,point(-.01,1.44),point(-.31,1.51),point(-.48,1.69))
  branch(.047,point(.04,1.68),point(.36,1.73),point(.46,1.91))
  branch(.038,point(.07,1.85),point(-.22,1.94),point(-.29,2.07))
  for(let k=0;k<4;k++){
    const h=1.34+k*.051, a=-.11+k*.048
    leaves.beam(point(a-.07,h+.01,.055),point(a+.06,h-.012,.1),.01,copper)
  }
  // Низкие асимметричные ярусы кроны.
  for(const [a,b,r] of [[-.48,1.7,.32],[.44,1.92,.32],[-.27,2.06,.26],[.11,2.23,.37],[.02,1.88,.18]]) {
    for(let i=0;i<190;i++) {
      const t=rand()*6.28, d=Math.sqrt(rand())
      const u=a+Math.sin(t)*r*d, v=Math.cos(t)*r*.77*d
      const h=b+r*(.33*(1-d*d)+rand()*.28-.16)
      const w=.033+rand()*.034
      const color=[0x47692d,0x729833,0x99b82c,0xcbd947,0xf6e77a][Math.min(4,Math.floor((h-b)/r*4+rand()+1))]
      leaves.quad(point(u-w,h,v),point(u,h+.026,v+w),point(u+w,h+.022,v),point(u,h-.021,v-w),color)
    }
  }
}
