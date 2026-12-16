import type { Assembly, XYZ } from './parts.ts'
import { workbench, inductionMotor } from './bench.ts'
import { shell, doorstep } from './shell.ts'
import { regions } from '../../src/shaft/cabin/regions.ts'
import { repairShedSite as shed, shedFront, sideBenches, receiver } from '../../src/shaft/repairYard.ts'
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
  for(let i=0;i<4;i++){
    const u=x+.46-i*.109
    b(u,1.985,wall-.11,.048,.207,.061,i%2 ? yellow : red)
    b(u,1.764,wall-.11,.022,.261,.023,steel)
    b(u,1.632,wall-.11,.047,.045,.02,steel)
  }
  for(const s of [-1,1]){
    const v=wall-.097
    wire(m,[[x-.098+s*.045,2.02,v],[x-.098,1.913,v],[x-.098+s*.065,1.703,v]],.023,steel)
    m.beam([x-.098+s*.02,1.847,v],[x-.098+s*.065,1.703,v],.035,red)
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
  drum(m,1,u,.415,v,.109,.346,iron)
  for(const y of [.26,.57])drum(m,1,u,y,v,.226,.036,0x86724e,0xb09365)
  for(let i=0;i<12;i++){
    const r=.172-.008*Math.sin(i*1.35)
    drum(m,1,u,.289+i*.022,v,r,.022,i%3 ? 0xb65a30 : 0x93492b)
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

function coffeeSide({metal:m,photos,posters}:Assembly) {
  const [u,v,w,d]=sideBenches.tea
  const b=m.box.bind(m)
  b(u,.815,v,w,.093,d,wood)
  photos.patch([u,.864,v],[0,0,d],[w,0,0],regions.oak)
  for(const s of [-1,1]) for(const q of [-1,1])b(u+s*.228,.405,v+q*.999,.064,.78,.073,iron)
  b(u,.227,v+.374,.499,.366,1.006,0xa37e50)
  posters.patch([u-.252,.231,v+.374],[0,0,.668],[0,.331,0],print.carton)
  const [sx,sz]=sideBenches.stool
  for (const a of [-1,1]) for(const t of [-1,1]){
    m.beam([sx+a*.14,.041,sz+t*.14],[sx+a*.113,.452,sz+t*.113],.035,wood)
  }
  drum(m,1,sx,.48,sz,.189,.085,0x80412f)
  // Транзисторный приёмник, открытая тетрадь, термос и кружка.
  const {x:rx,z:rz}=receiver
  m.cast(rx,1.026,rz,.21,.326,.602,0x80563c,.019)
  wire(m,[[rx,1.174,rz-.185],[rx,1.274,rz-.173],[rx,1.274,rz+.173],[rx,1.174,rz+.185]],.015,iron)
  b(rx,1.273,rz,.044,.032,.205,0x613720)
  photos.patch([rx-.108,1.026,rz],[0,0,.59],[0,.314,0],regions.radio,0x937557)
  wire(m,[[rx,1.193,rz+.242],[rx+.062,1.558,rz+.061]],.009,steel)
  m.cast(rx-.117,1.122,rz,.022,.103,.524,0x927549,.005)
  b(rx-.13,1.122,rz-.035,.008,.078,.427,0x23312b)
  for(let i=0;i<21;i++)b(rx-.136,1.144,rz-.223+i*.019,.004,i%4 ? .012 : .026,.003,cream)
  b(rx-.137,1.105,rz-.035,.004,.004,.396,0xb6a774)
  b(rx-.142,1.121,rz-.062,.006,.062,.009,0xe3724b)
  drum(m,0,rx-.13,1.121,rz+.214,.027,.014,steel,dark)
  for(let i=0;i<9;i++)b(rx-.12,.912+i*.016,rz-.067,.019,.008,.326,iron)
  for(const z of [rz+.148,rz+.239]){
    drum(m,0,rx-.133,.986,z,.042,.038,iron,dark)
    drum(m,0,rx-.159,.986,z,.033,.02,steel,cream)
    b(rx-.171,1.004,z,.006,.02,.005,iron)
  }
  // Черновики выглядывают из-под тетради. Карандаш оставлен на полях.
  photos.patch([u-.083,.867,v+.286],[.266,0,.063],[.04,0,-.169],regions.plan,0xb6ac8a)
  posters.patch([u-.138,.871,v+.306],[.24,0,-.052],[-.033,0,-.154],print.motor,0xcbb593)
  for(const s of [-1,1]) {
    b(u,.876,v+s*.115,.318,.023,.228,cream)
    for(let i=0;i<7;i++) b(u+.119-i*.038,.889,v+s*.115,.006,.003,.149,0xb6a882)
  }
  m.beam([u-.105,.901,v+.053],[u+.077,.901,v+.14],.009,0xc86a2a)
  m.beam([u+.077,.901,v+.14],[u+.098,.901,v+.15],.006,iron)
  m.lathe([u+.108,.864,v-.816],[[0,0],[.083,0],[.089,.018],[.089,.376],[.078,.414],[.063,.44],[0,.44]],red,12,'0,0,0')
  for(const y of [.89,1.237])drum(m,1,u+.108,y,v-.816,.091,.022,iron)
  drum(m,1,u+.108,1.326,v-.816,.073,.086,steel)
  m.solid([u-.08,.944,v-.535],'pipe(.083,.074,.16,segs=12)',cream)
  drum(m,1,u-.08,1.004,v-.535,.074,.01,0x352215)
  m.solid([u-.08,.945,v-.446],'pipe(.05,.037,.024,segs=10) | rot(0,90,0)',cream)
  const wall=shed.x+1.933
  // Настенные часы у табурета.
  const clockZ=shed.z-1.742
  drum(m,0,wall+.055,1.998,clockZ,.218,.088,0x793d2b,cream)
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    b(wall+.006,1.998+.179*Math.cos(a),clockZ+.179*Math.sin(a),.014,.019,.019,iron)
  }
  wire(m,[[wall,2.103,clockZ-.061],[wall,1.998,clockZ],[wall,1.932,clockZ+.132]],.012)
  b(wall+.032,1.734,v,.054,1.268,2.835,0x604733)
  for(let i=-2;i<=2;i++) photos.patch([wall,1.734,v+i*.553],[0,0,.55],[0,1.241,0],regions.birch,0xc3a77f)
  posters.patch([wall-.01,1.73,v-.741],[0,0,.701],[0,1.045,0],print.rally)
  photos.patch([wall-.012,1.87,v+.18],[0,0,.886],[0,.582,0],regions.calendar)
  photos.patch([wall-.01,1.893,v+.99],[0,0,.621],[0,.665,0],regions.plan)
  for(let i=0;i<3;i++){
    b(wall-.028,1.379,v+.07+i*.167,.028,.287,.15,i===1 ? cream : 0xd5cfb2)
    b(wall-.055,1.49,v+.07+i*.167,.027,.035,.04,red)
  }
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
    const offset=i===3 ? .144 : 0
    const front=u+.296+offset
    if(offset){
      b(front-.013,y,v,.024,.126,d-.15,dark)
      b(front-.081,y-.054,v,.152,.018,d-.15,iron)
      for(const s of [-1,1])b(front-.085,y,v+s*(d-.18)/2,.162,.116,.024,red)
      for(let j=0;j<12;j++)b(front-.081,y+.006,v-.624+.113*j,.071,.099,.063,j%3?steel:yellow)
    }
    posters.patch([front,y,v],[0,0,-d+.149],[0,.124,0],print.enamel)
    b(front+.016,y+.034,v,.036,.03,.384,steel)
    b(front+.014,y+.011,v+.565,.021,.061,.137,cream)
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
  drum(m,1,u+.156,1.314,cz,.009,.15,steel)
  for(let i=0;i<5;i++)b(u+.211,1.615+i*.022,cz+.138,.06,.008,.008,dark)
  for(const s of [-1,1])b(u+.093,1.177,cz+s*.066,.211,.003,.018,iron)
  drum(m,2,u+.045,1.625,cz+.139,.058,.041,steel,iron)
  b(u+.246,1.649,cz,.083,.061,.107,red)
  for(let i=0;i<3;i++){
    const x=u+.045+.168*Math.sin(i*2.094), y=1.625+.168*Math.cos(i*2.094)
    m.beam([u+.045,1.625,cz+.157],[x,y,cz+.171],.013,steel)
    m.solid([x,y,cz+.171],'icosphere(.032,subdiv=1)',dark)
  }
  for(let i=0;i<4;i++)paintTin(m,u-.131,.93,v+.067+i*.164,[red,yellow,green,iron][i],.075)
  const wall=shed.x-1.924
  b(wall-.04,1.581,shed.z,.074,1.522,3.54,wood)
  posters.patch([wall,1.58,shed.z],[0,0,-3.479],[0,1.494,0],print.peg)
  posters.patch([wall+.01,1.838,v-.394],[0,0,-.653],[0,.915,0],print.safety)
  posters.patch([wall+.01,1.865,v+.471],[0,0,-.947],[0,.852,0],print.motor)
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

// Рабочая куртка на крючке у ворот.
function coat({metal:m,photos}:Assembly) {
  const x=shed.x+1.691,z=shedFront-.24
  const b=m.box.bind(m)
  b(x,1.871,z+.037,.047,.118,.217,iron)
  wire(m,[[x-.198,1.709,z],[x,1.836,z],[x+.198,1.709,z]],.022,wood)
  const blue=0x456771
  b(x,1.312,z,.419,.826,.138,blue)
  b(x,1.707,z,.256,.127,.148,0x354f60)
  for(const s of [-1,1]) {
    const u=x+s*.112
    photos.patch([u,1.307,z-.073],[-.194,0,0],[0,.805,0],regions.linen,0x6a99b1)
    b(x+s*.237,1.591,z,.124,.222,.144,blue)
    m.beam([x+s*.239,1.62,z],[x+s*.257,.994,z-.085],.099,blue)
    b(x+s*.254,1.022,z-.082,.121,.083,.125,0x2a424c)
    b(x+s*.238,1.487,z-.026,.145,.067,.151,0xc0ad67)
    b(u,1.127,z-.089,.128,.139,.028,0x385361)
    m.beam([x+s*.126,1.728,z-.086],[x,1.57,z-.086],.037,dark)
  }
  b(x,1.486,z-.092,.421,.069,.023,0xd4c380)
  b(x,1.247,z-.101,.021,.703,.023,iron)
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
  kit.station='radio'
  coffeeSide(kit)
  kit.station='drill'
  drillSide(kit)
  kit.station='back'
  rearWall(kit)
  kit.station='entry'
  coat(kit)
  // Потёртая дорожка и обрезки изоляции под верстаком.
  const {x,z}=shed
  kit.metal.box(x,.042,z+.541,1.86,.015,1.024,dark)
  for(let i=-16;i<=16;i++)kit.metal.box(x+i*.054,.051,z+.541,.023,.005,.976,iron)
  for(let i=0;i<17;i++){
    const u=x-.961-Math.sin(i*7.31)*.17,v=z+.067+.058*i
    kit.metal.beam([u,.051,v],[u+.058*Math.cos(i),.053,v+.043],.009,i%3 ? wood : steel)
  }
}
