import { addRadioFeed } from './relayRadioFeed.ts'
import type { Batch, XYZ } from '../batch.ts'
import { apron, apronPortal, apronRailInset, apronX, apronZ, descent, panelSite } from '../serviceWalk.ts'
import { towerYaw } from './transmissionTower.ts'

const raw=0x5b625a, dark=0x333d39, rim=0x7d8171, rust=0x79614b, stripe=0xa39363
export function buildServiceApron(m:Batch){
  const y=descent.bottom
  m.rotatedY(apronX,apronZ,towerYaw,()=>{
    const p=(a:number,h:number,b:number):XYZ=>[apronX+a,y+h,apronZ+b]
    const box=(v:number,h:number,d:number,w:number,t:number,l:number,col:number)=>m.box(...p(v,h,d),w,t,l,col)
    const {right,left,front,back}=apron
    // A continuous structural load deck, raised traffic plates, bolted underframe.
    const w=left-right, depth=back-front, cx=(left+right)/2,cz=(back+front)/2
    box(cx,-.255,cz,w,.39,depth,0x414844)
    const nx=9,nz=7, tile=w/nx, seam=depth/nz
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const v=right+(i+.5)*tile,d=front+(j+.5)*seam
      const color=[raw,0x535e58,0x59645b,0x515b54][(i*7+j*j+3*j)%4]
      box(v,-.036,d-(j===0?.0045:0),tile-.018,.072,seam-(j===0?.009:.018),color)
      for(const q of [-1,1])for(const a of [-1,1])
        box(v+a*(tile*.5-.088),.006,d+q*(seam*.5-.082),.058,.012,.051,0x434a43)
    }
    const posts=new Set<string>()
    const edge=(a:number,b:number,c:number,d:number)=>{
      const segs=Math.ceil(Math.hypot(c-a,d-b)/1.30)
      for(let i=0;i<=segs;i++){
        const f=i/segs,v=a+(c-a)*f,z=b+(d-b)*f
        const key=v.toFixed(3)+':'+z.toFixed(3)
        if(posts.has(key))continue
        posts.add(key)
        box(v,.50,z,.056,1.08,.056,dark)
        box(v,.035,z,.13,.064,.13,rust)
      }
      for(const [h,r,color] of [[.14,.053,rust],[.52,.025,raw],[1.04,.042,rim]])
        m.beam(p(a,h,b),p(c,h,d),r,color)
      m.beam(p(a,-.28,b),p(c,-.28,d),.104,dark)
    }
    const e=apronRailInset,b=front+e,a=right+e,c=left-e,d=back-e
    edge(a,b,apronPortal.lo,b);edge(apronPortal.hi,b,c,b)
    edge(c,b,c,d);edge(c,d,a,d);edge(a,d,a,b)
    for(const u of [.05,.31,.57,.83]){
      const v=right+w*u
      box(v,-.50,cz,.18,.31,depth-.08,dark)
      box(v,-.632,cz,.34,.062,depth-.14,rust)
    }
    for(const u of [.12,.50,.88]){
      const z=front+depth*u
      box(cx,-.78,z,w-.08,.31,.21,dark)
      box(cx,-.913,z,w-.13,.058,.40,raw)
    }
    for(const a of [right+.08,left-.08])for(const d of [front+.52,back-.32]){
      const sign=a<cx?-1:1
      m.beam(p(a,-.51,d),p(a+.43*sign,-2.62,d+.46),.16,raw)
      box(a+.43*sign,-2.62,d+.46,.43,.45,.47,rust)
    }
    // Old safety chevrons survive only at the two jambs, not across the whole floor.
    for(const side of [-1,1])for(let i=0;i<5;i++){
      const a=(side<0 ? apronPortal.lo : apronPortal.hi)+(.10+i*.135)*side
      m.beam(p(a,.007,front+.18),p(a+.085*side,.007,front+.425),.014,stripe)
    }
  })
  // The door, its two lamps and the interaction zone share the same local axes.
  const {x,z,yaw}=panelSite
  m.rotatedY(x,z,yaw,()=>{
    const p=(u:number,h:number,b:number):XYZ=>[x+u,y+h,z+b]
    const box=(v:number,h:number,d:number,w:number,t:number,l:number,col:number)=>m.box(...p(v,h,d),w,t,l,col)
    const gasket=0x202827,zinc=0x9a9d8b, enamel=0x6a786e
    // Floor-standing feeder with a recessed central switch and two fuse banks.
    box(0,.085,0,1.43,.17,.74,dark)
    box(0,.94,-.132,1.32,1.62,.49,raw)
    box(0,1.77,-.085,1.43,.09,.63,rim)
    box(0,.425,.135,1.25,.515,.065,enamel)
    for(const side of [-1,1]){
      const v=.515*side
      box(v,1.205,.135,.246,.986,.085,gasket)
      for(let j=0;j<3;j++){
        const h=.86+j*.288
        box(v,h,.185,.135,.204,.062,rim)
        box(v,h,.22,.094,.135,.05,dark)
        box(v,h+.018,.25,.109,.045,.02,j===1?rust:stripe)
      }
      for(let j=0;j<5;j++)box(side*.32,.3+j*.058,.178,.44,.024,.027,dark)
      for(const h of [.223,1.665])box(.61*side,h,.187,.035,.035,.04,zinc)
    }
    // Insulated leads leave the two porcelain bushings, sag toward the
    // rear rail, then run along it to the pylon side of the platform.
    for(const side of [-1,1]){
      const v=side*.51,end=7.9+side*.16,depth=-.68+side*.075
      for(let j=0;j<4;j++)box(v,1.83+j*.063,-.12,j%2?.1:.16,.065,j%2?.1:.16,j%2?zinc:gasket)
      const cable:XYZ[]=[p(v,2.07,-.12),p(v,2.35,-.12),p(v+.08,2.51,-.22)]
      for(let j=0;j<=16;j++){
        const t=j/16
        cable.push(p(v+.23+(end-v-.23)*t,2.55+side*.11+t*1.6-1.11*Math.sin(t*Math.PI),depth))
      }
      for(let j=1;j<cable.length;j++)m.beam(cable[j-1],cable[j],.056,side>0?0x492f20:0x191f1e)
      box(end,4.14+side*.11,depth,.16,.25,.17,zinc)
      // Terminate on the near lattice corner at world height 4 m.
      const joint=p(8.13+side*.12,4-y,12.529)
      m.beam(p(end,4.15,depth),joint,.055,gasket)
      box(8.13+side*.12,4-y,12.529,.25,.32,.38,rim)
    }
    box(7.9,2.09,-.68,.17,4.18,.17,raw)
    box(7.9,4.04,-.68,.73,.11,.14,rim)
    for(const a of [-.23,.23]){
      box(a,.61,0,.075,1.22,.075,dark);box(a,.03,0,.21,.064,.20,rust)
      for(const dx of [-.065,.065])box(a+dx,.071,.061,.029,.019,.03,zinc)
      box(a,.706,0,.12,.099,.12,raw)
    }
    box(0,.35,0,.47,.055,.046,raw)
    for(const a of [-.094,-.023]){
      m.beam(p(a,.04,.055),p(a,.79,.055),.023,gasket)
      for(const h of [.043,.71])box(a,h,.055,.054,.084,.057,rust)
    }
    box(-.058,.35,.075,.142,.038,.033,rim)
    box(0,1.11,0,.72,.72,.28,raw)
    box(0,1.1,.151,.656,.643,.032,gasket)
    box(0,1.1,.176,.629,.618,.03,enamel)
    box(0,1.495,.025,.82,.055,.38,rim)
    box(0,1.462,.211,.82,.042,.022,dark)
    for(const h of [.922,1.287]){
      box(-.312,h,.19,.076,.085,.025,dark)
      box(-.34,h,.206,.037,.119,.039,rim)
      box(-.34,h,.209,.041,.039,.043,rust)
    }
    for(const a of [-.266,.266])for(const h of [.841,1.361])
      box(a,h,.198,.021,.022,.018,zinc)

    // Guarded amber push button, stamped light symbol and a recessed telltale.
    box(-.11,1.08,.199,.24,.254,.026,rim)
    box(-.11,1.08,.219,.205,.215,.024,gasket)
    box(-.11,1.08,.245,.144,.146,.039,0xad5029)
    box(-.11,1.08,.267,.117,.117,.012,0xdc8044)
    for(const a of [-.215,-.005])box(a,1.08,.243,.023,.20,.091,dark)
    box(-.11,1.29,.201,.19,.108,.019,dark)
    box(-.11,1.294,.213,.04,.04,.008,0xf2da90)
    for(let i=0;i<8;i++){
      const ray=(r:number)=>p(-.11+r*Math.cos(i*Math.PI/4),1.294+r*Math.sin(i*Math.PI/4),.214)
      m.beam(ray(.031),ray(.044),.005,stripe)
    }
    box(.12,1.24,.201,.106,.12,.031,gasket)
    box(.12,1.31,.231,.135,.021,.079,rim)
    for(let i=0;i<4;i++){
      const h=.918+i*.046
      box(.12,h,.196,.146,.023,.014,gasket)
      box(.12,h+.013,.208,.153,.015,.033,rim)
    }
    for(const h of [1.01,1.16])box(.265,h,.23,.041,.031,.087,dark)
    box(.265,1.085,.275,.032,.18,.027,zinc)
    m.beam(p(-.21,1.48,-.06),p(-.21,2.12,-.06),.033,raw)
    m.beam(p(-.21,2.12,-.06),p(0,2.12,.04),.033,raw)
    box(-.21,1.56,-.06,.096,.082,.096,dark)
    box(0,2.13,.06,.57,.17,.27,dark)
    box(0,2.209,.06,.606,.03,.309,rim)
    for(const a of [-.26,.26])box(a,2.04,.068,.032,.066,.207,raw)
    for(const a of [-.16,0,.16])box(a,2.018,.079,.014,.017,.212,raw)
  })
  addRadioFeed(m)
}
