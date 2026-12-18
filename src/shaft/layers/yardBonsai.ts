import { BoxGeometry, Mesh, MeshBasicMaterial, type Group, type Material } from 'three'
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
  posters.patch([x-.119,.408,z+.623],[.785,0,0],[0,.148,0],print.specimen,0xfff3d9)
  for(const u of [-.529,.29])for(const h of [.342,.478])b(x+u,h,z+.625,.023,.023,.02,rust)
  // Контроль подачи и короткая местная петля полива.
  controlPanel(m,posters)
  for(const side of [-1,1]) {
    const u=x+side*.801
    drum(m,2,u,.407,z+.558,.072,.118,0x77523c,0x47392f)
    drum(m,2,u,.407,z+.635,.046,.054,zinc,0x2d3732)
    wire(m,[[u,.407,z+.659],[u,.434,z+.69],[u,.666,z+.688],[u,.753,z+.582],
      [u,.757,z+.44],[u,.707,z+.362]],.023,0x212e2e)
  }
}

// Три механические клавиши под амперметром насоса. Штампованные ободки и цветные колпачки с маркировкой.
function controlPanel(m:Batch,posters:Batch){
  const u=x+.479, h=.337
  m.box(u,.414,z+.547,.249,.266,.144,0x3e4946)
  m.box(u,.451,z+.621,.22,.137,.011,iron)
  posters.patch([u,.451,z+.629],[.206,0,0],[0,.123,0],print.gauge)
  drum(m,2,u,.397,z+.634,.009,.007,zinc,iron)
  for(const s of [-1,1])m.box(u+s*.107,.532,z+.622,.014,.014,.008,zinc)
  const buttons=[0x4f896c,0xcfab61,0xaf4934]
  for(const [i,tint] of buttons.entries()){
    const a=u+(i-1)*.072
    drum(m,2,a,h,z+.625,.033,.016,0x625e4f,0xaba690)
    drum(m,2,a,h,z+.635,.029,.009,iron,0x222821)
    drum(m,2,a,h,z+.646,.023,.019,tint,tint)
  }
  const glyph=0xffefbf
  m.planarTriangle([u-.08,h-.012,z+.657],[u-.059,h,z+.657],[u-.08,h+.012,z+.657],glyph,1)
  for(const s of [-1,1])m.box(u+s*.006,h,z+.657,.006,.02,.004,iron)
  m.box(u+.072,h,z+.657,.019,.019,.004,glyph)
}

// Кассета с повторяющимися шестигранными вкладышами и круглыми каналами для раствора.
export function mountSpecimenBus(tree:Group,finish:Material){
  // Meter rests on its mechanical stop with no current. Keep the former working reading.
  const length=Math.hypot(.028,.089), u=x+.479
  const body=new BoxGeometry(.0045,length,.0036)
  body.translate(0,length/2,0)
  const needle=new Mesh(body,new MeshBasicMaterial({color:0x29251f}))
  needle.name='FLORA-11 ammeter';needle.position.set(u,.397,z+.634)
  const lamp=new Mesh(new BoxGeometry(.028,.018,.009),new MeshBasicMaterial({color:0x9debb1,toneMapped:false}))
  lamp.name='FLORA-11 bus pilot';lamp.position.set(u-.077,.51,z+.634)
  // Low-power task strip under the opaque ridge, not an emissive tree.
  const mount=new Mesh(new BoxGeometry(.50,.034,.077),finish)
  mount.position.set(x,3.126,z+.04)
  const strip=new Mesh(new BoxGeometry(.452,.012,.048),new MeshBasicMaterial({color:0xe9dbab,toneMapped:false}))
  strip.position.y=-.021;mount.add(strip);tree.add(needle,lamp,mount)
  return (v:number)=>{needle.rotation.z=.69+(-Math.atan2(.028,.089)-.69)*v;lamp.visible=strip.visible=v>.45}
}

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
