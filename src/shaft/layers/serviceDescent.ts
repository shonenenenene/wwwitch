import type { Batch, XYZ } from '../batch.ts'
import { deckHeight, homeX, islandRadius } from '../starter.ts'
import { towerService, towerWorld, towerYaw } from './transmissionTower.ts'

const treads=41, half=.69, bottom=towerService.y
// Левая половина площадки, если смотреть от островка. Щит остаётся по правую руку.
const [landing,,landZ]=towerWorld([towerService.x+1.23,bottom,towerService.z])
// Калитку держим на прежней дуге ограждения, угол марша определяют две площадки.
const gateAngle=Math.atan2(9.29,18.14-homeX)
const opening=Math.asin(1.107/islandRadius)
const gateEnd=(a:number):[number,number]=>[homeX+Math.cos(a)*islandRadius,Math.sin(a)*islandRadius]
export const serviceGateEnds=[gateEnd(gateAngle-opening),gateEnd(gateAngle+opening)] as const
const [[aX,aZ],[bX,bZ]]=serviceGateEnds
const x=(aX+bX)/2,z=(aZ+bZ)/2
const stairYaw=Math.atan2(landing-x,landZ-z)
const c=Math.cos(stairYaw),s=Math.sin(stairYaw)
const axis=[-s,-c] as const
export function descentPoint(u:number,y:number,v:number):XYZ {
  return [landing+u*axis[0]+v*c,y,landZ+u*axis[1]-v*s]
}

function toDeck(v:number) {
  const x=landing+v*c-homeX,z=landZ-v*s
  const forward=x*s+z*c, across=x*c-z*s
  return forward-Math.sqrt(islandRadius**2-across*across)
}
const run=Math.min(toDeck(half),toDeck(-half))-.035
export const descent={x,z,bottom,treads,run,axis}

const iron=0x343d39, steel=0x68756d, zinc=0x929487, grime=0x45544c
const yellow=0x9b8052, rust=0x8b5237

export function serviceDescent({metal:m}:{metal:Batch}){
  const [a,b]=serviceGateEnds
  const dx=b[0]-a[0],dz=b[1]-a[1], span=Math.hypot(dx,dz)
  const gate=(u:number,y:number,d=0):XYZ=>[
    a[0]+u*dx+d*-dz/span,deckHeight+y,a[1]+u*dz+d*dx/span,
  ]
  const cross=(u:number,v:number,h:number,r:number,tint:number)=>m.beam(gate(u,h),gate(v,h),r,tint)
  // Прямые прутья, без диагонали и без крупной коробки в центре.
  for(const u of [.035,.965]){
    m.beam(gate(u,.06),gate(u,1.14),.042,iron)
    for(const y of [.23,.83])m.box(...gate(u,y),.13,.09,.13,steel)
  }
  for(const h of [.12,.54,1.12])cross(.035,.965,h,.039,h>.6 ? zinc : iron)
  for(let i=1;i<12;i++){
    const u=i/12
    m.beam(gate(u,.14),gate(u,1.09),.016,steel)
  }
  m.box(...gate(.898,.584,.038),.078,.073,.105,0x645640)
  cross(.884,.967,.626,.024,zinc)

  // Один прямой марш. Верхняя стыковочная площадка лишь повторяет дугу кромки;
  // внизу рёбра ступеней продолжаются в свободную часть старого настила.
  const rise=(deckHeight-bottom)/treads
  const yAt=(u:number)=>bottom+u/run*(deckHeight-bottom)
  m.rotatedY(landing,landZ,stairYaw,()=>{
    for(let i=0;i<treads;i++){
      const u=run*(i+.5)/treads,y=bottom+rise*(i+1)
      for(let n=0;n<4;n++){
        const w=u+(n-1.5)*run/treads*.24
        m.box(landing,y-.023,landZ-w,1.23,.046,run/treads*.193,n===3 ? (i%6 ? zinc : yellow) : steel)
      }
      m.box(landing,y-.069,landZ-u,1.19,.027,run/treads*.89,iron)
      for(const side of [-1,1])m.box(landing+side*.588,y-.035,landZ-u,.047,.073,run/treads*.95,grime)
    }
    m.box(landing,bottom-.039,landZ+.159,1.307,.08,.51,steel)
  })
  for(const side of [-1,1]){
    const v=side*.623
    m.beam(descentPoint(0,bottom-.15,v),descentPoint(run,deckHeight-.15,v),.10,iron)
    m.beam(descentPoint(0,bottom+.99,v),descentPoint(run,deckHeight+.99,v),.036,steel)
    m.beam(descentPoint(0,bottom+.52,v),descentPoint(run,deckHeight+.52,v),.022,grime)
    for(const d of [0,.205,.41,.615,.82,1]){
      const u=run*d
      m.beam(descentPoint(u,yAt(u)-.096,v),descentPoint(u,yAt(u)+.99,v),.024,zinc)
    }
  }
  const cap=descentPoint(run,deckHeight+.006,half), heel=descentPoint(run,deckHeight+.006,-half)
  m.planarTriangle(gate(0,.006),gate(1,.006),heel,steel,4)
  m.planarTriangle(gate(0,.006),heel,cap,steel,4)
  for(const [u,v] of [[0,.623],[1,-.623]]){
    m.beam(gate(u,.99),descentPoint(run,deckHeight+.99,v),.036,steel)
    m.beam(gate(u,.52),descentPoint(run,deckHeight+.52,v),.022,grime)
  }

  // Закрытая дверь в будке остаётся в стороне от нижней ступени.
  const [lx,,lz]=towerWorld([towerService.doorX,0,towerService.doorZ])
  m.rotatedY(lx,lz,towerYaw,()=>{
    m.box(lx,bottom+.735,lz-.024,.932,1.492,.071,iron)
    m.box(lx,bottom+.724,lz-.064,.811,1.404,.031,0x48544d)
    for(const side of [-1,1])m.box(lx+side*.441,bottom+.734,lz-.073,.051,1.456,.053,steel)
    m.box(lx+.27,bottom+.642,lz-.093,.116,.176,.052,iron)
    m.beam([lx+.218,bottom+.663,lz-.129],[lx+.349,bottom+.663,lz-.129],.024,zinc)
    m.box(lx,bottom+1.224,lz-.084,.338,.195,.038,iron)
    for(let i=0;i<3;i++)m.box(lx,bottom+1.166+i*.045,lz-.114,.285,.017,.024,i%2 ? zinc : grime)
    m.box(lx+.38,bottom+.16,lz-.09,.038,.157,.041,rust)
  })
}
