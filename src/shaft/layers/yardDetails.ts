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
  const {x,z,width,depth}=yardTree
  const p=x-.845,q=z+depth/2-.304
  // Лейка стоит на деревянном мостике поперёк борта.
  metal.box(p,.585,q,.631,.049,.714,wood)
  vessel(metal,p,.61,q,.16,.29,0x778775)
  handle(metal,p,.884,q,.132,iron)
  metal.beam([p-.119,.663,q],[p-.358,.932,q],.036,0x869485)
  metal.box(p-.359,.925,q,.097,.04,.113,zinc)
  // Кольца резинового шланга под штуцером. Конец спущен на бетон.
  const u=x+width/2+.116
  const coil=(a:number,h:number):XYZ=>[u+h,.316+.24*Math.cos(a),z-.426+.24*Math.sin(a)]
  for(let j=0;j<3;j++)for(let i=0;i<16;i++){
    metal.beam(coil(i*Math.PI/8,j*.052),coil((i+1)*Math.PI/8,j*.052),.026,0x475647)
  }
  metal.beam(coil(Math.PI,.104),[u+.38,.029,z-.13],.025,rubber)
  metal.beam([u+.38,.029,z-.13],[u+.354,.029,z+.277],.029,ochre)
  // В старом ведре на крыльце и у корней прижились те же мелкие цветы.
  const potX=homeX+1.23, potZ=doorZ-.37
  vessel(metal,potX,.004,potZ,.192,.305,0x904d36)
  vessel(metal,potX,.283,potZ,.203,.039,zinc)
  vessel(metal,potX,.321,potZ,.175,.006,0x4b3b2e)
  const seed=randomSequence(84)
  for(const [u,h,v,count] of [[potX,.327,potZ,12],[x-.86,.52,z-.74,7],[x+.81,.52,z+.06,5]]) {
    for(let i=0;i<count;i++){
      const a=i*2.39, r=.12+seed()*.12
      const dx=r*Math.sin(a),dz=r*Math.cos(a)
      const y=h+.16+seed()*.25
      const root:XYZ=[u+dx*.38,h,v+dz*.38]
      const tip:XYZ=[u+dx,y,v+dz]
      foliage.beam(root,tip,.008,0x75834c)
      foliage.planarTriangle(root,[u+dx*.73-dz*.23,h+.106,v+dz*.73+dx*.23],
        [u+dx*1.41,h+.183,v+dz*1.41],i%2 ? 0x879653 : 0x566d41,1)
      if(i%3===0)continue
      for(let j=0;j<4;j++) {
        const a=j*Math.PI/2+.24*i, x=Math.cos(a)*.045, z=Math.sin(a)*.045
        foliage.planarTriangle(tip,[u+dx+x,y+.027,v+dz+z],
          [u+dx-z*.54,y+.009,v+dz+x*.54],i%2 ? 0xffc054 : 0xf2e5ad,1)
      }
    }
  }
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
