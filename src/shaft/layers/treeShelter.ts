import { Group, type Material } from 'three'
import { Batch, type XYZ } from '../batch.ts'
import { yardTree } from '../repairYard.ts'
import { drum, wire } from './machinery.ts'
import { reelAxle, treeInlet } from './treeLead.ts'
import { frameHeight } from './treeWheels.ts'

const {x,z}=yardTree
const rust=0x8e5032, iron=0x363f3b, grey=0x777869, rope=0xab9067
const left=x-1.305, right=x+reelAxle[0], rear=z+reelAxle[2], front=z+.669
const backHeight=3.264

// Обрезки рабицы. Уцелевшие края привязаны к раме, у разрыва проволока отогнута.
function fence(m:Batch,ax:number,az:number,bx:number,bz:number,height:number){
  const length=Math.hypot(bx-ax,bz-az), dx=(bx-ax)/length,dz=(bz-az)/length
  const p=(u:number,h:number,bend=0):XYZ=>{
    const sag=Math.sin(Math.PI*u/length)
    const bow=.034*sag*Math.sin(u*3.2+h)+bend
    return [ax+dx*u-dz*bow,h-.043*sag*h,az+dz*u+dx*bow]
  }
  for(const h of [.134,height]){
    for(let i=0;i<6;i++)m.beam(p(length*i/6,h),p(length*(i+1)/6,h),.025,i===1 ? rust : iron)
  }
  const n=Math.round(length/.089),rows=9
  for(let i=0;i<n;i++)for(let j=0;j<rows;j++){
    const up=(i+j)%2
    const a=length*i/n,b=length*(i+1)/n
    const v=(height-.134)/rows
    const torn=i===4 && j>=6
    if(torn && j===7)continue
    m.beam(p(a,.134+v*(j+up)),p(b,.134+v*(j+1-up),torn ? .065 : 0),.006,
      Math.sin(i*.68+j*.52)+Math.cos(i*.32-j*.9)>j*.17-.23
        ? (up ? 0x995632 : 0x703f2b) : (i*7+j)%11<3 ? 0x9a9987 : up ? grey : 0x535852)
  }
  for(const u of [0,length]){
    for(const h of [.19,height-.08])m.box(...p(u,h),.093,.025,.089,rust)
  }
}

export function treeShelter(m:Batch,cloth=m){
  const b=m.box.bind(m)
  // Одна сторона держится на сварной стойке, другая на обрезке составной трубы.
  for(const [u,v,h] of [[left,rear,backHeight],[right,rear,backHeight-.097],[left,front,1.02]]){
    b(u,.042,v,.196,.084,.168,iron)
    b(u,.164,v,.126,.217,.117,0x62584a)
    for(const s of [-1,1]) b(u+s*.077,.101,v,.029,.035,.063,grey)
    if(u===right){
      drum(m,1,u,h*.5,v,.057,h,0x656d66)
      for(const y of [.35,1.73,1.846,h-.189]) drum(m,1,u,y,v,.078,.057,y>1.8 ? iron : rust)
      b(u,1.787,v+.059,.071,.172,.022,0xd3a24e)
    }else{
      b(u,h*.5,v,.077,h,.077,0x544d42)
      for(const y of [.104,.349,.829,h-.115]){
        b(u-.002,y,v,.104,.051,.092,rust)
        b(u,y,v+.052,.033,.026,.014,grey)
      }
    }
  }
  fence(m,left,front,left,rear,.924)
  fence(m,left,rear,right,rear,.914)
  b(x-.32,.45,rear,.036,.86,.036,rust)
  m.beam([left,.7,rear],[left,.19,rear+.453],.024,iron)
  for(const [u,h] of [[left,backHeight],[right,backHeight-.097]]){
    b(u,h,z,.064,.057,1.384,iron)
    m.beam([u,h-.473,rear],[u,h,rear+.57],.023,grey)
    m.beam([u,h-.207,rear],[u,h,rear+.689],.018,rust)
    b(u,h-.037,front,.077,.102,.069,rust)
  }
  for(const v of [front,rear]){
    m.beam([left,backHeight,v],[right,backHeight-.097,v],.024,grey)
  }
  powerDrop(m)
  drapedCover(m,cloth)
}

const reelRadius=.193

// Вращаем намотку и щёки вокруг местной оси Z. Светлая метка видна с обеих сторон.
export function mountCableReel(tree:Group,material:Material){
  const reel=new Group(), m=new Batch(), enamel=0xcc823d, mark=0xffe6a3
  reel.position.set(right,reelAxle[1],rear)
  drum(m,2,0,0,0,.156,.32,0x292a25)
  for(let i=-3;i<=3;i++){
    drum(m,2,0,0,i*.046,.186,.043,0x302a22)
    drum(m,2,0,0,i*.046,reelRadius,.026,i===-2 ? 0x84603d : 0x483a2d)
  }
  for(const s of [-1,1]){
    const face=s*.174
    const at=(i:number,r:number):XYZ=>[r*Math.cos(i*Math.PI/10),r*Math.sin(i*Math.PI/10),face]
    for(let i=0;i<20;i++){
      m.beam(at(i,.227),at(i+1,.227),.024,i===3 || i===4 ? mark : i===12 ? rust : enamel)
      if(i%4===0)m.beam(at(i,.054),at(i,.226),.021,i===4 ? mark : enamel)
    }
    drum(m,2,0,0,face,.077,.034,rust,enamel)
  }
  m.attach(reel,material)
  tree.add(reel)
  return (payout:number)=>{reel.rotation.z=payout/reelRadius}
}

function powerDrop(m:Batch){
  const [dx,h,dz]=treeInlet, y=reelAxle[1], cable=0x4c3726,amber=0xc38a43
  const guide:XYZ=[x+dx,h,z+dz]
  m.box(right,3.166,rear,.39,.048,.49,iron)
  for(const s of [-1,1]){
    const foot=rear+s*.221
    for(const dir of [-1,1])m.beam([right+dir*.16,3.173,foot],[right,y,foot],.028,iron)
    drum(m,2,right,y,foot,.052,.059,grey,iron)
    drum(m,2,right,y,foot+s*.035,.024,.021,iron,0xd0b680)
  }
  // Ввод сверху, отвод от неподвижной оси по внутренней стороне стойки.
  m.box(...guide,.112,.076,.086,iron)
  wire(m,[guide,[right,h,rear+.224],[right,y,rear+.224]],.016,grey)
  m.beam(guide,[right-.096,y+.155,rear+.083],.031,0x302a22)
  const run=rear+.107
  wire(m,[[right,y,rear+.25],[right-.126,y-.032,rear+.27],[right-.162,3.32,rear+.29],
    [right-.159,3.132,rear+.266],[right-.123,3.027,run],
    [right-.123,2.88,run],[right-.123,1.14,run],[right-.104,.902,run+.099],
    [right-.081,.763,z-.291],[right-.081,.596,z-.229],[right-.129,.53,z-.229],
    [x+1.062,.53,z-.229]],.031,cable)
  // Хомут на кромке площадки удерживает провод в месте перегиба.
  m.box(right-.159,3.136,rear+.256,.083,.08,.096,iron)
  m.box(right-.159,3.136,rear+.307,.068,.035,.012,amber)
  for(const y of [2.876,2.195,1.151]){
    m.box(right-.064,y,rear+.051,.192,.044,.177,iron)
    m.box(right-.123,y,run+.031,.069,.043,.018,amber)
  }
  drum(m,0,x+1.107,.53,z-.229,.083,.086,iron,amber)
  drum(m,0,x+1.153,.53,z-.229,.049,.051,rust,cable)
}

// Одно большое полотнище. Семь встречных складок по глубине и три
// по длине. На кромках соседние слои соединены перегибами.
function drapedCover(m:Batch,cloth:Batch){
  const back=6,frontEdge=back+16,cols=frontEdge+2,turn=8,rows=20,passes=3,pleats=7
  const layers=passes*pleats
  // От настила до верха катушки плюс запас на подгибку.
  const floorDrop=treeInlet[1]+frameHeight+.038
  const length=(yardTree.width+2*floorDrop)/passes
  const breadth=(yardTree.depth+2*floorDrop)/pleats
  function point(i:number,j:number,k:number):XYZ{
    const t=Math.min(1,Math.max(0,(i-back)/(frontEdge-back))), f=k/(layers-1)
    const lip=Math.max(0,i-frontEdge)/2
    const tail=Math.max(0,1-i/back)
    const fold=Math.floor(k/pleats)
    // Сзади подтянуто дальше по крыше, сбоку осталось меньше свободной ткани.
    const reach=1.54-.46*t-.113*fold+.075*Math.sin(t*7+fold)
    const wave=(s:number)=>Math.sin(21*t+2*s)+.47*Math.sin(36*t-4*s+.6)
    // Угол ложится поверх хомута задней стойки.
    const edge=z+(t-.5)*breadth+.052*lip-.013*fold*t-.036*(1-tail)*Math.max(0,1-6*t)
    const frontDrop=lip*(.24+.048*fold)
    // У заднего угла полотно сползло через перекладину. Веер складок
    // начинается на стойке и расходится к косой свободной кромке.
    const rearDrop=tail*(1.67-.095*fold)
    const wrap=tail*(.044+.018*f)
    if(j<=turn){
      const a=1-j/turn
      const curl=Math.max(0,1-j/2)
      const sag=4*t*(1-t)*a
      const crease=Math.sin(15*a+1.6*tail)+.5*Math.sin(26*a-tail)
      return [left+reach*a-.032*curl+.042*lip*a+tail*(.153-.135*a+.027*crease),
        backHeight+.056+.126*f-.04*reach*a-.105*sag+.023*wave(a)+.033*curl
          -frontDrop*(.52+1.32*a+.29*Math.sin(7*a+.48*fold))
          -rearDrop*(1-.55*a+.207*Math.sin(5.35*a+.28*fold)+.036*crease),
        edge+.018*Math.sin(Math.PI*t)*a+.018*lip*Math.sin(10*a)-wrap+.013*tail*crease]
    }
    const s=(j-turn-1)/(rows-turn-1)
    const fall=length-reach+.26-.35*fold-.83*t*t+.145*Math.sin(6*t+fold*.86)
      +.10*Math.sin(10*t+.8*fold)-.14*tail
    const ripple=wave(s+lip*.37+.58*s*s)
    const gather=.20*s*t*t+.11*Math.sin(Math.PI*s)*t+.041*s*Math.sin(7*t)
    return [left-.049-.041*f+(.008+.007*s)*ripple+tail*(.211-.148*s),
      backHeight+.011+.056*f-s*fall-.039*s*ripple-frontDrop*(1-.38*s)-rearDrop*(1-.85*s),
      edge-gather+.026*s*t*ripple-.024*fold*s*t-.057*s*Math.sin(3*t)-wrap]
  }

  type Grid=XYZ[][]
  let prev:Grid|undefined
  const grids:Grid[]=[]
  for(let k=0;k<layers;k++){
    const grid=Array.from({length:rows+1},(_,j)=>Array.from({length:cols+1},(_,i)=>point(i,j,k)))
    grids.push(grid)
    const outer=k===layers-1, fold=Math.floor(k/pleats)
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const a=grid[j][i],b=grid[j][i+1],c=grid[j+1][i+1],d=grid[j+1][i]
      const patch=outer && i>=back+4 && i<back+8 && j>=14 && j<16
      const hem=outer && (j===0 || j===rows-1 || i===0 || i===cols-1)
      const stripe=i===1 || i===back+2 || i===cols-4
      const base=hem ? 0x59553f : patch ? 0xa57e52 : stripe ? 0xa09670 : [0x63654d,0x939072,0x7d805e][fold]
      const light=i<back ? (d[2]-a[2])*1120 : j<=turn ? (a[1]-b[1])*178+8 : (b[0]-a[0])*785
      const shade=Math.round(Math.max(-24,Math.min(26,light)))*0x010101
      cloth.quad(a,b,c,d,base+shade)
      if(k%pleats!==pleats-1)continue
      if(i===0)cloth.beam(a,d,.008,0x514c38)
      if(i===cols-1 || (outer && i===back+9))cloth.beam(b,c,.009,0x514c38)
      if(j===0 || j===rows-1)cloth.beam(j===0 ? a : d,j===0 ? b : c,.012,0x494835)
    }
    if(prev && k%pleats){
      const i=k%2 ? cols : 0
      for(let j=0;j<rows;j++)cloth.quad(prev[j][i],prev[j+1][i],grid[j+1][i],grid[j][i],0x686348)
    }
    prev=grid
  }
  for(let fold=1;fold<passes;fold++){
    const j=fold%2 ? rows : 0
    for(let p=0;p<pleats;p++){
      const a=grids[fold*pleats-1-p][j],b=grids[fold*pleats+p][j]
      for(let i=0;i<cols;i++)cloth.quad(a[i],a[i+1],b[i+1],b[i],p%2 ? 0x575640 : 0x736d50)
    }
  }
  for(const i of [back,frontEdge]){
    const corner=grids[layers-1][1][i],bar:XYZ=[corner[0],backHeight-.036*(corner[0]-left),i===back ? rear : front]
    m.box(...bar,.072,.066,.048,rust)
    const knot:XYZ=[corner[0],corner[1]+.016,bar[2]+(i===back ? -.081 : .09)]
    wire(m,[corner,knot,[bar[0]-.045,bar[1]-.039,bar[2]], [bar[0]+.043,bar[1]-.039,bar[2]],corner],.012,rope)
    m.box(...knot,.064,.043,.039,0xb19963)
    m.box(...corner,.065,.037,.06,0xb19963)
  }
}
