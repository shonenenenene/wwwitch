import { Group, type Material } from 'three'
import { Batch, type XYZ } from '../batch.ts'
import type { Kit } from '../architecture'
import { swimProfile } from '../swim.ts'

// Машины вытеснены из проходимого объёма за боковые проёмы. Сечение
// и для статора, и для движущегося венца берётся в центре одного окна.
const sites = [{s:650,side:1},{s:760,side:-1}]
const turn = Math.PI*2
function axis(s:number,side:number):XYZ {
  const {x,eye,half}=swimProfile(s)
  return [x+side*(half+4.4),eye,-s]
}

export function pumpRooms({metal,stone,red,white}:Kit){
  for(const {s,side} of sites){
    const [x,y,z]=axis(s,side)
    const p=(a:number,r:number,d:number):XYZ=>[x+side*d,y+Math.cos(a)*r,z+Math.sin(a)*r]
    // Ниша, сплошной тёмный тыл за ротором и два ряда растяжек.
    stone.box(x+side*12,y,z,6,56,40,0x151f23)
    for(const dir of [-1,1]){
      stone.box(x+side*4,y+dir*22,z,11,11,35,0x53615f)
      stone.box(x+side*4,y,z+dir*18,11,35,4,0x485251)
      metal.box(x-side*1.6,y,z+dir*17.4,.42,115,.62,0x334040)
      metal.box(x-side*1.6,y,z+dir*18.6,.32,115,.39,0x674835)
      for(const h of [-12,0,12]){
        metal.box(x-side*1.96,y+h,z+dir*18,.35,.76,2.4,0x889b93)
      }
    }
    const n=48
    for(let i=0;i<n;i++){
      const a=i*turn/n,b=(i+1)*turn/n
      const panel=(r1:number,r2:number,d1:number,d2:number,color:number)=>{
        const q:[XYZ,XYZ,XYZ,XYZ]=[p(a,r1,d1),p(b,r1,d1),p(b,r2,d2),p(a,r2,d2)]
        if(side<0)q.reverse()
        metal.quad(...q,color)
      }
      panel(12,12,7,-1.7,0x354347)
      panel(12,12.7,-1.7,-2.36,0x91a9a2)
      panel(12.7,13.3,-2.36,-2.38,i%8<2?0xa66944:0x626963)
      panel(13.3,14.4,-2.38,-1.8,0x50615d)
      panel(14.4,15.2,-1.8,-1.2,0x89938c)
      panel(15.2,15.2,-1.2,6,0x273333)
      if(i%2===0)metal.box(...p(a,13,-2.43),.27,.33,.33,0x3f4544)
      if(i%6===0){
        metal.beam(p(a,2.2,5),p(a,12,5),.44,0x3b4e50)
        metal.beam(p(a,14.3,-2),p(a,18,3),.4,0x435451)
      }
      if(i===4 || i===20 || i===28 || i===44){
        metal.beam(p(a,14.65,-1.9),p(b,14.65,-1.9),.17,0xacfffe)
        white.push(p((a+b)/2,14.65,-2.13))
      }
    }
    red.push(p(0,0,-1.83))
  }
}

function rotor(m:Batch,side:number){
  const pt=(a:number,r:number,d:number):XYZ=>[d*side,r*Math.cos(a),r*Math.sin(a)]
  for(let i=0;i<32;i++){
    const a=turn*i/32,b=turn*(i+1)/32
    const facet=(r:number,t:number,d:number,e:number,color:number)=>{
      const corners:[XYZ,XYZ,XYZ,XYZ]=[pt(a,r,d),pt(b,r,d),pt(b,t,e),pt(a,t,e)]
      if(side<0)corners.reverse()
      m.quad(...corners,color)
    }
    facet(0,1.52,-1.66,-1.55,0x253137)
    facet(1.52,2.14,-1.55,-1.08,0x957458)
    facet(2.14,2.64,-1.08,-.96,0x566868)
    facet(2.64,2.64,-.96,1.2,0x273839)
    if(i%2===0)m.box(...pt(a,1.85,-1.38),.22,.19,.19,0x36413f)
  }
  for(let i=0;i<9;i++){
    // На второй машине от одной лопасти остался только корень.
    const a=i*turn/9,r=side<0 && i===2?5:11.54
    const leading=(t:number)=>pt(a+.09+.29*t,2.43+(r-2.43)*t,-.45-.17*t)
    const trailing=(t:number)=>pt(a+.56+.19*t,2.43+(r-2.43)*t,.69-.4*t)
    for(let j=0;j<4;j++){
      const u=j/4,v=(j+1)/4
      const corners:[XYZ,XYZ,XYZ,XYZ]=[leading(u),trailing(u),trailing(v),leading(v)]
      if(side<0)corners.reverse()
      m.quad(...corners,j===3?0x495c5b:i%2?0x405254:0x304244)
      m.beam(leading(u),leading(v),.122,0x778686)
    }
    m.beam(leading(1),trailing(1),.115,i%3===0?0xaf714c:0x657879)
  }
}

export function turbinePair(material:Material){
  const group=new Group()
  const wheels=sites.map(({s,side})=>{
    const mesh=new Group(), batch=new Batch()
    mesh.position.set(...axis(s,side))
    rotor(batch,side)
    batch.attach(mesh,material)
    group.add(mesh)
    return mesh
  })
  return {
    group,
    update(t:number,s:number,reduced:boolean){
      for(let i=0;i<wheels.length;i++){
        const wheel=wheels[i],site=sites[i]
        wheel.visible=Math.abs(s-site.s)<100
        if(!wheel.visible)continue
        wheel.rotation.x=reduced?0:site.side*(.09*t+.08*Math.sin(.9*t+i*2))
      }
    },
  }
}
