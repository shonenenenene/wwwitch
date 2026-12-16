import type { CabinMesh } from './model.ts'
import { cabin, porch } from '../../src/shaft/home.ts'
import { randomSequence } from '../../src/shaft/random.ts'

const { half, front, back, door, height } = cabin
const center = (front + back)/2
const depth = back-front
const trim = 0xcacdbf, iron = 0x393f3e, blue = 0x365583
const sill = 1.18, head = 2.01, width = 1.34

// Локальная ось фасада поворачивается вместе с окном на торцах.
function wall(m: CabinMesh, side: number, rear = false) {
  const box = m.box.bind(m)
  const rand = randomSequence(831+side)
  const length = side ? depth : half*2
  const sign = rear ? 1 : -1
  const windows = side ? [0] : rear ? [] : [-2.04,2.04]
  const at = (u:number,y:number,d:number,w:number,h:number,t:number,color:number) => {
    if (side) box(side*(half+d),y,center+side*u,t,h,w,color)
    else box(u,y,(rear?back:front)+sign*d,w,h,t,color)
  }
  function section(a:number,b:number,low:number,high:number) {
    const w=b-a, u=(a+b)/2, h=high-low, y=low+h/2
    at(u,y,0,w,h,.15,0x73563c)
    const n = Math.ceil(w/.94)
    for (let i=0;i<n;i++) {
      const l = a+(i+.5)*w/n
      const wood = i%2 ? 'wood' : 'birch'
      if (side) m.end(side*(half-.08),y,center+side*l,-side*w/n,h,wood)
      else m.panel(l,y,(rear?back:front)-sign*.08,-sign*w/n,h,wood)
      if (i) at(l-.5*w/n,y,-.083,.009,h,.008,0x725336)
    }
    const start=Math.max(low,.42)
    const outer=high-start
    if (side) m.end(side*(half+.08),start+outer/2,center+side*u,side*w,outer,'siding',.84)
    else m.panel(u,start+outer/2,(rear?back:front)+sign*.08,sign*w,outer,'siding',.84)
    if (!low) {
      if(side) m.end(side*(half+.08),.21,center+side*u,side*w,.42,'blue',.84)
      else m.panel(u,.21,(rear?back:front)+sign*.08,sign*w,.42,'blue',.84)
      // Потёртости идут вдоль нижней кромки, а потёки спускаются от стыков.
      for(let j=0;j<Math.ceil(w*1.6);j++){
        const p=a+.08+rand()*(w-.16)
        const len=.027+.094*rand()
        at(p,.085+rand()*.058,.083,len,.009,.004,0x948374)
        if(j%2===0)at(p+.018,.081,.083,.086,.014,.004,0x584736)
      }
    }
    // Следы воды только под крепежом карниза, а не россыпью по всей обшивке.
    if (high === height) for (let i=0;i<n;i++) {
      const p=a+(i+.5)*w/n
      at(p,height-.113,.092,.022,.021,.022,0x69716c)
      if (i%2===0) {
        const len=.046+.14*rand()
        at(p,height-.123-len/2,.085,.014,len,.006,0x947f6d)
      }
    }
  }

  const gaps = windows.map(u=>({u,w:width,low:sill,high:head}))
  if (!side && !rear) gaps.splice(1,0,{u:0,w:door*2,low:0,high:2.22})
  let last = -length/2
  for (const gap of gaps) {
    const l=gap.u-gap.w/2, r=gap.u+gap.w/2
    section(last,l,0,height)
    if (gap.low) section(l,r,0,gap.low)
    section(l,r,gap.high,height)
    last=r
  }
  section(last,length/2,0,height)
  for (const [low,high] of [[-length/2,side||rear ? 0 : -door],[side||rear ? 0 : door,length/2]]) {
    const u=(low+high)/2, w=high-low
    at(u,.06,-.089,w,.12,.034,0x64472c)
    at(u,.02,.08,w,.075,.09,iron)
    at(u,.43,.09,w,.035,.038,0x92979c)
    // Единый шаг накладок у цоколя. Ржавчина стекает от отдельных заклёпок.
    const joints = Math.ceil(w/.94)
    for (let i=0;i<joints;i++) {
      const p=low+(i+.5)*w/joints
      at(p,.43,.112,.035,.034,.014,0x585f58)
      if (i%3===0) {
        const len=.043+rand()*.125
        at(p,.411-len/2,.09,.014,len,.006,0x7d6859)
        at(p+.017,.408-len*.21,.09,.008,len*.42,.005,0x846d57)
      }
    }
  }
  at(0,height-.032,-.093,length,.058,.044,trim)
  at(0,height-.04,.09,length,.08,.08,iron)
  for (const u of windows) {
    const y = (sill+head)/2
    for(const k of [-1,1]){
      at(u+k*width/2,y,0,.098,head-sill+.18,.26,trim)
      at(u+k*(width/2-.06),y,0,.027,head-sill,.14,iron)
      at(u,y+k*(head-sill)/2,0,width,.1,.26,trim)
      at(u,y+k*((head-sill)/2-.061),0,width,.022,.14,iron)
    }
    at(u,sill-.05,-.135,width+.16,.056,.25,0xbc8854)
    at(u,head+.09,.145,width+.2,.032,.17,0x888884)
    for (const k of [-1,1]){
      at(u+k*.595,sill-.067,.119,.086,.031,.067,0x857663)
      at(u+k*.596,sill-.143,.084,.013,.162,.005,0x9f8468)
      at(u+k*.576,sill-.128,.084,.008,.121,.005,0x98755c)
      at(u+k*.638,y,-.132,.068,head-sill+.17,.018,0xc49163)
    }
    if (side) {
      m.end(side*half,y,center,-side*(width-.1),.735,'shutter',1.45)
      m.end(side*(half+.007),y,center,side*(width-.1),.735,'shutter',.53)
    } else {
      // С улицы смотрим вдоль +Z: окно слева от входа находится на +X.
      const lowered = u > 0
      const count = lowered ? 15 : 5
      for(let j=0;j<count;j++){
        const slatY = head-.09-j*.043
        at(u,slatY,-.02,width-.12,.032,.044,0xb7bfc0)
        // Подсветка только на внешней кромке; между ламелями видна комната.
        if (lowered) m.panel(u,slatY,front-.004,-(width-.12),.032,0xf2c080,1.58)
      }
      for(const k of [-.47,.47])at(u+k,head-.06-count*.021,-.058,.008,count*.043,.008,0xcac9b6)
      at(u,head-.062-count*.043,-.04,width-.1,.027,.063,trim)
      at(u+.558,1.655,-.096,.006,.553,.007,0xddd8c9)
      at(u+.558,1.368,-.096,.019,.053,.019,0x927c62)
    }
  }
}

function awning(m:CabinMesh) {
  const b=m.box.bind(m)
  const z = (porch.end+front)/2
  const w = porch.half
  for (const s of [-1,1]) {
    b(s*door,1.125,front,.086,2.25,.25,trim)
    b(s*(door+.05),1.125,front+.136,.025,2.25,.02,0x76462a)
    b(s*w,1.13,porch.end,.065,2.26,.065,iron)
    b(s*w,.12,porch.end,.103,.24,.103,0x6a4830)
    b(s*w,2.265,z-.13,.075,.085,1.63,iron)
    // Сварная рама крыльца опирается на стойки у стены и на краю настила.
    b(s*w,1.128,front-.14,.055,2.246,.055,iron)
    b(s*w,.81,z-.07,.05,.052,1.39,iron)
    b(s*w,.145,z-.07,.044,.044,1.39,iron)
    m.rod([s*w,.81,porch.end],[s*w,.15,front-.14],.022,iron,4)
    for (const v of [front-.14,porch.end]){
      b(s*w,.082,v,.141,.029,.141,0x714734)
      b(s*w,2.218,v,.091,.143,.093,0x49443a)
      m.rod([s*w,2.232,v],[s*(w-.37),2.453,v],.025,iron,4)
    }
    const edge=s*(w+.18)
    for(const v of [front-.09,porch.end-.11]){
      m.rod([0,2.59,v],[edge,2.26,v],.056,iron,4)
    }
    m.face([0,2.64,front-.06],[edge,2.31,front-.06],[edge,2.31,porch.end-.2],[0,2.64,porch.end-.2],'tin',1.45)
    for(let j=0;j<9;j++){
      const t=(j+.5)/9
      b(edge*t,2.644-t*.33,z-.11,.029,.03,1.66,blue)
    }
  }
  b(0,2.26,front,1.4,.092,.26,trim)
  b(0,2.233,front+.12,1.03,.026,.067,0xe4b683)
  b(0,.026,front,1.29,.033,.24,0x8c7c63)
  // Металл протёрт поперёк прохода, на концах осталась тёмная краска.
  m.top(.018,.0435,front-.027,.72,.112,0xb5ab94)
  m.top(-.066,.044,front-.092,.57,.013,0xd1c8b3)
  m.top(.177,.044,front+.048,.31,.009,0xc0ad8e)
  b(0,2.296,porch.end,2*w,.07,.07,iron)
  b(0,2.48,porch.end-.12,.19,.076,.092,0x431e19)
  b(0,2.475,porch.end-.175,.105,.043,.02,0xff4924)
  // Дверь прижата к левой стойке, направление на лифт остаётся открытым.
  b(-door,1.125,front-.71,.058,2.18,1.25,0xc8c9c1)
  for(const s of [-1,1]){
    b(-door+s*.036,1.12,front-.71,.02,2.09,1.17,0xadaea7)
    m.end(-door+s*.047,1.018,front-1.22,s*.082,.198,0x89745d)
    m.end(-door+s*.048,.914,front-1.235,s*.012,.082,0x76513a)
    b(-door+s*.065,1.03,front-1.22,.04,.16,.046,iron)
    m.cable([[-door+s*.067,1.07,front-1.22],[-door+s*.108,1.07,front-1.22],
      [-door+s*.115,1.07,front-1.201],[-door+s*.115,1.07,front-1.058]],.016,iron)
    b(-door+s*.05,.217,front-.71,.012,.248,1.104,0x86867a)
    for(const dz of [-.5,.5])for(const y of [.127,.308])
      m.rod([-door+s*.055,y,front-.71+dz],[-door+s*.06,y,front-.71+dz],.011,iron,6)
    m.rod([-door+s*.04,1.576,front-.71],[-door+s*.062,1.576,front-.71],.021,iron,10)
  }
  for(const y of [.23,1.1,2.01])m.rod([-door,y,front-.1],[-door,y+.112,front-.1],.026,0x807765,8)
  b(.84,1.5,front-.125,.16,.21,.062,0x935c4f)
  b(.84,1.5,front-.16,.045,.12,.012,trim)
}

function sideLight(m:CabinMesh, x:number, side:number) {
  const z = center+.94, y = 2.42
  m.cast(x+side*.048,y,z,.097,.171,.312,iron,.036)
  m.cast(x+side*.094,y,z,.043,.125,.256,0xfff9df,.019)
  for (const offset of [-.055,.055]) {
    m.box(x+side*.117,y,z+offset,.01,.124,.009,iron)
  }
}

function roof(m:CabinMesh) {
  const b=m.box.bind(m)
  const ridge = height+.41, eave = height+.025
  const left = -half-.15, right=-left
  b(0,ridge,center,2*right,.07,.117,iron)
  for(const s of [-1,1]){
    const edge=center+s*(depth/2+.18)
    m.face([left,ridge,center],[right,ridge,center],[right,eave,edge],[left,eave,edge],'tin',1.23)
    b(0,eave,edge,2*right,.056,.076,blue)
    for (let i=0;i<46;i++){
      const x=left+(i+.5)*(right-left)/46
      m.rod([x,ridge+.006,center],[x,eave+.01,edge],.025,blue,4)
    }
    const x = s*(half+.08)
    m.solid([x,height,center],'extrude2d([(-1.93,0),(1.93,0),(0,.41)],-.016,.016) | rot(90,0,90)',0xc2c5bd)
    for (const v of [front,back]) {
      b(x,height/2,v,.093,height,.146,0xc0c0b3)
      b(s*(half-.094),height/2,v===front? v+.095 : v-.095,.033,height,.033,trim)
      m.rod([s*right,eave,v===front?v-.18:v+.18],[s*right,ridge,center],.036,iron,4)
    }
    b(x+s*.038,2.79,center,.07,.178,.178,trim)
    b(x+s*.076,2.79,center,.012,.137,.137,iron)
    for (let j=-2;j<=2;j++) b(x+s*.088,2.79+j*.025,center,.018,.012,.137,0xabaea3)
    sideLight(m,x,s)

  }
  const x = half-.32
  m.rod([x,2.76,.81],[x,5.63,.81],.024,0x64666a,7,.011)
  for(let i=0;i<6;i++)b(x,5.61-.116*i,.81,.38+i*.12,.012,.014,iron)
  m.rod([x,4.41,.81],[x-1.42,2.8,.56],.005,iron,4)
  m.rod([x,4.41,.81],[x,2.68,-1.96],.005,iron,4)
  // Провод от светильника немного провисает между креплениями.
  m.cable([[half+.11,2.41,.55],[half+.11,2.36,-.21],[half+.11,2.34,-1.14],
    [half+.11,2.42,front-.112],[3.58,2.396,front-.112],[2.7,2.37,front-.112],
    [1.32,2.378,front-.112],[.827,2.489,front-.112],[0,2.49,front-.112]],.012,iron)
  m.cable([[half+.13,2.05,.21],[half+.228,1.62,.24],[half+.227,.85,.53],[half+.128,.067,.75]],.006,iron)
  for(const yy of [4.57,5.4])b(x,yy,.81,.079,.12,.083,iron)
  m.cable([[x,5.48,.81],[x+.11,5.05,.81],[x+.076,4.52,.81],[x+.061,3.349,.81],
    [x+.089,2.86,.81],[half+.118,2.73,.81],[half+.118,2.42,.55]],.008,iron)
  b(half+.13,.53,center+1.18,.05,.106*4,.58,0xbda532)
  for(const z of [center+.929,center+1.43])for(const y of [.367,.697])
    m.rod([half+.16,y,z],[half+.174,y,z],.014,iron,6)
  m.end(half+.16,.53,center+1.18,.578,.42,'sign')
}

export function shell(m:CabinMesh) {
  wall(m,0)
  wall(m,0,true)
  wall(m,-1)
  wall(m,1)
  roof(m)
  awning(m)
  for(let i=0;i<6;i++) {
    const x=half*((i+.5)/3-1)
    m.top(x,.023,center,half/3,depth,'lino')
    m.top(x,height,center,-half/3,depth,'ceiling',1.32)
    if(i>0) m.box(x-half/6,height-.007,center,.018,.02,depth,0x503b28)
  }
  for(const x of [-2.84,0,2.84]) {
    m.box(x,2.598,center,1.12,.08,.28,0xc4bda9)
    m.cast(x,2.545,center,1.06,.051,.24,0xfff9df,.022)
    for(const side of [-1,1])m.box(x+side*.534,2.559,center,.026,.067,.257,trim)
    m.box(x,2.628,center,.041,.025,depth,trim)
  }
}
