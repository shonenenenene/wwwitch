import type { Kit } from '../architecture'
import type { Batch, XYZ } from '../batch'
import { cabin } from '../home.ts'
import { homeX, homeZ } from '../starter.ts'
import { seatArmOffset, yardProps } from '../repairYard.ts'
import { print } from './garagePrints.ts'
import { drum, wire } from './machinery.ts'
import { salvagedCase, serviceBarrel } from './yardSupplies.ts'

const iron=0x343b37, zinc=0x818478, ochre=0xb17e42
const rubber=0x252924, warm=0xffb661
const doorZ=homeZ+cabin.front

// На клёпаной накладке осталась одна книга. Корешок защищён старой тканью.
export function teaBreak({metal,posters}: Kit) {
  const [x,z]=yardProps.seat
  const u=x+seatArmOffset-.326, v=z+.114
  const cloth=0x613633, yaw=.28
  metal.rotatedY(u,v,yaw,()=>{
    metal.box(u,.503,v,.27,.008,.38,cloth)
    metal.box(u,.526,v,.256,.038,.364,0xcdb993)
    for(const y of [.514,.535])metal.box(u,y,v,.257,.002,.366,0xa18a68)
    metal.box(u,.549,v,.27,.008,.38,cloth)
    metal.box(u-.128,.528,v,.021,.051,.38,0x462e29)
    metal.box(u-.067,.519,v+.207,.017,.002,.061,0x9d3e2e)
  })
  posters.rotatedY(u,v,yaw,()=>{
    posters.patch([u+.007,.556,v],[.252,0,0],[0,0,-.356],print.jung)
  })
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

function frontSteps({metal,stone,lampGlass=metal}:Kit) {
  const b=metal.box.bind(metal)
  // Крыльцо и вещи у двери запечены в вагончик (models/cabin/entry.ts).
  // Нитка питания от угла вагона к фонарю и далее к мастерской.
  const cable:XYZ[]=[
    [homeX+.84,2.33,doorZ-.147],[homeX,2.36,doorZ-.148],
    [homeX-1.6,2.29,doorZ-.148],[homeX-4.45,2.48,doorZ-.148],
    [20.11,2.48,-.09],[19.63,2.58,-.161],[19.22,2.86,-.311],
  ]
  for(let i=1;i<cable.length;i++)metal.beam(cable[i-1],cable[i],.017,iron)
  for (const u of [homeX-3.98,homeX+3.99]) {
    b(u,2.247,doorZ-.154,.232,.134,.139,iron)
    lampGlass.box(u,2.178,doorZ-.189,.171,.098,.103,warm)
  }
  for(const [x,z,a] of [[24.96,-1.784,.014],[24.86,-2.698,-.061],[24.68,-3.62,-.019],
    [24.82,-4.55,.058],[24.96,-5.51,.031],[24.985,-6.47,0]]) {
    pathSlab(stone,x,z,1.765,.879,a,0xd3cdb3)
  }
  for(let i=0;i<5;i++) pathSlab(stone,23.565-i*1.03,-2.61-i*.07,.983,1.13,.061,0xb6b39e)
}

function supplies({metal}:Kit) {
  const b=metal.box.bind(metal)
  salvagedCase(metal)
  serviceBarrel(metal)
  // Запасные рельсы и стремянка прислонены к задней стене.
  const rear = cabin.back+homeZ
  for(const x of [22.41,23.01])metal.beam([x,.049,rear+.54],[x,2.342,rear+.121],.045,iron)
  for(let i=0;i<7;i++) b(22.71,.242+i*.305,rear+.508-i*.056,.603,.062,.1,zinc)
  for(let i=0;i<3;i++)metal.beam([23.335+i*.134,.025,rear+.49],[23.53+i*.124,1.86-i*.147,rear+.113],.035,iron)
}

function porchLamp({metal,lampGlass=metal}:Kit) {
  const x=homeX+1.23,z=doorZ-.37,b=metal.box.bind(metal)
  // Переноска на ящике аккумулятора: резиновые пятки, замки и складная скоба.
  b(x,.056,z,.304,.072,.236,iron)
  b(x,.086,z,.316,.015,.248,0x596257)
  b(x,.167,z,.28,.148,.202,ochre)
  b(x,.241,z,.286,.009,.208,rubber)
  b(x,.251,z,.294,.015,.217,0xbf9056)
  for(const s of [-1,1]){
    for(const t of [-1,1])b(x+s*.115,.011,z+t*.085,.054,.022,.053,rubber)
    const u=x+s*.126
    b(u,.091,z-.119,.026,.057,.014,zinc)
    b(u,.085,z-.128,.019,.027,.009,0xb6ab8e)
    for(let i=0;i<4;i++)b(x+s*.14,.131+i*.021,z+.009,.005,.009,.106,iron)
    drum(metal,0,x+s*.146,.218,z,.023,.021,iron,zinc)
    wire(metal,[[x+s*.149,.218,z],[x+s*.149,.325,z+.021],
      [x+s*.12,.354,z+.025],[x+s*.086,.354,z+.025]],.009,zinc)
  }
  drum(metal,0,x,.354,z+.025,.018,.182,rubber,iron)
  b(x-.068,.263,z-.048,.067,.012,.043,iron)
  b(x-.081,.272,z-.048,.029,.012,.03,0xa44329)
  // Сквозь металлическую решётку виден утопленный ребристый рассеиватель.
  b(x,.167,z-.106,.221,.124,.019,iron)
  b(x,.167,z-.115,.194,.095,.011,0xbba77b)
  for(let i=-2;i<=2;i++)lampGlass.box(x,.167+i*.017,z-.121,.186,.012,.005,0xefd39a)
  for(const s of [-1,1])b(x,.167+s*.053,z-.126,.214,.011,.029,zinc)
  for(let i=-2;i<=2;i++)b(x+i*.038,.167,z-.137,.006,.107,.008,iron)
}

export function livedInYard(kit:Kit) {
  frontSteps(kit)
  porchLamp(kit)
  supplies(kit)
}
