import type { CabinMesh } from './model.ts'
import type { Batch, XYZ } from '../batch'
import { desk, furniture } from '../home.ts'
import { randomSequence } from '../random.ts'

const copper = 0x994523, trim = 0xe7e1d1, black = 0x18181a, steel = 0x7d807d

function plant(m:CabinMesh,x:number,y:number,z:number,size:number,color:number) {
  const rand = randomSequence(Math.floor(742*size))
  const pot = Math.min(.208,.22*size)
  m.rod([x,y,z],[x,y+pot,z],pot*.55,color,9,pot*.72)
  m.rod([x,y+pot*.92,z],[x,y+pot*1.04,z],pot*.74,color,9)
  m.rod([x,y+pot,z],[x,y+pot*1.05,z],pot*.64,0x362618,9)
  const base:XYZ = [x,y+pot,z]
  const top:XYZ = [x+.04*size,y+.99*size,z]
  m.rod(base,top,.012*size,0x65522a,6,.007*size)
  for(let i=0;i<14;i++){
    const a=rand()*6.28, length=size*(.1+.23*rand())
    const t=.12+rand()*.84
    const u=x+.04*t*size,v=y+pot+t*.75*size
    const end:XYZ=[u+Math.sin(a)*length,v+size*.095,z+Math.cos(a)*length*.75]
    m.rod([u,v,z],end,.004*size,0x42532a,4)
    for(let j=0;j<4;j++){
      const angle=a+j*2
      const dx=Math.cos(angle)*size*.052,dz=Math.sin(angle)*size*.052
      const [px,py,pz]=end
      const tip:XYZ=[px+dz*2.7,py-.055*size,pz-dx*2.7]
      m.face(end,[px+dz+dx*.84,py+.025*size,pz-dx+dz*.84],tip,
        [px+dz-dx*.84,py+.008*size,pz-dx-dz*.84],[0x485e20,0x355623,0x6a8632,0x28471d][i%4])
    }
  }
}

function cot(m:CabinMesh) {
  const b=m.box.bind(m)
  const [x,z,w,d]=furniture.bench
  b(x,.268,z,w,.49,d,'wood')
  b(x,.057,z-d/2,w,.066,.029,0x604027)
  b(x,.542,z,w-.046,.103,d-.02,'cushion',1.33)
  b(x,.986,1.289,w,.24,.086,'leather')
  for(const s of [-1,1]) {
    b(x+s*(w/2-.022),.365,z,.045,.67,d,'wood')
    b(x+s*(w/2-.022),.632,z,.051,.035,d,0x543828)
  }
  for(const u of [-.69,0,.69])m.rod([x+u,.312,.571],[x+u,.312,.557],.046,black,10)
  b(x,1.836,1.299,1.46,1.41,.066,0x503428)
  m.panel(x,1.836,1.261,-1.426,1.379,'plan',.97)
  // Основные переключатели выступают над щитом.
  for(const u of [-.27,.25])b(x+u,2.053,1.255,.039,.049,.018,0x5b2118)
  const [px,pz,pw,pd]=furniture.printer
  b(px,.424,pz,pw,.79,pd,'wood',.84)
  b(px,.765,pz-.26,.77,.13,.115,0x40281d)
  b(px,.746,pz-.278,.57,.047,.093,trim)
  b(px,.857,pz,pw+.04,.047,pd+.04,0xa36538)
  b(px,1.045,pz,.583,.332,.484,0xe5e4d9)
  b(px,1.227,pz,.57,.093,.48,black)
  b(px,1.32,pz+.03,.55,.104,.423,0x272c33)
  b(px+.086,1.389,pz+.02,.32,.034,.32,0x323542)
  b(px,1.235,pz-.247,.49,.032,.111,steel)
  b(px,1.063,pz-.247,.456,.013,.012,steel)
  for(let i=0;i<6;i++)b(px-.16+.035*i,1.255,pz-.275,.018,.012,.02,i===0?0xc55934:black)
}

function work(m:CabinMesh, screen: Batch){
  const b=m.box.bind(m),r=m.rod.bind(m)
  const {x,z,width:w,depth:d}=desk
  b(x,.784,z,w,.056,d,0xaaaeb0)
  for(const s of [-1,1]) b(x+s*(w/2-.089),.387,z,.056,.758,d-.045,'wood')
  b(x,.489,z-.31,w-.17,.362,.043,'wood',.75)
  const [tx,tz,tw,td]=furniture.endTable
  r([tx,.763,tz],[tx,.812,tz],tw*.49,'birch',18)
  b(tx,.392,tz,.146,.731,td*.7,'wood')
  b(-3.234,1.046,-1.827,.252,.464,.432,black)
  for (let i=0;i<4;i++) b(-3.235,1.19-i*.046,-1.608,.178,.017,.007,0x333333)
  b(-3.177,.946,-1.608,.013,.016,.008,0x97ffbd)
  b(-2.688,.832,-1.79,.379,.032,.216,black)
  b(-2.688,.99,-1.8,.084,.307,.055,black)
  b(-2.688,1.28,-1.797,.836,.513,.067,black)
  b(-2.688,1.284,-1.761,.796,.46,.014,0x294459)
  screen.quad([-3.08,1.06,-1.75],[-2.296,1.06,-1.75],
    [-2.296,1.508,-1.75],[-3.08,1.508,-1.75],0xe9e9d8)
  b(-2.373,1.045,-1.758,.021,.006,.003,0x9de289)
  b(-2.677,.828,-1.47,.615,.023,.174,black)
  for(let i=0;i<15;i++)for(let j=0;j<4;j++)
    b(-2.95+.039*i,.845,-1.53+j*.038,.034,.014,.028,0x414048)
  r([-1.834,.812,-1.505],[-1.834,.856,-1.505],.059,0x353434,9,.048)
  // Раскрытый журнал, ручка и папки.
  b(-2.18,.825,-1.478,.349,.026,.29,0x423626)
  for(const s of [-1,1]){
    b(-2.18+s*.086,.844,-1.478,.166,.019,.283,trim)
    for(let i=0;i<8;i++)b(-2.18+s*.086,.855,-1.59+i*.029,.138,.002,.003,steel)
  }
  r([-2.136,.859,-1.397],[-2.054,.859,-1.565],.005,0x284660)
  for(let i=0;i<5;i++){
    b(-1.203,.835+i*.048,-1.552,.345,.033,.27,trim)
    b(-1.213,.856+i*.048,-1.552,.367,.015,.282,i===4?0x955b50:0x495158)
  }
  b(-1.69,.84,-1.831,.32,.044,.2,0x3e2d2b)
  b(-1.69,.872,-1.831,.296,.025,.17,0xe3c4c6)
  // Телефон и домофон у окна.
  b(-2.043,.862,-1.937,.228,.094,.212,0xa19e96)
  b(-2.043,.919,-1.988,.244,.045,.067,steel)
  b(-2.044,1.014,-2.085,.14,.23,.06,trim)
  m.panel(-2.044,1.014,-2.049,.14,.23,'phone')
  b(-2.913,1.687,-2.072,.243,.317,.082,trim)
  m.panel(-2.913,1.687,-2.026,.24,.315,'radio')
  r([-2.974,1.53,-2.04],[-2.963,1.351,-2.03],.007,black)
  r([-2.963,1.351,-2.03],[-2.871,1.54,-2.04],.007,black)
  b(-3.389,1.843,-2.075,.599,.822,.057,0x955d31)
  m.panel(-3.389,1.843,-2.04,.581,.806,'painting',1.37)
  for(const [u,v] of [[-1.42,2.253],[-1.096,1.713],[-3.423,1.212],[-1.794,1.014]]){
    b(u,v,-2.105,.206,.268,.012,trim)
    for(let i=0;i<9;i++)b(u,v+.077-i*.018,-2.096,.163-i%2*.032,.004,.004,0x8e8674)
  }
  plant(m,-1.297,.813,-1.936,1.38,trim)
  plant(m,-1.58,.815,-1.972,.338,copper)
  const [cx,cz]=furniture.chair
  r([cx,.089,cz],[cx,.478,cz],.046,black,8)
  for(const s of [-1,1])for(const t of [-1,1])
    r([cx,.119,cz],[cx+s*.214,.054,cz+t*.19],.021,black)
  b(cx,.523,cz,.519,.102,.492,0x262421)
  b(cx,.844,cz+.219,.519,.624,.086,black)
  b(cx,.854,cz+.263,.46,.525,.024,0x2d2b2b)
}

function lounge(m:CabinMesh) {
  const b=m.box.bind(m)
  const [x,z,w,d]=furniture.sofa
  b(x,.213,z,w,.378,d,'wood',.83)
  // Подвёрнутая передняя кромка сиденья, без изменения габаритов дивана.
  const length=w-.094, edge=z-d/2+.027, back=z+d/2-.075
  const left=x-length/2, right=x+length/2
  b(x,.453,(edge+.065+back)/2,length,.137,back-edge-.065,0x806444)
  m.panel(x,.438,edge,-length,.082,'paisley')
  m.face([right,.479,edge],[left,.479,edge],[left,.51,edge+.018],[right,.51,edge+.018],0x927c5d)
  m.face([right,.51,edge+.018],[left,.51,edge+.018],[left,.525,edge+.065],[right,.525,edge+.065],0xb29b78)
  m.top(x,.525,(edge+.065+back)/2,length,back-edge-.065,'paisley')
  m.face([x+w/2-.044,.511,1.103],[x-w/2+.044,.511,1.103],[x-w/2+.044,1.122,1.224],[x+w/2-.044,1.122,1.224],'roses')
  b(x,1.12,1.261,w-.092,.049,.097,'roses')
  for(const s of [-1,1]){
    b(x+s*(w/2-.023),.375,z,.049,.696,d,'oak',.78)
    b(x+s*(w/2-.023),.729,z,.059,.02,d+.018,0xa76431)
  }
  b(x,1.775,1.318,1.818,1.05,.029,0x765034)
  m.panel(x,1.775,1.297,-1.802,1.035,'world',1.14)
  for(const s of [-1,1])for(const v of [1.279,2.273])b(x+s*.88,v,1.291,.019,.018,.009,steel)
  const [u,v,tw,td]=furniture.tv
  b(u,.747,v,tw,.055,td,'wood')
  for(const s of [-1,1]) b(u+s*.387,.396,v,.045,.698,.59,'wood')
  b(u,.378,v,.77,.038,.576,'wood')
  b(u,.794,v,.392,.035,.23,black)
  b(u,.862,v,.078,.115,.043,black)
  // Телевизор повёрнут от торцевой стены к дивану.
  m.face([u+.296,.867,v-.261],[u-.296,.867,v+.261],
    [u-.296,1.329,v+.261],[u+.296,1.329,v-.261],black)
  m.face([u+.271,.89,v-.254],[u-.284,.89,v+.235],
    [u-.284,1.306,v+.235],[u+.271,1.306,v-.254],0x15191e)
  b(u,1.948,1.111,.779,.043,.436,'oak')
  for(const s of [-1,1]) m.rod([u+s*.284,1.724,1.31],[u+s*.284,1.948,.967],.018,black)
  plant(m,u+.171,1.976,1.157,.457,copper)
  plant(m,u-.117,1.976,1.082,.538,trim)
  b(u-.016,2.031,.941,.205,.117,.052,0xe4ddca)
  b(u-.016,2.031,.912,.182,.095,.017,0x304032)
  m.rod([4.389,1.459,.275],[4.408,.868,.452],.008,black)
  m.rod([4.408,.868,.452],[3.954,.816,.986],.008,black)
}

function dining(m:CabinMesh) {
  const b=m.box.bind(m),r=m.rod.bind(m)
  const [x,z,w,d]=furniture.wardrobe
  b(x,1.162,z,w,2.26,d,'birch')
  b(x,.091,z+d/2,w,.108,.031,0x4f3124)
  for(const s of [-1,1]){
    const cx=x+.21*s
    b(cx,1.194,-1.446,.409,2.146,.133,'oak',.83)
    for (const [y,h] of [[.512,.603],[1.54,1.22]]) {
      b(cx,y,-1.372,.346,h,.026,0x875024)
      b(cx,y,-1.352,.281,h-.066,.028,'oak')
    }
    r([x+s*.051,1.14,-1.374],[x+s*.051,1.14,-1.289],.02,0xc79344,8)
    b(x+s*.633,1.182,-1.486,.408,2.134,.063,'birch')
  }
  b(x,2.309,-1.773,.91,.068,.794,'oak',.8)
  b(x-.64,1.384,-1.441,.278,1.207,.03,0x655b46)
  m.panel(x-.64,1.384,-1.419,.268,1.191,'mirror',.77)
  b(x-.596,2.408,z,.4,.222,.45,0xa49279)
  const [tx,tz,tw]=furniture.dining
  r([tx,.797,tz],[tx,.851,tz],tw*.49,'birch',20)
  b(tx,.416,tz,.192,.795,.252,'wood')
  for(const [u,v] of [furniture.seat,furniture.stool]){
    for (const s of [-1,1]) {
      b(u+.19*s,.516,v+.18,.038,.952,.038,'oak',.73)
      b(u+.19*s,.253,v-.18,.038,.46,.038,'oak',.73)
    }
    b(u,.46,v,.443,.071,.42,'chair')
    m.top(u,.499,v,.407,.407,'linen')
    for (const y of [.773,.933])b(u,y,v+.18,.381,.081,.037,'oak',.86)
  }
}

export function quarters(m:CabinMesh, screen:Batch){
  cot(m)
  work(m,screen)
  lounge(m)
  dining(m)
  for(const s of [-1,1]){
    m.box(s*4.357,.543,-.39,.145,.466,1.38,trim)
    m.end(s*4.279,.543,-.39,-s*1.364,.44,'heater')
    m.box(s*4.422,1.008,-.39,.021,.027,3.44,trim)
    m.box(s*4.39,1.012,.29,.08,.096,.105,trim)
  }
  m.box(-4.307,2.306,-.39,.254,.317,1.24,trim)
  m.box(-4.166,2.191,-.39,.047,.046,1.127,0x6f726e)
  m.box(-4.148,2.179,-.39,.045,.017,1.126,trim)
  m.end(-4.422,1.751,-1.571,.826,.687,'calendar',1.2)
  m.rod([-4.394,2.193,-1.038],[-4.395,1.04,-1.09],.011,trim)
}
