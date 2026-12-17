import type { Assembly, XYZ } from './parts.ts'
import { workbench, inductionMotor } from './bench.ts'
import { fasteners, pliers } from './handTools.ts'
import { detroit } from './detroit.ts'
import { turntable } from './turntable.ts'
import { stationery } from './stationery.ts'
import { shell, doorstep } from './shell.ts'
import { regions } from '../../src/shaft/cabin/regions.ts'
import { repairShedSite as shed, shedFront, sideBenches } from '../../src/shaft/repairYard.ts'
import { print } from '../../src/shaft/layers/garagePrints.ts'
import { steel, iron, dark, wood, red, yellow, green, cream, wire, drum, paintTin } from './parts.ts'

function roof({metal:m,photos}:Assembly, lights:XYZ[]) {
  const {x,z}=shed
  const y=(s:number)=>3.08-.11*(s-shedFront)
  for(let i=0;i<6;i++) {
    const v=shedFront+.38+i*.707
    photos.patch([x,y(v)-.067,v],[4.13,0,0],[0,-.077,.701],regions.ceiling,0x948b76)
    const b=v-.35
    m.box(x,y(b)-.143,b,4.16,.155,.091,i%2 ? 0x564f3d : iron)
  }
  for(const s of [-1,1]){
    const u=x+s*1.67
    m.beam([u,y(shedFront)-.187,shedFront],[u,y(z+2)-.187,z+2],.03,steel)
    m.box(x+s*1.985,2.31,z,.092,.14,4.1,wood)
  }
  const lamp=(u:number,h:number,v:number,i:number)=>{
    m.box(u,h-.037,v,.054,.084,.054,dark)
    drum(m,1,u,h-.112,v,.044,.078,i%6===1 ? 0x554f41 : 0xe7ba76,i%6===1 ? 0x625e4f : 0xf6d796,6)
    lights.push([u,h-.115,v])
  }
  // Две провисающие нитки под крышей, закреплены на балках.
  for(const at of [shedFront+.38,z+.7]){
    const cable:XYZ[]=[]
    for(let i=0;i<=24;i++){
      const t=i/24
      const p:XYZ=[x-2+4*t,y(at)-.116-.211*Math.sin(t*Math.PI),at+.087*Math.sin(6.28*t)]
      cable.push(p)
      if(i%2)lamp(...p,i)
    }
    m.cable(cable,.014,dark)
  }
  for(const dx of [-.54,0,.54])lights.push([x+dx,2.343,z+1.39])
}

function toolWall({metal:m,photos,posters}:Assembly) {
  const [x,z,w,d]=shed.bench
  const b=m.box.bind(m)
  photos.patch([x,.952,z],[-w,0,0],[0,0,d],regions.wood,0xb7946c)
  const wall=shed.z+1.936
  posters.patch([x,1.56,wall],[-3.29,0,0],[0,1.24,0],print.peg)
  // Точёный вал, старый подшипник и снятая крышка на резиновом коврике.
  b(x,.96,z,1.59,.015,.626,0x35463d)
  paintTin(m,x+.588,.968,z+.108,red,.072)
  // Крепёж снятой крышки на коврике.
  for(const [dx,dz,angle] of [[-.36,-.24,-.47],[-.273,-.224,-.84],[-.2,-.28,.25],[-.042,-.251,2.52],[.219,-.29,.73]]){
    const u=x+dx,v=z+dz
    m.beam([u,.981,v],[u+.073*Math.cos(angle),.981,v+.073*Math.sin(angle)],.009,steel)
    b(u,.981,v,.024,.026,.027,0x899387)
  }
  for(const dx of [-.112,.134]){
    drum(m,1,x+dx,.971,z-.264,.023,.006,steel)
    drum(m,1,x+dx,.975,z-.264,.011,.003,iron)
  }
  // Центральная рейка: отвёртки, съёмник и пассатижи.
  b(x,1.993,wall-.056,1.08,.052,.098,iron)
  pliers(m,x-.098,wall-.104)
  for(let i=0;i<4;i++){
    const u=x+.46-i*.109
    const v=wall-.111
    m.lathe([u,1.98,v],[[0,-.099],[.034,-.099],[.032,-.084],[.023,-.067],
      [.03,.052],[.023,.085],[.017,.09],[0,.09]],i%2 ? yellow : red,8,'0,0,0')
    drum(m,1,u,1.892,v,.034,.014,dark)
    drum(m,1,u,1.765,v,.009,.245,steel)
    b(u,1.632,v,i%2 ? .027 : .013,.04,.008,0xb7bdaf)
    b(u,1.984,v-.027,.011,.118,.005,i%2 ? wood : 0x7d3527)
  }
  for(const s of [-1,1]){
    const v=wall-.097
    drum(m,2,x-.098+s*.039,1.954,wall-.069,.009,.125,iron,steel)
    wire(m,[[x-.352+s*.113,1.933,v],[x-.352+s*.113,1.69,v],[x-.352+s*.073,1.69,v]],.021,steel)
  }
  b(x-.352,1.935,wall-.09,.272,.048,.051,iron)
  b(x-.352,1.872,wall-.09,.029,.383,.026,steel)
  b(x-.352,2.043,wall-.09,.137,.025,.027,steel)
  for(let i=0;i<3;i++)paintTin(m,x-1.42+i*.18,.95,z+.216,i%2?green:yellow,.063)
}

function benchSupplies({metal:m,photos}:Assembly) {
  const [x,z,,depth]=shed.bench
  // Початая катушка медного провода на нижней полке.
  const u=x-.21,v=z-.027
  // Втулка утоплена в обе щёки на 9 мм. Через отверстие под ось видна полка.
  m.solid([u,.415,v],'pipe(.109,.034,.328,segs=12)',iron)
  for(const y of [.26,.57])m.solid([u,y,v],'pipe(.226,.109,.036,segs=12)',0xb09365)
  for(let i=0;i<12;i++){
    const r=.172-.008*Math.sin(i*1.35)
    m.solid([u,.289+i*.022,v],'pipe('+r.toFixed(5)+',.109,.022,segs=12)',i%3 ? 0xb65a30 : 0x93492b)
  }
  wire(m,[[u,.382,v-.17],[u+.138,.35,v-.197],[u+.31,.255,v-.174],
    [u+.431,.25,v-.093],[u+.563,.25,v-.146]],.009,0xc67344)

  const edge=z-depth/2
  // Складки переходят через край. Полотно раскроено из одного участка атласа.
  const [l,t,r,b]=regions.linen
  const folds=[.006,.022,.006,.034,.013,.027,.006]
  const drop=[.16,.172,.143,.193,.233,.251,.277]
  const section=(i:number):[XYZ,XYZ,XYZ]=>{
    const u=x-1.024+i*.052,h=folds[i]
    return [
      [u+.027,.972+h*.48,edge+.106+i*.011],
      [u,.968+h,edge-h],
      [u-.019,.968-drop[i]+h,edge-h*1.35],
    ]
  }
  for(let i=0;i<folds.length-1;i++){
    const [a,c,e]=section(i),[d,f,g]=section(i+1)
    const left=l+(r-l)*i/(folds.length-1),right=l+(r-l)*(i+1)/(folds.length-1)
    const split=t+(b-t)*.4
    photos.patchCorners(a,d,f,c,[left,split,right,b],0xffb693)
    photos.patchCorners(c,f,g,e,[left,t,right,split],i%2 ? 0xffb696 : 0xd38167)
    const hem=(p:XYZ,dy:number):XYZ=>[p[0],p[1]+dy,p[2]-.003]
    m.quad(hem(e,.032),hem(g,.032),hem(g,.019),hem(e,.019),i%2 ? 0xb09e7c : 0x866952)
  }
}

function writingDesk(kit:Assembly) {
  const {metal:m,photos,posters}=kit
  const [u,v,w,d]=sideBenches.tea
  const b=m.box.bind(m)
  b(u,.815,v,w,.093,d,wood)
  photos.patch([u,.864,v],[0,0,d],[w,0,0],regions.oak)
  for(const s of [-1,1]) for(const q of [-1,1])b(u+s*.228,.405,v+q*.999,.064,.78,.073,iron)
  // Под столом: заклеенные клапаны гофрокартона, две стяжки и маркировка.
  const boxZ=v+.374
  m.cast(u,.219,boxZ,.477,.364,.756,0xa77b4f,.008)
  for(const s of [-1,1]){
    b(u+s*.119,.404,boxZ,.236,.009,.751,0xb8905f)
    b(u,.22,boxZ+s*.284,.486,.375,.022,0x4c5c58)
    b(u-.245,.303,boxZ+s*.284,.006,.035,.027,steel)
    b(u-.239,.357,boxZ+s*.274,.006,.045,.086,0xb08a5b)
  }
  b(u,.41,boxZ,.057,.003,.757,0xbd9867)
  posters.patch([u-.241,.229,boxZ-.083],[0,0,.329],[0,.182,0],print.carton)
  posters.patch([u-.241,.151,boxZ+.177],[0,0,.163],[0,.065,0],print.handling)
  const [sx,sz]=sideBenches.stool
  for (const a of [-1,1]) for(const t of [-1,1]){
    m.beam([sx+a*.14,.041,sz+t*.14],[sx+a*.113,.452,sz+t*.113],.035,wood)
  }
  drum(m,1,sx,.48,sz,.189,.085,0x80412f)
  const notes=v-.169
  // Черновики выглядывают из-под тетради. Карандаш оставлен на полях.
  b(u-.083,.867,notes+.286,.281,.003,.17,0xb6ac8a)
  posters.patch([u-.138,.871,notes+.306],[.24,0,-.052],[-.033,0,-.154],print.order,0xcbb593)
  for(const s of [-1,1]) {
    b(u,.876,notes+s*.115,.318,.023,.228,cream)
    for(let i=0;i<7;i++) b(u+.119-i*.038,.889,notes+s*.115,.006,.003,.149,0xb6a882)
  }
  m.beam([u-.105,.901,notes+.053],[u+.077,.901,notes+.14],.009,0xc86a2a)
  m.beam([u+.077,.901,notes+.14],[u+.098,.901,notes+.15],.006,iron)
  stationery(kit,u,v)
  const wall=shed.x+1.933
  // Стрелки поверх фотопечати отрисовывает атлас; ось осталась объёмной.
  const cz=v+.925, cy=1.919
  drum(m,0,wall-.042,cy,cz,.232,.082,0x713b29,0x5c3025,32)
  drum(m,0,wall-.086,cy,cz,.217,.012,0xaf8143,cream,32)
  posters.disc([wall-.095,cy,cz],.21,print.clock,'-x')
  drum(m,0,wall-.11,cy,cz,.015,.013,iron,0xd8b862)
  b(wall+.032,1.734,v,.054,1.268,2.835,0x604733)
  for(let i=-2;i<=2;i++) photos.patch([wall,1.734,v+i*.553],[0,0,.55],[0,1.241,0],regions.birch,0xc3a77f)
}

function drillSide({metal:m,photos,posters}:Assembly) {
  const [u,v,w,d]=sideBenches.press
  const b=m.box.bind(m)
  b(u,.466,v,w-.07,.77,d-.042,red)
  b(u,.879,v,w,.093,d,iron)
  photos.patch([u,.928,v],[0,0,-d],[-w,0,0],regions.wood,0xb38b6c)
  for(let i=0;i<5;i++){
    const y=.171+i*.142
    b(u+.281,y,v,.027,.136,d-.09,dark)
    const offset=i===3 ? .209 : 0
    const front=u+.296+offset
    if(offset)fasteners(m,front,y,v,d)
    posters.patch([front,y,v],[0,0,-d+.149],[0,.124,0],print.enamel)
    b(front+.016,y+.034,v,.036,.03,.384,steel)
    b(front+.014,y+.011,v+.565,.021,.061,.137,cream)
    if(offset)posters.patch([front+.027,y+.011,v+.565],[0,0,-.106],[0,.054,0],print.order)
  }
  // Небольшой настольный сверлильный станок с трёхлучевой рукоятью.
  const cz=v-.377
  m.cast(u,.964,cz,.459,.07,.317,green,.02)
  drum(m,1,u-.145,1.327,cz,.044,.723,steel)
  m.solid([u+.037,1.156,cz],
    'box(.335,.277,.04) | bevel(vertical,.028) | cut(cyl(.021,.08,segs=10),at=(.119,0,0))',steel)
  m.cast(u-.006,1.658,cz,.541,.205,.271,green,.033)
  m.solid([u-.019,1.789,cz],'box(.606,.307,.084) | bevel(vertical,.079,segs=3)',0x829887)
  m.solid([u-.019,1.75,cz],'box(.61,.312,.014) | bevel(vertical,.079,segs=3)',dark)
  m.lathe([u+.156,1.497,cz],[[0,-.116],[.025,-.116],[.05,-.067],[.05,-.037],[.035,-.028],[.035,.056],[.059,.063],[0,.063]],steel,10,'0,0,0')
  drum(m,1,u+.156,1.455,cz,.051,.035,iron)
  // Патрон с накаткой и гнёздами под ключ. Две винтовые канавки сходятся к острию.
  const spindle=u+.156
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8
    b(spindle+.051*Math.cos(a),1.455,cz+.051*Math.sin(a),.004,.027,.004,0x777d74)
  }
  for(const y of [1.435,1.476])drum(m,1,spindle,y,cz,.051,.005,0xb4b39b,steel,16)
  drum(m,0,spindle+.043,1.418,cz,.009,.01,iron,dark,10)
  drum(m,1,spindle,1.372,cz,.021,.022,iron,steel,12)
  drum(m,1,spindle,1.302,cz,.009,.122,0xafaf9d)
  m.lathe([spindle,1.241,cz],[[0,-.011],[.009,0],[.009,.003],[0,.003]],steel,10,'0,0,0')
  for(const s of [-1,1]){
    const flute:XYZ[]=[]
    for(let i=0;i<=24;i++){
      const a=i*Math.PI/6
      flute.push([spindle+s*.008*Math.cos(a),1.345-.00425*i,cz+s*.008*Math.sin(a)])
    }
    m.cable(flute,.0035,dark)
    drum(m,1,u+.18,1.003,cz+s*.117,.016,.009,steel,iron,6)
  }
  drum(m,1,u-.145,1.144,cz,.063,.078,green,iron,12)
  b(u-.081,1.111,cz,.156,.051,.079,green)
  for(let i=0;i<5;i++)b(u+.211,1.615+i*.022,cz+.138,.06,.008,.008,dark)
  for(const s of [-1,1])b(u+.093,1.177,cz+s*.066,.211,.003,.018,iron)
  drum(m,2,u+.045,1.625,cz+.139,.058,.041,steel,iron)
  b(u+.266,1.649,cz,.02,.071,.11,dark)
  b(u+.281,1.649,cz-.024,.014,.047,.034,0x47774d)
  drum(m,0,u+.289,1.649,cz+.022,.022,.028,0x8c3324,red,12)
  for(let i=0;i<3;i++){
    const x=u+.045+.168*Math.sin(i*2.094), y=1.625+.168*Math.cos(i*2.094)
    m.beam([u+.045,1.625,cz+.157],[x,y,cz+.171],.013,steel)
    m.solid([x,y,cz+.171],'icosphere(.032,subdiv=1)',dark)
  }
  for(let i=0;i<4;i++)paintTin(m,u-.131,.93,v+.067+i*.164,[red,yellow,green,iron][i],.075)
  const wall=shed.x-1.924
  b(wall-.04,1.581,shed.z,.074,1.522,3.54,wood)
  posters.patch([wall,1.58,shed.z],[0,0,-3.479],[0,1.494,0],print.peg)
  posters.patch([wall+.01,1.812,v+.471],[0,0,-.695],[0,.772,0],print.dawn)
  b(wall+.061,2.104,v+1.49,.065,.069,.986,iron)
  for(let i=0;i<3;i++) {
    const z=v+1.077+i*.161, length=.591-i*.078
    b(wall+.125,2.08-length/2,z,.046,length,.048,i%2 ? wood : red)
    b(wall+.125,2.064,z,.104,.12-i*.023,.138,steel)
    b(wall+.125,2.13-length,z,.064,.152,.07,dark)
    b(wall+.108,2.012,z-.044,.191,.021,.022,dark)
  }
  // Ножовка подвешена за раму рядом с молотками.
  const h=wall+.102,q=v+1.68
  wire(m,[[h,1.58,q-.134],[h,2.081,q-.134],[h,2.128,q+.067],[h,2.061,q+.134],[h,1.575,q+.134]],.032,yellow)
  b(h,1.58,q,.03,.05,.303,steel)
  b(h,1.726,q+.135,.074,.248,.082,dark)
  for(let j=0;j<3;j++){
    const points:XYZ[]=[]
    for(let i=0;i<=16;i++){
      const a=i*Math.PI/8
      points.push([wall+.11+(j+i/16)*.064,1.175+(.324-j*.026)*Math.cos(a),v+1.516+.224*Math.sin(a)])
    }
    m.cable(points,.028,j===1 ? red : dark)
  }
  b(wall+.117,1.45,v+1.516,.262,.064,.069,iron)
  b(wall+.089,1.346,v+.438,.128,.116,.378,cream)
  for(let i=0;i<3;i++)drum(m,0,wall+.159,1.345,v+.318+i*.119,.042,.025,dark)
  m.cable([[wall+.165,1.344,v+.32],[wall+.21,1.256,v+.324],[wall+.24,1.079,v+.245],
    [wall+.262,.986,v+.147],[wall+.271,.961,v+.013],[wall+.25,.985,v-.073],
    [wall+.215,1.053,v-.125],[wall+.18,1.265,v-.189],[u-.217,1.61,cz]],.013,dark)
}

function rearWall(kit:Assembly) {
  const {metal:m,photos}=kit
  const {x,z,depth,wall}=shed
  const v=z+(depth+wall)/2
  const b=m.box.bind(m)
  for(let i=0;i<5;i++){
    const u=x+(i-2)*.796
    if(i===0 || i===3){
      for(const h of [.647,1.88])kit.stone.box(u,h,v+.014,.786,1.21,.069,i===0 ? 0x9e967c : 0x827965,1.41)
    }else photos.patch([u,1.312,v+.006],[.788,0,0],[0,2.526,0],regions.tin,i===4 ? 0x846650 : 0x697565)
    b(u-.396,1.307,v+.037,.038,2.55,.059,green)
  }
  b(x,2.395,v+.076,4.271,.105,.116,iron)
  for(const side of [-1,1]){
    const u=x+side*1.287
    b(u,.319,v+.059,1.503,.418,.061,0x615647)
    for(const s of [-1,1])drum(m,2,u+s*.631,.345,v+.093,.045,.036,iron,steel,6)
  }
  m.beam([x-1.992,.438,v+.119],[x-.801,1.966,v+.118],.054,0x734937)
  m.cable([[x-1.9,2.45,v+.19],[x-1.29,2.234,v+.209],[x-.778,2.166,v+.204],[x+.093,2.346,v+.186]],.016,dark)
  // На жести остался светлый след от перенесённого щитка.
  photos.patch([x-.572,1.602,v+.019],[.793,0,0],[0,1.176,0],regions.tin,0x899083)
  for(const s of [-1,1]) for(const t of [-1,1])
    b(x-.572+s*.32,1.602+t*.492,v+.031,.041,.039,.037,0x815338)
  b(x+.897,1.962,v+.087,1.536,.113,.168,iron)
  for(let i=0;i<2;i++){
    const u=x+.533+i*.726
    b(u,1.973,v+.241,.056,.087,.286,steel)
    for(let j=0;j<4;j++){
      const line:XYZ[]=[]
      for(let k=0;k<=14;k++){
        const a=k*Math.PI/7
        line.push([u+(.283+j*.011)*Math.sin(a),1.612+.417*Math.cos(a),v+.166+(j+k/14)*.067])
      }
      m.cable(line,.031,i===1 ? 0xb9703b : dark)
    }
  }
  b(x+.095,2.342,v+.159,.703,.109,.347,dark)
  b(x+.095,2.286,v+.227,.548,.055,.148,0xffdb94)
}

export function workshop(kit:Assembly) {
  shell(kit)
  kit.station='entry'
  doorstep(kit)
  kit.station='rafters'
  roof(kit,kit.lights)
  kit.station='bench'
  workbench(kit)
  toolWall(kit)
  kit.station='motor'
  inductionMotor(kit)
  kit.station='supplies'
  benchSupplies(kit)
  kit.station='tea'
  writingDesk(kit)
  kit.station='turntable'
  turntable(kit)
  kit.station='drill'
  drillSide(kit)
  kit.station='back'
  rearWall(kit)
  kit.station='entry'
  detroit(kit)
  // Потёртая дорожка и обрезки изоляции под верстаком.
  const {x,z}=shed
  kit.metal.box(x,.042,z+.541,1.86,.015,1.024,dark)
  for(let i=-16;i<=16;i++)kit.metal.box(x+i*.054,.051,z+.541,.023,.005,.976,iron)
  for(let i=0;i<17;i++){
    const u=x-.961-Math.sin(i*7.31)*.17,v=z+.067+.058*i
    kit.metal.beam([u,.051,v],[u+.058*Math.cos(i),.053,v+.043],.009,i%3 ? wood : steel)
  }
}
