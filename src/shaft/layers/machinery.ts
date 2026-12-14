import type { Batch, XYZ } from '../batch'

export const steel=0x9b9b8b, iron=0x3e4543, dark=0x242928, wood=0x995f35, red=0xb34a30
export const yellow=0xda932e, green=0x576e60, cream=0xe6d6aa

export function wire(m:Batch,points:XYZ[],r=.015,color=dark) {
  for(let i=1;i<points.length;i++)m.beam(points[i-1],points[i],r,color)
}

// Колёса, жестяные банки и корпус двигателя. Гранёное сечение на 12 сторон.
export function drum(m:Batch,axis:0|1|2,x:number,y:number,z:number,r:number,length:number,color:number,cap=color) {
  const rim=(i:number,sign:number):XYZ=>{
    const p:XYZ=[x,y,z]
    p[axis]+=sign*length*.5
    p[(axis+1)%3]+=Math.cos(i*Math.PI/6)*r
    p[(axis+2)%3]+=Math.sin(i*Math.PI/6)*r
    return p
  }
  for(let i=0;i<12;i++){
    const a=rim(i,-1), b=rim(i+1,-1), c=rim(i+1,1), d=rim(i,1)
    const t=(a[1]+b[1])*.5-y
    const shade=axis===1 ? .81+.19*Math.cos(i*.524+.7) : .74+.26*t/r
    const col=((color>>16)*shade<<16)|(((color>>8)&255)*shade<<8)|((color&255)*shade|0)
    m.quad(a,b,c,d,col)
  }
  for(let i=1;i<10;i+=2){
    m.quad(rim(0,1),rim(i,1),rim(i+1,1),rim(i+2,1),cap)
    m.quad(rim(0,-1),rim(i+2,-1),rim(i+1,-1),rim(i,-1),cap)
  }
}

export function paintTin(m:Batch,x:number,y:number,z:number,color:number,r=.09) {
  drum(m,1,x,y+r*1.35,z,r,2.7*r,color,steel)
  drum(m,1,x,y+r*1.45,z,r*1.018,r*.79,cream)
  drum(m,1,x,y+r*2.7,z,r*1.025,.014,steel,iron)
}
