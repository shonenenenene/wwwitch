import { Group, type BufferGeometry } from 'three'
import { Batch, type XYZ } from '../batch.ts'
import { randomSequence } from '../random.ts'
import { routeAt, sections, waterfall } from '../route.ts'
import { stoneGuardian } from './colossi.ts'
import { disposalWater } from './disposalWater.ts'

const tau=Math.PI*2
const iron=0x46525b, dark=0x222a33, nickel=0x9eadb1, phosphor=0x8ddfff, hazard=0xf48132
const glassStart=596, glassEnd=796
const joints=[574,585,596,615,633,657,680,694,759,779,796,805,815,waterfall.lip]

function profile(s:number){
  const {x,y,width}=routeAt(s),r=width*.5
  return (a:number,inset=0):XYZ=>[x+(r-inset)*Math.cos(a),y+1.7+(r-inset)*Math.sin(a),-s]
}

function conduit(m:Batch,glass:Batch){
  const stations=new Set([...joints,...sections.map(p=>p.s).filter(s=>s>574 && s<waterfall.lip)])
  for(let s=574;s<waterfall.lip;s+=3)stations.add(s)
  const ticks=[...stations].sort((a,b)=>a-b)
  const n=48
  for(let k=1;k<ticks.length;k++){
    const s=ticks[k-1],to=ticks[k],p=profile(s),q=profile(to)
    for(let i=0;i<n;i++){
      const a=i*tau/n,b=(i+1)*tau/n
      const wall=s<glassStart || s>=glassEnd || i===35 || i===36
      const batch=wall?m:glass
      batch.quad(p(a),p(b),q(b),q(a),i%3===0?0x4c606c:0x394751)
    }
    for(const sign of [-1,1]){
      const a=-Math.PI*.5+sign*.13
      m.beam(p(a,.10),q(a,.10),.12,dark)
      m.beam(p(a,.17),q(a,.17),.04,phosphor)
      m.beam(p(a+sign*.035,.08),q(a+sign*.035,.08),.068,nickel)
    }
  }

  for(const s of joints){
    const p=profile(s-.3),q=profile(s+.3),outer=profile(s+.46)
    for(let i=0;i<n;i++){
      const a=tau*i/n,b=tau*(i+1)/n
      const col=i%4===0 ? 0x87969a : 0x4d585f
      m.quad(p(a,-.42),p(b,-.42),p(b,.26),p(a,.26),col)
      m.quad(p(a,.26),p(b,.26),q(b,.26),q(a,.26),iron)
      m.quad(q(a,.26),q(b,.26),q(b,-.42),q(a,-.42),col)
      m.quad(p(a,-.42),p(b,-.42),q(b,-.42),q(a,-.42),dark)
      m.quad(q(a,-.02),q(b,-.02),outer(b,.07),outer(a,.07),dark)
      if(i%2===1){
        const [x,y,z]=p((a+b)*.5,.04)
        m.box(x,y,z,.135,.135,.19,nickel)
      }
      if(i===11 || i===12 || i===31 || i===40){
        m.beam(p(a,.28),p(b,.28),.073,i<20 ? phosphor : hazard)
      }
    }
    if(s===596 || s===680 || s===779){
      const {x,y}=routeAt(s)
      m.box(x,y-6.44,-s,18,1.3,1.64,iron)
      for(const side of [-1,1]){
        const u=x+side*8.46
        m.box(u,y-1.6,-s,.74,10,1.23,iron)
        m.box(u,y+4,-s,.86,1.2,1.32,nickel)
        m.beam([u,y+4,-s],[u+side*13,y+162,-s],.24,dark)
      }
    }
  }
}

// Keep the nearest five rows of ceramic packages and their hand-routed pins.
function circuitBoard(m:Batch,contacts:number[]){
  const rand=randomSequence(3429)
  for(let row=0;row<5;row++){
    let s=543+rand()*18
    while(s<832){
      const width=10+rand()*24, depth=11+rand()*27
      s+=depth*.5
      const x=-34-row*35-rand()*12
      const top=routeAt(s).y-13-rand()*52+row*3
      const right=x+width*.5
      // Ceramic dies, contact pads and parallel copper traces over a deep substrate.
      m.box(x,top-114,-s,width,228,depth,0x151d27)
      m.box(x,top,-s,width+.4,1.3,depth+.4,0x455362)
      m.box(x,top+.87,-s,width*.77,.65,depth*.72,0x222934)
      m.box(x,top+1.24,-s,width*.53,.13,depth*.49,0x354455)
      for(let j=0;j<10;j++){
        const z=-s+depth*(j-4.5)*.084
        const hue=rand()<.11?0xd4eaff:0x778697
        m.box(right-.82,top+.8,z,1.82,.31,.44,hue)
        const leg=2.2+Math.min(j,9-j)*.49
        m.beam([right,top+.83,z],[right+leg,top+.83,z],.085,hue)
        m.beam([right+leg,top+.83,z],[right+leg,top-62,z],.085,0x667587)
        // Pin lights run along the outward edge, well below the glass.
        if(row>0 || j%2===0){
          contacts.push(right+leg+.14,top+1.01,z)
          if((j+row)%3===0)contacts.push(right+leg+.14,top-5-j*1.6,z)
        }
        if(j%3===0)m.box(right+leg,top-rand()*18,z,.56,.83,.49,0xc0e7ff)
      }
      for(let j=0;j<5;j++)m.box(x+(j-2)*1.3,top+1.34,-s,.4,.15,depth*.38,0x738399)
      s+=depth*.5+rand()*8+2
    }
  }
  // Larger packages in the distance only need a crown and luminous contact rows.
  for(let row=0;row<8;row++){
    for(let s=380+rand()*38;s<1090;s+=43+rand()*36){
      const x=-226-row*60-rand()*12
      const top=-49+row*5+rand()*55+(s-710)*.12
      const w=28+rand()*31,d=24+rand()*18
      m.box(x,top-142,-s,w,284,d,0x1b2633)
      m.box(x,top,-s,w+2,2,d+2,0x657586)
      m.box(x,top+2,-s,w*.7,2,d*.73,0x303f52)
      for(let j=0;j<9;j++){
        const z=-s+(j-4)*d*.098
        m.box(x+w*.5+1,top-8,z,2,18,.62,0x6c8098)
        if(j%2===0)contacts.push(x+w*.5+2.2,top,z)
      }
    }
  }
}

export function createDisposal(head?:BufferGeometry){
  const root=new Group()
  root.name='disposal'
  const contacts:number[]=[]
  const plant=new Group(),city=new Batch(),wall=new Batch(),glass=new Batch()
  conduit(wall,glass)
  circuitBoard(city,contacts)
  const water=disposalWater(contacts)
  plant.add(water.contacts)
  let guardian:ReturnType<typeof stoneGuardian>|undefined
  function mountHead(model:BufferGeometry){
    if(guardian)return
    guardian=stoneGuardian(model)
    plant.add(guardian.root)
  }
  if(head)mountHead(head)
  city.attach(plant,water.casing)
  wall.attach(root,water.tube)
  glass.attach(root,water.pane)
  root.add(plant,water.foam)
  return {root,mountHead,update(time:number,s:number,height:number,reduced:boolean){
    root.visible=s>520 && s<957
    if(!root.visible)return
    plant.visible=s>552 && s<waterfall.lip+5
    if(plant.visible)guardian?.update(s,height,reduced)
    water.update(time,height,reduced)
  }}
}
