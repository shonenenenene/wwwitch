import type { Assembly, Parts, XYZ } from './parts.ts'
import { drum } from './parts.ts'
import { repairShedSite as shed, shedFront as front, toolCase } from '../../src/shaft/repairYard.ts'
import { regions } from '../../src/shaft/cabin/regions.ts'
import { print } from '../../src/shaft/layers/garagePrints.ts'

const iron = 0x38423e, charcoal = 0x222b29, zinc = 0xa2a693, rust = 0x965e43
const paint = 0x788c7e, enamel = 0xddd2ae
const back = front + shed.depth
const ceiling = (z: number) => 3.08 - (z-front)*.11

// Folded tin with a longer lip over the entrance. The underside is seen from the bench.
function tinRoof(metal: Parts) {
  const x0 = shed.x-shed.width/2-.23, z0 = front-.42, z1 = back+.24
  const pitch = (shed.width+.46)/22
  const point = (i: number, z: number, rise = 0): XYZ => [x0+i*pitch,ceiling(z)+rise,z]
  metal.quad(point(0,z0),point(22,z0),point(22,z1),point(0,z1),iron)
  for (let i=0;i<22;i++) {
    const strip = (a: number,b: number,ha: number,hb: number,color: number) => {
      metal.quad(point(a,z0,ha),point(a,z1,ha),point(b,z1,hb),point(b,z0,hb),color)
    }
    strip(i,i+.2,.025,.085,i%6 ? 0x6e7569 : 0x80563c)
    strip(i+.2,i+.4,.085,.025,iron)
    strip(i+.4,i+1,.025,.025,i===5 || i===18 || i===6 ? 0x714e36 : 0x535f57)
  }
  // Сверху видны два листа, которыми залатали крышу.
  for(const [i,z,w,d] of [[2,z0+.65,5,1.54],[13,z1-1.66,6,.993]]){
    const lifted=(u:number,v:number)=>point(u,v,.091)
    metal.quad(lifted(i,z),lifted(i,z+d),lifted(i+w,z+d),lifted(i+w,z),i===2 ? 0x765540 : 0x545c54)
    for(const u of [i+.28,i+w-.28]){
      metal.beam(lifted(u,z),lifted(u,z+d),.022,0x535044)
      for(const v of [z+.093,z+d-.093])metal.box(...point(u,v,.116),.047,.031,.047,zinc)
    }
  }
  for (const z of [z0,z1]) metal.box(shed.x,ceiling(z)-.02,z,shed.width+.5,.105,.068,iron)
  for (const i of [0,22]) metal.beam(point(i,z0),point(i,z1),.065,0x697568)
}

// Обломки обвязки шахты. Между сколами видны прутки, у стыков стальные накладки.
function lintel({stone,metal}:Assembly){
  const {x}=shed
  const z=front-.162
  const slab=(outline:number[][],color:number)=>stone.plate(x,2.44,z,.145,color,outline)
  slab([[-2.17,0],[-1.42,0],[-1.32,.081],[-1.183,.04],[-.71,.04],[-.615,.127],
    [-.543,.115],[-.377,.288],[-.222,.305],[-.325,.423],[-.21,.558],[-2.131,.558],[-2.17,.423]],0xb3a488)
  slab([[-.162,.548],[-.273,.437],[-.152,.291],[-.332,.251],[-.485,.096],[-.463,.012],
    [.841,.012],[.917,.067],[.899,.239],[1.029,.315],[.929,.549]],0x818579)
  slab([[1.004,.558],[1.062,.288],[.951,.226],[.958,.013],[1.98,.013],[2.149,.128],
    [2.149,.511],[2.024,.558]],0xa4a293)
  for(const height of [2.532,2.626])
    metal.beam([x-1.42,height,z-.003],[x+.97,height,z-.004],.017,0x844934)
  metal.cable([[x-1.96,2.992,z-.124],[x-1.42,2.76,z-.215],[x-.99,2.714,z-.244],
    [x-.472,2.777,z-.213],[x+.215,2.983,z-.143],[x+.975,2.895,z-.146],[x+1.876,2.98,z-.129]],.016,charcoal)
  for(const u of [-1.367,.184,1.343]) {
    const k=x+u
    metal.box(k,2.725,z-.104,.128,.588,.063,0x684d38)
    metal.box(k,2.441,z-.042,.11,.028,.199,iron)
    for(const y of [2.544,2.894]){
      drum(metal,2,k,y,z-.148,.037,.036,0x53463c,zinc,6)
    }
  }
  for(const [u,h] of [[-1.97,.251],[-1.924,.148],[-1.546,.198],[-.875,.283],[-.832,.139],[.595,.316],[1.477,.123],[1.683,.381]]){
    metal.plate(x+u,2.998,z-.074,.004,0x79563b,[[-.018,0],[.001,-h],[.027,-.049],[.02,0]])
  }
}

export function shell(kit:Assembly) {
  const {stone,metal,photos,posters}=kit
  const {x,z,width,depth,wall,opening} = shed
  const jamb = (width-opening)/2
  const h = ceiling(back)
  const box = metal.box.bind(metal)
  stone.box(x,h/2,back,width,h,wall,0x727769,2)
  stone.box(x,.018,z,width,.032,depth,0x575b50,2)
  for (const s of [-1,1]) {
    const side = x+s*width/2
    const post = x+s*(opening/2+jamb/2)
    // Торцы листов спрятаны внутри угловых стоек, не лежат в плоскости края пола.
    stone.box(side,h/2,z,wall,h,depth-.046,paint,2)
    // Close the wedge between the tops of the side sheets and the sloped roof.
    for (const face of [-1,1]) {
      const px = side+face*(wall/2+.004)
      const a: XYZ = [px,h-.05,front], b: XYZ = [px,h-.05,back]
      const c: XYZ = [px,h,back], d: XYZ = [px,ceiling(front),front]
      if (face<0) metal.quad(a,b,c,d,iron)
      else metal.quad(d,c,b,a,iron)
    }
    for (let i=1;i<20;i++) {
      const pz = front+depth*i/20, height = ceiling(pz)
      box(side+s*wall/2,height/2,pz,.047,height,.043,i===16 ? 0x795b45 : 0x616f62)
    }
    for (const pz of [front,z,back]) {
      const height = ceiling(pz)
      box(side,height/2,pz,wall+.076,height,.14,iron)
    }
    box(side,.14,z,wall+.085,.28,depth-.064,0x475149)
    metal.beam([side,ceiling(front)-.08,front-.32],[side,h-.08,back+.16],.105,iron)
    const brace = side-s*.115
    metal.beam([brace,.27,front+.05],[brace,h-.07,z],.062,0x4c554c)
    metal.beam([brace,h-.07,z],[brace,.27,back-.08],.062,0x4c554c)

    // Просвет задают только стальные стойки. Стена и цоколь заходят в них
    // на разную глубину, иначе все три торца мерцают при проходе через ворота.
    stone.box(post,1.51,front,jamb-.08,3.02,wall,0x849082,1.6)
    box(post,.133,front,jamb-.10,.266,wall+.08,iron)
    const edge = x+s*(opening/2+.065)
    box(edge,1.5,front,.13,3,.272,iron)
    metal.beam([edge,2.38,front+.12],[edge,2.91,front+.73],.067,rust)
  }
  for (const pz of [front+.73,shed.bench[1]]) {
    box(x,ceiling(pz)-.055,pz,width,.12,.099,iron)
  }
  box(x,2.78,front,width,.65,wall+.03,iron)
  lintel(kit)
  box(x,2.96,front-.17,width+.24,.125,.23,0x785943)
  for(const s of [-1,1]){
    const edge=x+s*(opening/2+.065)
    const panel=x+s*(opening/2+.505)
    const base=s>0 ? .813 : 1.139
    const a=front-.138
    stone.plate(panel,0,a,.088,s>0 ? 0x9b947e : 0xb0a590,
      [[-.368,.071],[.363,.071],[.363,base-.25],[.286,base-.232],[.183,base-.059],
        [.086,base-.085],[-.015,base],[-.368,base]])
    if(s>0)photos.patch([panel,1.603,front-.122],[-.706,0,0],[0,1.658,0],regions.tin,0x615c4c)
    else stone.box(panel,1.802,a,.703,1.254,.064,0x888273,1.24)
    box(panel,.119,a-.061,.774,.102,.069,0x504537)
    for(const h of [.31,base-.162]){
      box(panel-.188,h,a-.049,.241,.077,.034,0x654b39)
      drum(metal,2,panel-.23,h,a-.078,.027,.02,iron,zinc,6)
    }
    for(let i=0;i<4;i++)box(panel-.314+.054*i,.282+i*.023,a-.048,.019,.286+i*.051,.015,0x5d5140)
    for(const y of [.5,.78,1.06]){
      metal.solid([edge,y,front-.161],'box(.146,.016,.079) | rot(0,22,0)',0xcba153)
    }
    for(const y of [.206,1.37,2.35]){
      box(edge,y,front-.153,.156,.093,.046,zinc)
      drum(metal,2,edge,y,front-.193,.031,.04,iron,iron,6)
    }
    // Остались площадки под снятой парой прожекторов.
    box(x+s*.812,3.015,front-.298,.187,.055,.166,0x674b38)
    drum(metal,2,x+s*.812,3.013,front-.386,.023,.027,iron,iron,6)
  }
  const number=x-opening/2-.505
  box(number,2.232,front-.197,.57,.084,.257,iron)
  box(number,2.18,front-.256,.382,.046,.138,0xffde9c)
  metal.cast(number,1.882,front-.192,.561,.49,.078,0x542b20,.021)
  posters.patch([number,1.882,front-.235],[-.52,0,0],[0,.453,0],print.number)
  // Narrow blades in the vent opposite the bay number.
  const vent=x+opening/2+.505
  box(vent,1.856,front-.153,.465,.362,.048,charcoal)
  for(let i=0;i<6;i++) metal.solid([vent,1.706+i*.058,front-.19],'box(.434,.071,.02) | rot(-23,0,0)',paint)
  // Putty-coloured panes on the tree side. A rain pipe runs down the rear corner.
  const side = x+width/2
  box(side+.146,1.8,z,.055,.82,2.4,iron)
  for (let i=-1;i<=1;i++) {
    box(side+.178,1.8,z+i*.77,.027,.68,.707,i===-1 ? 0x92ada1 : 0xa2ad9e)
  }
  box(side+.187,1.39,z,.13,.057,2.49,0x6d6451)
  box(side+.19,1.32,back-.32,.11,2.59,.12,0x787964)
  for (const y of [.34,2.17]) box(side+.159,y,back-.32,.207,.061,.16,iron)
  tinRoof(metal)
}


export function doorstep({metal,stone}:Assembly) {
  const {x,opening}=shed
  stone.box(x,.005,front-.77,opening+.13,.014,1.51,0x838579,3.8)
  const lamp=x+opening/2+.24
  metal.cast(lamp,2.14,front-.171,.18,.27,.15,iron,.019)
  metal.cast(lamp,2.135,front-.26,.105,.174,.059,0xffb661,.021)
  metal.box(lamp,2.26,front-.236,.239,.038,.246,zinc)
  // Low socket case. Latches, driver and two sockets on its lid.
  const [u,v,w,d]=toolCase
  metal.cast(u,.237,v,w-.034,.405,d-.028,0xa15138,.036)
  metal.cast(u,.466,v,w,.058,d,iron,.016)
  metal.box(u+.343,.386,v,.04,.127,.148,zinc)
  const driver='revolve([(0,-.19),(.024,-.19),(.033,-.157),(.025,-.07),(.038,-.049),(.036,-.032),(0,-.032)],segs=8)'
  metal.solid([u-.022,.532,v+.094],driver+' | rot(0,90,14)',0xd19a50)
  metal.beam([u-.06,.53,v+.105],[u+.175,.506,v+.045],.011,enamel)
  for(const [dx,dz,r,h] of [[-.18,-.106,.054,.072],[-.048,-.138,.039,.051]]){
    metal.solid([u+dx,.495+h/2,v+dz],'pipe('+[r,r*.61,h]+',segs=6)',zinc)
  }
  metal.box(x,.024,front-.432,1.85,.022,.466,iron)
  for(let i=-9;i<=9;i++)metal.box(x+.094*i,.041,front-.432,.041,.016,.43,0x6a7165)
}
