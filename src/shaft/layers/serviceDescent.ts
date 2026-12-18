import type { Batch, XYZ } from '../batch.ts'
import { deckHeight } from '../starter.ts'
import { descent, descentPoint, gateLeaf, landing, landZ, serviceGateEnds, stairYaw } from '../serviceWalk.ts'
import { buildServiceApron } from './serviceApron.ts'
export { descent, descentPoint, serviceGateEnds } from '../serviceWalk.ts'
const {bottom,run,treads,half}=descent

const iron=0x343d39, steel=0x68756d, zinc=0x929487, grime=0x45544c
const yellow=0xb88b48, rust=0x8b5237
const pitch=run/treads, rise=(deckHeight-bottom)/treads, cast=4
const rail=half-.024

// The diagonal joint with the island is covered by a cast sill. The plates
// across the straight edge sit above the concrete and carry the first posts.
function upperLanding(m:Batch,stone:Batch) {
  const pad=2.85
  stone.box(landing,deckHeight-.376,landZ-run-pad/2,2*half+.15,.76,pad,0x939d92,3)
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
    const v=(k-5)*.123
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
  // End plate at the foot of the stairs.
  m.box(landing,bottom-.011,landZ+.159,2*half+.02,.08,.51,steel)
  for(const s of [-1,1])for(const v of [.25,.63])
    m.box(landing+s*v,bottom+.033,landZ+.316,.04,.013,.04,iron)
}

export function serviceDescent({metal:m,stone=m}:{metal:Batch;stone?:Batch}){
  buildServiceApron(m)
  const [a,b]=serviceGateEnds
  const dx=b[0]-a[0],dz=b[1]-a[1], span=Math.hypot(dx,dz)
  const gate=(u:number,y:number,d=0):XYZ=>[
    a[0]+u*dx+d*-dz/span,deckHeight+y,a[1]+u*dz+d*dx/span,
  ]
  const swung=(u:number,h:number):XYZ=>[
    gateLeaf.hinge[0]+gateLeaf.run[0]*u,deckHeight+h,gateLeaf.hinge[1]+gateLeaf.run[1]*u,
  ]
  for(const u of [.035,.965]){
    m.beam(gate(u,.06),gate(u,1.14),.042,iron)
    for(const y of [.23,.83])m.box(...gate(u,y),.13,.09,.13,steel)
  }
  const leafEnd=gateLeaf.length
  for(const h of [.12,.54,1.08])m.beam(swung(0,h),swung(leafEnd,h),.034,h>.8 ? zinc : iron)
  for(let i=0;i<=11;i++){
    const u=i/11*leafEnd
    m.beam(swung(u,.12),swung(u,1.08),i===0||i===11?.033:.018,steel)
  }
  m.box(...swung(leafEnd-.04,.55),.09,.08,.07,rust)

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
    // Worn safety paint flanks the change from poured steps to open grating.
    for(const u of [0,run-pitch*cast,run-.43])m.beam(p(u,.99),p(u+.43,.99),.044,yellow)
  }
  for(const [u,v] of [[0,rail],[1,-rail]]){
    m.beam(gate(u,.99),descentPoint(run,deckHeight+.99,v),.036,steel)
    m.beam(gate(u,.52),descentPoint(run,deckHeight+.52,v),.022,grime)
  }
}
