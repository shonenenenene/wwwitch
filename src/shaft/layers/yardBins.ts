import type { Kit } from '../architecture'
import type { XYZ } from '../batch'
import { wasteBins } from '../repairYard.ts'
import { print } from './garagePrints.ts'
import { dark, drum, iron, steel } from './machinery.ts'

// Литой корпус сужается книзу. У крышки и горловины отдельные фаски.
function wheelieBin({metal:m,posters}:Kit,x:number,z:number,faded:boolean){
  const front=faded ? 0x386889 : 0x285979, edge=faded ? 0x5686a1 : 0x457993
  const side=0x204664, ink=0x142e41, rubber=0x222829
  function rim(y:number,w:number,d:number):XYZ[] {
    const a=w-.038,b=d-.038
    return [[-a,d],[a,d],[w,b],[w,-b],[a,-d],[-a,-d],[-w,-b],[-w,b]]
      .map(([u,v])=>[x+u,y,z+v])
  }
  function band(lo:XYZ[],hi:XYZ[],face:number,light:number,shade:number,start=0){
    for(let i=start;i<8;i++){
      const j=(i+1)%8
      m.quad(lo[i],lo[j],hi[j],hi[i],i===0 ? face : i>=6 ? light : shade)
    }
  }
  const base=rim(.05,.236,.227), shoulder=rim(.985,.306,.306)
  const lip=rim(1.014,.334,.336), seam=rim(1.055,.334,.336)
  const lid=rim(1.07,.331,.334), top=rim(1.115,.298,.29)
  band(base,shoulder,front,edge,side,1)
  band(shoulder,lip,ink,side,ink)
  band(lip,seam,front,edge,side)
  band(seam,lid,dark,ink,dark)
  band(lid,top,edge,edge,front)
  for(const [a,b,c,d] of [[0,1,4,5],[1,2,3,4],[5,6,7,0]]){
    m.quad(top[a],top[b],top[c],top[d],front)
    m.quad(base[d],base[c],base[b],base[a],ink)
  }

  // Печать — часть наклонной стенки. За ней нет второго полигона даже на дальней дистанции.
  function face(dx:number,y:number):XYZ {
    const k=(y-base[0][1])/(shoulder[0][1]-base[0][1])
    return [x+dx,y,base[0][2]+k*(shoulder[0][2]-base[0][2])]
  }
  const bl=face(-.174,.66),br=face(.174,.66),tr=face(.174,.818),tl=face(-.174,.818)
  m.quad(base[0],base[1],br,bl,front)
  m.quad(base[1],shoulder[1],tr,br,front)
  m.quad(shoulder[1],shoulder[0],tl,tr,front)
  m.quad(shoulder[0],base[0],bl,tl,front)
  posters.patchCorners(bl,br,tr,tl,faded ? print.wasteBin : print.metalBin,0xffffff)

  // Две опоры, прорезиненные колёса на одной оси, скобы и ручка у петли.
  m.box(x,.107,z-.25,.56,.035,.036,iron)
  m.box(x,1.063,z-.355,.566,.035,.047,side)
  m.box(x,1.064,z+.347,.217,.04,.059,front)
  for(const sign of [-1,1]){
    const u=x+sign*.28
    drum(m,0,u,.105,z-.25,.105,.077,rubber,iron)
    drum(m,0,u+sign*.041,.105,z-.25,.048,.014,ink,steel)
    m.box(x+sign*.184,.025,z+.18,.086,.05,.065,side)
    m.box(x+sign*.236,1.029,z-.327,.062,.103,.094,front)
    m.box(x+sign*.143,1.119,z,.031,.02,.518,front)
    m.beam(face(sign*.172,.14),face(sign*.214,.981),.016,edge)
  }
}

export function yardBins(kit:Kit){
  for(const [i,[x,z,,,yaw]] of wasteBins.entries()){
    kit.metal.rotatedY(x,z,yaw,()=>kit.posters.rotatedY(x,z,yaw,()=>wheelieBin(kit,x,z,i===1)))
  }
}
