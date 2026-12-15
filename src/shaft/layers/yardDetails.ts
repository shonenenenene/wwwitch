import type { Kit } from '../architecture'
import type { Batch, XYZ } from '../batch'
import { randomSequence } from '../random.ts'
import { cabin } from '../home.ts'
import { homeX, homeZ } from '../starter.ts'
import { repairShedSite, toolCase, shedFront, yardProps, yardTree } from '../repairYard.ts'

const iron=0x343b37, zinc=0x818478, wood=0x976f4c, ochre=0xb17e42
const rubber=0x252924, enamel=0xe0d5b3, warm=0xffb661
const doorZ=homeZ+cabin.front

function vessel(m:Batch,x:number,y:number,z:number,r:number,h:number,color:number) {
  const rim = (i:number,dy:number):XYZ => [x+r*Math.cos(i*Math.PI/6),y+dy,z+r*Math.sin(i*Math.PI/6)]
  for(let i=0;i<12;i++){
    const a=rim(i,h),b=rim(i+1,h)
    m.quad(rim(i,0),a,b,rim(i+1,0),color)
    m.quad(b,a,[x,y+h,z],[x,y+h,z],color)
    m.beam(a,b,r*.046,zinc)
  }
}

function handle(m:Batch,x:number,y:number,z:number,r:number,tint:number) {
  const arc=(a:number):XYZ=>[x+r*Math.cos(a),y+r*Math.sin(a),z]
  for(let i=0;i<10;i++)m.beam(arc(i*Math.PI/10),arc((i+1)*Math.PI/10),.011,tint)
}

// Лавка стоит боком к проходу. На дальнем краю забыты термос и эмалированная кружка.
export function teaBreak({metal}: Kit) {
  const [x,z]=yardProps.seat
  const y=.495
  vessel(metal,x+.919,y,z+.08,.087,.344,0x9b442e)
  vessel(metal,x+.919,y+.344,z+.08,.075,.09,zinc)
  vessel(metal,x+.665,y,z+.144,.07,.117,enamel)
  vessel(metal,x+.665,y+.116,z+.144,.058,.004,0x35271c)
  metal.box(x+.74,y+.06,z+.146,.062,.025,.02,enamel)
  metal.box(x-.781,y+.018,z+.087,.378,.037,.27,0x64482c)
  metal.box(x-.781,y+.042,z+.087,.359,.018,.253,0xcab78b)
  metal.box(x-.79,y+.056,z+.09,.38,.012,.268,0x83532e)
  metal.box(x-.905,y+.066,z+.09,.018,.012,.269,iron)
}

function pathSlab(stone:Batch,x:number,z:number,w:number,d:number,angle:number,tint:number) {
  const corner = (dx:number,dz:number):XYZ => [
    x+w*dx*Math.cos(angle)-d*dz*Math.sin(angle), .012,
    z+d*dz*Math.cos(angle)+w*dx*Math.sin(angle),
  ]
  const a=corner(-.5,-.5),b=corner(-.5,.5),c=corner(.5,.5),e=corner(.5,-.5)
  stone.planarTriangle(a,b,c,tint,3.8)
  stone.planarTriangle(a,c,e,tint,3.8)
}

export function workshopApron({stone,metal}:Kit) {
  const {x,opening}=repairShedSite
  pathSlab(stone,x,shedFront-.77,opening+.13,1.51,0,0x838579)
  const lamp=x+opening/2+.24
  metal.box(lamp,2.14,shedFront-.171,.18,.27,.15,iron)
  metal.box(lamp,2.135,shedFront-.26,.105,.174,.059,warm)
  metal.box(lamp,2.26,shedFront-.236,.239,.038,.246,zinc)
  const [u,v,w,d] = toolCase
  metal.box(u,.237,v,w-.034,.405,d-.028,0xa15138)
  metal.box(u,.466,v,w,.058,d,iron)
  metal.box(u+.343,.386,v,.04,.127,.148,zinc)
  // Небольшая решётка для грязной обуви.
  metal.box(x,.024,shedFront-.432,1.85,.022,.466,iron)
  for(let i=-9;i<=9;i++) metal.box(x+.094*i,.041,shedFront-.432,.041,.016,.43,0x6a7165)
}

function frontSteps({metal,stone}:Kit) {
  const b=metal.box.bind(metal)
  // Потёртые доски, резиновый коврик, сапоги под навесом.
  for(let i=0;i<7;i++) b(homeX,.019,doorZ-.209-i*.207,1.91,.039,.2,i%3 ? 0x866946 : 0x745538)
  b(homeX,.045,doorZ-.528,.91,.018,.549,rubber)
  for(let i=-7;i<=7;i++) b(homeX+i*.057,.058,doorZ-.528,.026,.008,.51,0x535243)
  for(let i=0;i<2;i++) {
    const x=homeX+.631+i*.161, z=doorZ-.408+.069*i
    b(x,.102,z-.075,.121,.122,.281,0x393e2f)
    b(x,.242,z,.119,.335,.141,0x444835)
    b(x,.405,z,.133,.035,.16,0x6a6449)
    b(x,.425,z,.099,.009,.126,0x171b18)
  }
  // Нитка питания от угла вагона к фонарю и далее к мастерской.
  const cable:XYZ[]=[
    [homeX+.84,2.33,doorZ-.147],[homeX,2.36,doorZ-.148],
    [homeX-1.6,2.29,doorZ-.148],[homeX-4.45,2.48,doorZ-.148],
    [20.11,2.48,-.09],[19.63,2.58,-.161],[19.22,2.86,-.311],
  ]
  for(let i=1;i<cable.length;i++)metal.beam(cable[i-1],cable[i],.017,iron)
  for (const u of [homeX-3.98,homeX+3.99]) {
    b(u,2.247,doorZ-.154,.232,.134,.139,iron)
    b(u,2.178,doorZ-.189,.171,.098,.103,warm)
  }
  for(const [x,z,a] of [[24.96,-1.784,.014],[25.02,-2.698,-.026],[24.99,-3.62,.02],
    [24.99,-4.55,-.024],[24.96,-5.51,.031],[24.985,-6.47,0]]) {
    pathSlab(stone,x,z,1.765,.879,a,0xd3cdb3)
  }
  for(let i=0;i<5;i++) pathSlab(stone,23.565-i*1.03,-2.61-i*.07,.983,1.13,.061,0xb6b39e)
}

function supplies({metal,stone}:Kit) {
  const b=metal.box.bind(metal)
  const [x,z,w,d]=yardProps.boxes
  // Контейнер служит вторым рабочим столиком возле тележки.
  b(x,.245,z,w,.466,d,0x765737)
  for(const s of [-1,1]){
    for (let i=0;i<4;i++) b(x,.079+i*.111,z+s*d/2,w,.095,.028,wood)
    for(const t of [-1,1]) b(x+s*.36,.252,z+t*d/2,.063,.482,.051,iron)
  }
  b(x,.5,z,w+.026,.048,d+.035,0x957953)
  const [tx,tz,tw]=yardProps.timber
  for(const dx of [-.98,.98])b(tx+dx,.063,tz,.193,.126,.722,iron)
  for(let i=0;i<12;i++){
    const length=tw-.05-(i%3)*.153
    b(tx+Math.sin(i)*.068,.17+i*.081,tz+.019*(i%3),length,.071,.638,i%2 ? 0x816347 : wood)
  }
  for(const s of [-1,1])b(tx+s*.67,.605,tz,.047,1,.727,0x505040)
  const [rx,rz]=yardProps.barrel
  vessel(metal,rx,.007,rz,.367,1.036,0x4c6660)
  for (const y of [.137,.779]) vessel(metal,rx,y,rz,.378,.051,iron)
  metal.beam([rx,2.573,rz-.537],[rx,1.23,rz-.537],.05,zinc)
  metal.beam([rx,1.23,rz-.537],[rx,1.158,rz],.05,zinc)
  b(rx,1.112,rz,.096,.114,.095,zinc)
  // Запасные рельсы и стремянка прислонены к задней стене.
  const rear = cabin.back+homeZ
  for(const x of [22.41,23.01])metal.beam([x,.049,rear+.54],[x,2.342,rear+.121],.045,wood)
  for(let i=0;i<7;i++) b(22.71,.242+i*.305,rear+.508-i*.056,.603,.062,.1,zinc)
  for(let i=0;i<3;i++)metal.beam([23.335+i*.134,.025,rear+.49],[23.53+i*.124,1.86-i*.147,rear+.113],.035,iron)
  pathSlab(stone,tx,tz+.24,3.8,1.136,0,0x73746a)
}

function gardenTools({metal,foliage}:Kit) {
  const {x,z,depth}=yardTree
  const p=x-.845,q=z+depth/2-.304
  // Лейка стоит на деревянном мостике поперёк борта.
  metal.box(p,.585,q,.631,.049,.714,wood)
  vessel(metal,p,.61,q,.16,.29,0x778775)
  handle(metal,p,.884,q,.132,iron)
  metal.beam([p-.119,.663,q],[p-.358,.932,q],.036,0x869485)
  metal.box(p-.359,.925,q,.097,.04,.113,zinc)
  // У входа оставили переносной рабочий фонарь вместо цветочного горшка.
  const lampX=homeX+1.23,lampZ=doorZ-.37
  metal.box(lampX,.048,lampZ,.31,.096,.27,iron)
  metal.box(lampX,.169,lampZ,.28,.174,.198,ochre)
  metal.box(lampX,.183,lampZ-.104,.214,.104,.018,zinc)
  metal.box(lampX,.183,lampZ-.114,.177,.076,.008,0xbeb9a3)
  for(const side of [-1,1]) {
    const u=lampX+side*.103
    metal.beam([u,.251,lampZ],[u,.354,lampZ],.023,iron)
  }
  metal.beam([lampX-.103,.354,lampZ],[lampX+.103,.354,lampZ],.029,rubber)
  // Под кроной скапливаются упавшие листья, особенно в щелях плит.
  const rand=randomSequence(572)
  for(let i=0;i<94;i++){
    const a=rand()*6.28, r=1.46+rand()**2*.96
    const px=x+r*Math.sin(a),pz=z+r*Math.cos(a)
    const size=.023+rand()*.054
    foliage.quad([px-size,.009,pz],[px,.018,pz+size*.48],[px+size,.011,pz+.014],
      [px+size*.31,.017,pz-size*.44],i%3 ? 0x83783a : 0xb18640)
  }
}

export function livedInYard(kit:Kit) {
  frontSteps(kit)
  gardenTools(kit)
  supplies(kit)
}
