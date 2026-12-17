import type { Kit } from '../architecture'
import type { XYZ } from '../batch'
import { exit, routeAt, sections } from '../route.ts'

export { canyon } from './blackShaft.ts'
export { submerged } from './underpass.ts'

const sides=[-1,1]
const chalk=0xb3b4a1, lime=0x9ca49a, steel=0x586365, paint=0xb37748
function stays({metal}:Kit,a:XYZ,b:XYZ,sag:number){
  let p=a
  for(let i=1;i<=16;i++){
    const t=i/16
    const q:XYZ=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-sag*4*t*(1-t),a[2]+(b[2]-a[2])*t]
    metal.beam(p,q,.075,0x444c4c)
    p=q
  }
}

// Выход из шлюза: прохладная тень под водомерными рейками остаётся
// позади. С внутренней стороны контрфорсов видна старая кромка воды.
function lock({stone,metal,white}:Kit){
  for(const sign of sides){
    stone.box(sign*18,-71,-888,14,104,43,steel,11)
    stone.box(sign*11,-38,-888,.34,1.4,43,0x46534d)
    for(let i=0;i<4;i++){
      const s=877+i*10
      stone.box(sign*13,-69,-s,6.6,108+i*1.1,2.1,0x808982)
      metal.box(sign*9.56,-31,-s,.29,21,.58,0x424945)
      for(let j=0;j<9;j++){
        metal.box(sign*9.35,-39+j*1.35,-s,.15,.19,j%3===0?.85:.36,j%3===0?paint:chalk)
      }
      metal.box(sign*9.29,-28.3,-s,.22,.59,.63,0xe8fffc)
      white.push([sign*9,-28.28,-s])
      if(sign>0 && i<3)stone.box(0,-19.8+i*1.05,-s,32,1.62,2.2,0x79847f)
    }
  }
}

function gallery(kit:Kit){
  const {stone,metal}=kit
  // Заслонки подняты на разную высоту; между рамами постепенно
  // увеличивается просвет. Над ними рельсы двух пролётов крана.
  for(let i=0;i<6;i++){
    const s=958+11*i
    const {x,y}=routeAt(s), high=y+6.5+i*1.62
    for(const sign of sides){
      const u=x+sign*7.65
      stone.box(u,high-61,-s,4.7,125,4.2,0x899387,6)
      stone.box(u-sign*2.36,high-.48,-s,1.8,2.94,4.75,lime)
      metal.box(u-sign*2.49,y+3,-s,.28,14,.91,steel)
      metal.box(u-sign*2.68,y+1.57,-s,.25,.58,1.19,paint)
    }
    stone.box(x,high,-s,20,2,4.4,chalk)
    for(const j of [-1,1]){
      metal.box(x,high-.81,-s+j*2.27,18,.62,.22,steel)
      if(i<5){
        const next=routeAt(s+11)
        metal.beam([x+j*7.65,high+1.58,-s],[next.x+j*7.65,next.y+9.7+i*1.62,-s-11],.27,0x7b7467)
      }
    }
  }
  for(const f of sections){
    if(f.s<exit || f.border!=='wall')continue
    for(const side of sides){
      const a:XYZ=[f.x+side*f.width*.5,f.y,-f.s]
      const b:XYZ=[f.tx+side*f.tw*.5,f.ty,-f.to]
      const c:XYZ=[b[0],b[1]+1.29,b[2]],d:XYZ=[a[0],a[1]+1.29,a[2]]
      if(side<0)stone.quad(a,b,c,d,0x777e75,(f.to-f.s)/3.2,.52)
      else stone.quad(d,c,b,a,0x8c938a,(f.to-f.s)/3.2,.52)
      metal.beam(c,d,.083,chalk)
    }
  }
}

function span(kit:Kit){
  const {stone,metal}=kit
  for(const sign of sides){
    // Тяги эстакады над провалом: каждая пара начинается и заканчивается
    // на соседнем быке, поперечины не заходят на траекторию игрока.
    const top=(s:number):XYZ=>{
      const {x,y}=routeAt(s)
      return [x+sign*12.1,y+17,-s]
    }
    const marks=[1046,1074,1101,1129]
    for(const [i,s] of marks.entries()){
      const [x,y,z]=top(s)
      stone.box(x,y-93,z,4.6,186,4.7,0x969b8e,9)
      stone.box(x,y-2,z,5.08,1.05,5.2,chalk)
      stone.box(x,y-19,z,6,2.3,6.45,lime)
      metal.box(x,y+.4,z,.84,1.4,.84,paint)
      metal.beam([x,y-18,z],[routeAt(s).x+sign*2.9,y-20,z],.46,steel)
      if(i===marks.length-1)continue
      const next=top(marks[i+1])
      stays(kit,[x,y,z],next,5.9)
      for(let j=1;j<=6;j++){
        const f=j/7
        const u=x+(next[0]-x)*f,v=z+(next[2]-z)*f
        const h=y+(next[1]-y)*f-5.9*4*f*(1-f)
        const run=routeAt(-v)
        metal.beam([u,h,v],[run.x+sign*(run.width/2+.24),run.y-.6,v],.063,steel)
      }
    }
  }
}

function crown({stone,metal}:Kit){
  // Полукруглая станина раскрывается по мере подъёма на последнюю террасу.
  // Дальняя ось проходит в просвете, а не упирается в очередную стену.
  for(let i=0;i<3;i++){
    const s=1310+i*21, r=16+i*4
    for(const side of sides){
      stone.box(5+side*r,-62,-s,4.5,145,5.4,0xa0a498,12)
      stone.box(5+side*r,9.45,-s,5.3,1.3,6,chalk)
    }
    for(let j=0;j<22;j++){
      const point=(k:number,radius:number,d:number):XYZ=>[
        5+Math.cos(Math.PI*k/22)*radius,10+Math.sin(Math.PI*k/22)*radius,-s+d,
      ]
      const color=j%3===0?0x9ba59c:0xb7b9ac
      stone.quad(point(j,r-2,2.58),point(j,r+2,2.58),point(j+1,r+2,2.58),point(j+1,r-2,2.58),color)
      stone.quad(point(j,r-2,2.58),point(j+1,r-2,2.58),point(j+1,r-2,-2.58),point(j,r-2,-2.58),0x6a766d)
      metal.beam(point(j,r,2.61),point(j+1,r,2.61),.077,steel)
    }
  }
  for(const sign of sides){
    for(let i=0;i<6;i++){
      const s=1217+i*6
      stone.box(-4+sign*7.9,-38,-s,4,91-i,3.8,0x9ba698)
      metal.box(-4+sign*7.9,7.7-i*.5,-s,4.1,.4,3.94,paint)
    }
  }
}

export function skyline(kit:Kit){
  lock(kit)
  gallery(kit)
  span(kit)
  crown(kit)
  // Ступенчатые стены водохранилища. Открытый южный фасад остаётся
  // виден с моста; свет в кадре появляется в промежутках между секциями.
  const {stone,metal}=kit
  for(const sign of sides){
    for(let i=0;i<18;i++){
      const z=-(923+28*i)
      const x=sign*(51+Math.floor(i/4)*9)
      const h=sign>0 ? 65-Math.min(i*6,48) : 32+(i%6)*12
      stone.box(x,h-113,z,22,226,19,0x88978c,15)
      stone.box(x-sign*11,h-94,z-6,1.62,188,4.3,0x59665f,8)
      for(const row of [-33,-8,17]){
        if(row>h-3)continue
        stone.box(x-sign*10.6,row,z,6.7,1.81,28,0x98a39a,9)
        metal.box(x-sign*12.4,row+2.25,z,.58,2.8,7.75,0x46544d)
      }
      if(i%3===0){
        stone.box(x+sign*48,h-95,z+24,26,253,26,0x70827a,16)
        stone.box(x+sign*30,h-14,z+17,42,4,8,0x8d998f,11)
      }
    }
  }
}
