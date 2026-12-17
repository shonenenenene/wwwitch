import { Group } from 'three'
import { Batch, type XYZ } from '../batch.ts'
import { randomSequence } from '../random.ts'
import { routeAt, sections, waterfall } from '../route.ts'
import { drum } from './machinery.ts'
import { compactors } from './compactors.ts'
import { disposalWater } from './disposalWater.ts'

const tau=Math.PI*2
const iron=0x46525b, dark=0x222a33, nickel=0x9eadb1, phosphor=0x8ddfff, hazard=0xf48132
const glassStart=596, glassEnd=796
const joints=[574,585,596,615,633,657,680,704,729,759,779,796,805,815,waterfall.lip]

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
    if(s===596 || s===680 || s===779 || s===815){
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

// A stepped city, well below the glass. Only a few rooflines approach eye level.
// Rooftop plant, recesses and service lights give scale without filling the sky.
function lowerCity(m:Batch){
  const rand=randomSequence(3429)
  for(let row=0;row<5;row++){
    let s=543+rand()*18
    while(s<832){
      const width=10+rand()*24, depth=11+rand()*27
      s+=depth*.5
      const x=-34-row*35-rand()*12
      const top=routeAt(s).y-13-rand()*52+row*3
      const right=x+width*.5
      m.box(x,top-103,-s,width,206,depth,rand()<.4?0x5c6363:0x757675)
      m.box(x,top-.62,-s,width+.9,1.24,depth+.9,0x939387)
      const shoulder=top-9-rand()*15
      m.box(x,shoulder,-s,width+.7,2.1,depth+.7,dark)
      m.box(x,shoulder-.99,-s,width+1.15,.42,depth+1.15,nickel)
      m.box(right,top-64,-s+depth*.26,1.85,124,3.8,iron)
      m.box(right+1,top-64,-s+depth*.26,.25,124,1.15,dark)
      const cap=rand()
      if(cap<.27){
        const r=Math.min(width,depth)*.36
        drum(m,1,x,top+1.8,-s,r,3.8,iron,dark)
        drum(m,1,x,top+3.8,-s,r*.92,.29,nickel,dark)
        for(let i=0;i<6;i++){
          const a=tau*i/6
          m.beam([x,top+4,-s],[x+Math.cos(a)*r,top+4,-s+Math.sin(a)*r],.28,iron)
        }
      }else if(cap<.52){
        const capH=3+rand()*11
        for(const side of [-1,1]){
          m.box(x+side*width*.35,top+capH/2,-s,width*.28,capH,depth*.95,iron)
          m.box(x+side*width*.35,top+capH,-s,width*.31,.42,depth,nickel)
          m.box(x+side*width*.35,top+capH+.41,-s+depth*.45,.45,.54,.42,hazard)
        }
        m.box(x,top+capH*.82,-s+depth*.18,width*.5,1.22,2.3,dark)
      }else if(cap<.78){
        m.box(x-1,top+1.2,-s,width*.56,2.8,depth*.72,iron)
        m.box(x+1,top+6.6,-s,width*.36,11,depth*.61,0x6a716c)
        m.box(x+1,top+12,-s,width*.39,.8,depth*.65,nickel)
        m.box(x+3,top+17.1,-s,.25,10,.25,iron)
        m.box(x+3,top+22.1,-s,.4,.7,.4,hazard)
      }else{
        m.box(x-1,top+1.2,-s,width*.56,2.8,depth*.72,iron)
        for(let i=0;i<4;i++)m.box(x-1,top+2.72,-s+depth*(i-1.5)*.136,width*.48,.6,depth*.082,dark)
      }
      if(row<3){
        for(let j=0;j<4;j++){
          m.box(right+.04,top-4-j*1.1,-s-depth*.16,.17,.56,depth*.39,dark)
          if(rand()<.48)m.box(right+.17,top-4-j*1.1,-s-depth*.22,.18,.24,depth*.18,hazard)
        }
        m.box(x,top-32,-s+depth*.5,width*.64,52,.31,iron)
        for(let j=-1;j<=1;j++)m.box(x+j*width*.16,top-32,-s+depth*.5,width*.053,52,.45,dark)
      }
      s+=depth*.5+rand()*8+2
    }
  }
}

export function createDisposal(){
  const root=new Group()
  root.name='disposal'
  const water=disposalWater()
  const plant=new Group(),city=new Batch(),wall=new Batch(),glass=new Batch()
  conduit(wall,glass)
  lowerCity(city)
  const updatePresses=compactors(plant,water.casing)
  city.attach(plant,water.casing)
  wall.attach(root,water.tube)
  glass.attach(root,water.pane)
  root.add(plant,water.foam)
  return {root,update(time:number,s:number,height:number,reduced:boolean){
    root.visible=s>520 && s<957
    if(!root.visible)return
    plant.visible=s>552 && s<waterfall.lip+5
    water.update(time,height,reduced)
    if(plant.visible)updatePresses(time,height,reduced)
  }}
}
