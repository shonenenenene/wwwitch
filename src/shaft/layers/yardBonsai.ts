import type { Kit } from '../architecture'
import type { Batch, XYZ } from '../batch'
import { bonsai } from '../bonsai.ts'
import { randomSequence } from '../random.ts'
import { yardTree } from '../repairYard.ts'
import { print } from './garagePrints.ts'
import { drum, wire } from './machinery.ts'
import { chassis } from './treeWheels.ts'
import { treeShelter } from './treeShelter.ts'

const copper=0xbf743f, rust=0x8c5135, iron=0x343b37, zinc=0x929586, enamel=0x556b65
const {x,z}=yardTree

export function yardBonsai(kit: Kit, cloth=kit.metal) {
  chassis(kit.metal)
  planter(kit)
  substrate(kit.metal)
  bonsai(kit.foliage,x,z,copper)
  treeShelter(kit.metal,cloth)
}

// Сварной корпус старого фильтра, стянутый поверх заплат двумя стальными лентами.
function planter({metal:m,posters}:Kit){
  const b=m.box.bind(m)
  const rim=(y:number,w:number,d:number):XYZ[]=>[
    [x-w+.157,y,z+d],[x+w-.157,y,z+d],[x+w,y,z+d-.157],[x+w,y,z-d+.157],
    [x+w-.157,y,z-d],[x-w+.157,y,z-d],[x-w,y,z-d+.157],[x-w,y,z+d-.157],
  ]
  const sections=[
    rim(.113,.834,.421),rim(.194,.952,.482),rim(.254,.961,.488),
    rim(.613,1.128,.596),rim(.658,1.152,.612),rim(.699,1.152,.612),
    rim(.699,1.073,.545),rim(.648,1.061,.533),
  ]
  for(let i=0;i<8;i++){
    const j=(i+1)%8
    const base=sections[0]
    m.planarTriangle([x,.113,z],base[j],base[i],iron,1)
    for(let k=1;k<sections.length;k++){
      const lo=sections[k-1],hi=sections[k]
      const tint=[iron,rust,[enamel,0x69716a,0x494943,0x664638][i%4],iron,0x776a51,zinc,iron][k-1]
      m.quad(lo[i],lo[j],hi[j],hi[i],tint)
    }
    const edge=sections[5]
    m.beam(edge[i],edge[j],.014,i%3 ? zinc : 0x915639)
  }
  for(const s of [-1,1]){
    const u=x+s*.67
    b(u,.064,z,.18,.128,1.135,iron)
    b(u,.024,z,.229,.048,1.197,0x57534a)
    for(const dir of [-1,1]){
      const v=z+dir*.556
      b(u,.066,v,.066,.055,.05,rust)
      b(u,.18,z+dir*.477,.124,.113,.057,iron)
      b(u,.638,z+dir*.61,.113,.132,.047,iron)
      m.beam([u,.198,z+dir*.496],[u,.631,z+dir*.626],.062,0x584b3e)
      for(const h of [.188,.652])b(u,h,z+dir*(h<.2 ? .514 : .644),.04,.037,.023,zinc)
    }
    for(let i=-1;i<=1;i++)b(x+s*(1.025+i*.037),.414+i*.078,z,.076,.031,.51,iron)
  }
  b(x-.118,.412,z+.56,.894,.235,.092,iron)
  b(x-.118,.407,z+.611,.864,.186,.018,0x938872)
  posters.patch([x-.119,.408,z+.622],[.785,0,0],[0,.115,0],print.specimen,0xdfd7bd)
  for(const u of [-.529,.29])for(const h of [.342,.478])b(x+u,h,z+.625,.023,.023,.02,rust)
  // Контроль подачи и короткая местная петля полива.
  b(x+.479,.414,z+.547,.249,.266,.144,0x3e4946)
  posters.patch([x+.478,.45,z+.622],[.206,0,0],[0,.123,0],print.gauge)
  b(x+.417,.337,z+.627,.065,.022,.021,0xc0e586)
  b(x+.524,.337,z+.627,.065,.022,.021,0x994735)
  for(const side of [-1,1]) {
    const u=x+side*.801
    drum(m,2,u,.407,z+.558,.072,.118,0x77523c,0x47392f)
    drum(m,2,u,.407,z+.635,.046,.054,zinc,0x2d3732)
    wire(m,[[u,.407,z+.659],[u,.434,z+.69],[u,.666,z+.688],[u,.753,z+.582],
      [u,.757,z+.44],[u,.707,z+.362]],.023,0x212e2e)
  }
}

// Кассета с повторяющимися шестигранными вкладышами и круглыми каналами для раствора.
function substrate(m:Batch){
  const rand=randomSequence(504)
  const colors=[0xb2c6bb,0x869e98,0xa0b9b1,0x92aba4,0xc4d2c2]
  const tau=Math.PI*2
  // Тёмная подложка видна между ячейками.
  m.box(x,.636,z,1.826,.052,1.065,0x263937)
  m.box(x,.636,z,2.127,.052,.751,0x263937)
  for(let i=-9;i<=9;i++)for(let j=-4;j<=4;j++){
    const u=i*.103,v=(j+(i&1)*.5)*.119
    if(Math.abs(v)>.47 || Math.abs(u)+Math.abs(v)>1.35)continue
    const h=.68+.019*rand(), tint=colors[Math.floor(rand()*colors.length)]
    const p=(k:number,r:number,y:number):XYZ=>[x+u+r*Math.cos(tau*k/6),y,z+v+r*Math.sin(tau*k/6)]
    for(let k=0;k<6;k++){
      m.quad(p(k,.065,.66),p(k,.064,h),p(k+1,.064,h),p(k+1,.065,.66),0x526962)
      m.quad(p(k,.064,h),p(k,.014,h),p(k+1,.014,h),p(k+1,.064,h),tint)
    }
  }
  for(const s of [-1,1]){
    wire(m,[[x+.806*s,.716,z+.358],[x+.54*s,.716,z+.414],
      [x+.287*s,.716,z+.355],[x+.182*s,.72,z+.244]],.012,0x537477)
    for(const u of [.55,.789]) m.box(x+s*u,.72,z+.38,.047,.039,.079,0x6a8888)
  }
}
