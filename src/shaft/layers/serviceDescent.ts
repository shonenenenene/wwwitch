import type { Batch, XYZ } from '../batch.ts'
import { deckHeight } from '../starter.ts'
import { apron, apronPortal, apronRailInset, descent, descentPoint, footEnd, landing, landZ, serviceGateEnds, servicePoint, sillEnd, stairYaw } from '../serviceWalk.ts'
import { buildServiceApron } from './serviceApron.ts'
export { descent, descentPoint, serviceGateEnds } from '../serviceWalk.ts'
const {bottom,run,treads,half}=descent

const iron=0x343d39, steel=0x68756d, zinc=0x929487, grime=0x45544c
const yellow=0xb88b48, rust=0x8b5237
const pitch=run/treads, rise=(deckHeight-bottom)/treads, cast=4
const rail=half-.024

function joinPlate(batch:Batch,rim:readonly (readonly [number,number])[],level:number,depth:number,topColor:number,edgeColor:number,tile:number){
  const vertex=(i:number,h:number):XYZ=>[landing+rim[i][0],level+h,landZ-rim[i][1]]
  const top=(i:number)=>vertex(i,0),base=(i:number)=>vertex(i,-depth)
  batch.planarTriangle(top(0),top(1),top(2),topColor,tile)
  batch.planarTriangle(top(0),top(2),top(3),topColor,tile)
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    batch.quad(top(j),top(i),base(i),base(j),edgeColor)
  }
  batch.quad(base(3),base(2),base(1),base(0),edgeColor)
}

// The cast sill butts against the slab's actual concrete chord without running beneath it.
function upperLanding(m:Batch,stone:Batch) {
  const side=half+.065
  joinPlate(stone,[[-side,run],[side,run],[side,sillEnd(side)],[-side,sillEnd(-side)]],
    deckHeight,.76,0x939d92,0x6a756c,3)
  const fit=(v:number,u:number,h:number,w:number,l:number,t:number,tint:number)=>
    m.box(landing+v,deckHeight+h,landZ-run-u,w,t,l,tint)
  fit(0,.29,.012,half*2,.57,.018,iron)
  for(const s of [-1,1]){
    fit(s*half*.5,.288,.021,half-.007,.545,.012,steel)
    for(const z of [.075,.498])for(const x of [.065,half-.07])
      fit(s*x,z,.03,.035,.035,.013,zinc)
    fit(s*rail,.09,.037,.179,.235,.061,grime)
    for(const u of [.019,.161])for(const v of [-.055,.055])
      fit(s*rail+v,u,.073,.028,.028,.02,zinc)
    // Narrow drainage slots in the heel plate.
    for(let i=0;i<7;i++)fit(s*(.154+i*.083),.33,.028,.032,.195,.004,0x202929)
  }
  for(let k=0;k<11;k++){
    const v=(k-5)*half*.152
    fit(v,.119,.03,.082,.069,.008,k%4===0 ? 0x99805b : yellow)
  }
}

function flight(m:Batch,stone:Batch) {
  const width=half*2-.08
  for(let i=0;i<treads;i++){
    const u=pitch*(i+.5),y=bottom+rise*(i+1),z=landZ-u
    const concrete=i>=treads-cast
    const edge=z+pitch/2
    if(concrete){
      stone.box(landing,y-.24,z,width+.13,.48,pitch,0x909a8d,2)
      m.box(landing,y-.026,edge+.004,width,.053,.015,grime)
      for(const d of [.1,.138])m.box(landing,y+.002,edge-d,width-.24,.005,.012,0x535e55)
    }else{
      // Open risers with four bearing bars and transverse ties underneath.
      for(let j=0;j<4;j++)
        m.box(landing,y-.024,edge-pitch*(.335+.185*j),width,.048,pitch*.124,
          (i+j)%3===0 ? 0x5d6961 : steel)
      for(const k of [-3,-1,1,3])m.box(landing+width*k/8,y-.058,z,.026,.043,pitch*.92,iron)
      for(const s of [-1,1])m.box(landing+s*rail,y-.053,z,.061,.112,pitch*.98,grime)
    }
    const marked=i%6===0 || i===treads-cast-1
    m.box(landing,y-.017,edge-.029,width,.043,.066,marked?yellow:zinc)
    for(const s of [-1,1]){
      m.box(landing+s*(half-.149),y+.008,edge-.029,.022,.009,.022,iron)
      if(concrete||marked)m.box(landing+s*(half-.24),y+.009,edge-.03,.138,.011,.044,concrete?yellow:rust)
    }
  }
  // Bolted cheek plates tie the stringers to the last concrete riser.
  const joint=landZ-run+cast*pitch
  for(const s of [-1,1]){
    const x=landing+s*rail,y=deckHeight-rise*(cast-1)
    m.box(x,y-.24,joint+.018,.158,.46,.033,iron)
    m.box(x,y-.375,joint+.068,.178,.033,.146,rust)
    for(const dy of [.088,.304])for(const dx of [-.051,.051])
      m.box(x+dx,y-dy,joint+.039,.029,.029,.023,zinc)
  }
  // Level gusset at the foot, trimmed to the leading edge of the service deck.
  const side=half+.04
  joinPlate(m,[[-side,footEnd(-side)],[side,footEnd(side)],[side,0],[-side,0]],
    bottom,.18,0x768077,iron,2)
  for(const s of [-1,1])for(const v of [half*.33,half-.13])
    m.box(landing+s*v,bottom+.005,landZ-footEnd(s*v)-.105,.04,.013,.04,iron)
}

export function serviceDescent({metal:m,stone=m}:{metal:Batch;stone?:Batch}){
  buildServiceApron(m)
  const yAt=(u:number)=>bottom+u/run*(deckHeight-bottom)
  const build=()=>{
    upperLanding(m,stone)
    flight(m,stone)
  }
  m.rotatedY(landing,landZ,stairYaw,()=>stone===m?build():stone.rotatedY(landing,landZ,stairYaw,build))
  for(const side of [-1,1]){
    const v=side*rail
    const p=(u:number,h:number)=>descentPoint(u,yAt(u)+h,v)
    m.beam(p(0,-.076),p(run,-.076),.125,iron)
    m.beam(p(run-cast*pitch,-.247),p(run,-.247),.095,grime)
    m.beam(p(0,.055),p(run,.055),.053,steel)
    m.beam(p(0,.99),p(run,.99),.042,zinc)
    m.beam(p(0,.52),p(run,.52),.023,grime)
    for(let i=0;i<=10;i++){
      const u=run*i/10
      m.beam(p(u,-.064),p(u,.99),.035,steel)
      m.beam(p(u,.05),p(u,.217),.053,iron)
      m.beam(p(u,.217),p(u,.25),.049,rust)
      m.beam(p(u,.90),p(u,.987),.044,i%5===0?yellow:grime)
    }
    // Bridge the flat foot plate from each stair string to the existing apron post.
    const bottomRail=(h:number)=>servicePoint(side>0?apronPortal.hi:apronPortal.lo,h,apron.front+apronRailInset)
    m.beam(bottomRail(.14),p(0,.14),.046,iron)
    m.beam(bottomRail(.52),p(0,.52),.023,grime)
    m.beam(bottomRail(1.04),p(0,.99),.040,steel)
    // Worn safety paint flanks the change from poured steps to open grating.
    for(const u of [0,run-pitch*cast,run-.43])m.beam(p(u,.99),p(u+.43,.99),.044,yellow)
  }
  // Use the island's existing rail end posts; the passage has no leaf or hinges.
  for(const [i,v] of [[0,rail],[1,-rail]]){
    const [x,z]=serviceGateEnds[i]
    m.beam([x,deckHeight+.98,z],descentPoint(run,deckHeight+.99,v),.036,steel)
    m.beam([x,deckHeight+.48,z],descentPoint(run,deckHeight+.52,v),.022,grime)
  }
}
