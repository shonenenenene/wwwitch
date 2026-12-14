import type { Kit } from '../architecture'
import type { XYZ } from '../batch'
import { randomSequence } from '../random.ts'
import { routeAt } from '../route.ts'

// Одна эстакада. Верхняя часть разрезана тремя вертикальными проёмами.
function viaduct({ stone, red }: Kit, s: number, rise: number, side = 1, spacing = 37) {
  const { x, y } = routeAt(s)
  const h = y + rise
  stone.box(x,h+3,-s,390,6,9,0x848682,12)
  stone.box(x,h-.38,-s,390,.76,9.3,0x3e4041,12)
  const spans = Math.floor(195 / spacing)
  for (let i=-spans; i<=spans; i++) {
    const u = x + side*((i + .5)*spacing + 2.5)
    const near = i===0
    stone.box(u, h-117, -s, 14, near ? 213 : 234, 8, 0x6a6c68, 11)
    if (near) {
      for (let n=-6; n<=6; n+=4) stone.box(u+n,h-5,-s,2,11,8,0x767974,9)
      stone.box(u,h-10,-s,14.4,1.3,8.4,0x777976,12)
    }
    if(s<500) red.push([u,h+4.5,-s+4.8])
  }
}

export function canyon(kit: Kit) {
  const {stone,metal,red,white} = kit
  const rand = randomSequence(740)
  for (let s=44; s<449; s+=19) {
    const {x,y,width} = routeAt(s)
    for (const sign of [-1,1]) {
      // Два больших разрыва в застройке. После лифта остаётся только лестница
      // справа, перед дождём вторая площадка выходит в пустоту с обеих сторон.
      if (s < 165 && !(s === 44 && sign === 1)) continue
      if (s > 218 && s < 330) continue
      const near = s < 348
      const r = near ? width/2 + (s > 150 && s < 230 ? 10 : 5.4) : 15+rand()**2*42
      const w = 12+rand()*23, h=26+rand()*205
      const u=x+sign*(r+w*.5), wall=x+sign*r
      stone.box(u,h-178,-s,w,356,17,0x8e918f,12)
      stone.box(wall,h-136,-s,1.15,270,12,0x5c5f60,9)
      if (s%3===0) {
        for(let i=0;i<5;i++) metal.box(wall-sign*.67,y,-s+3+i*.55,.26,165,.32,0x484c4e)
      }
      for(let j=0;j<4;j++) {
        const height = y-32+32*j
        stone.box(wall,height,-s,3.8,1.2,17.2,0x858782)
        if(rand()<.48) red.push([wall-sign*2,height+.8,-s+8.6])
      }
      // Крохотные ступени делают читаемой высоту фасада.
      if ((s+sign)%3===0) {
        const xx=wall-sign, top=y+13
        for(let i=0;i<55;i++){
          metal.box(xx,top-i*.24,-s+7-i*.26,1.35,.14,.29,0xacb0ae)
        }
        metal.beam([xx-sign*.6,top+1,-s+7],[xx-sign*.6,top-12,-s-7.1],.066,0xc0c4c2)
        white.push([xx,top+1,-s+7])
      }
      if (!near) stone.box(x+sign*(86+rand()*42),0,-s,21,400,16,0x868988,18)
    }
  }
  // Отдельные силуэты по краям провала, без промежуточных этажей и огней.
  for (const [x,s,w,top] of [[-69,65,21,82],[93,103,30,156],[-94,152,34,41],
    [-105,244,32,115],[78,268,16,137],[108,289,27,64],[-65,302,24,31]]) {
    stone.box(x,top-180,-s,w,360,26,0x777d80,16)
  }
  viaduct(kit, 127, 40, 1, 76)
  for(const s of [339,421]) {
    viaduct(kit,s,16)
    const { x,y }=routeAt(s)
    for(let i=0;i<3;i++) {
      const p=y+21+i*1.1
      metal.beam([x-47,p,-s+5],[x+40,p-19,-s-11],.09,0x17171a)
      stone.box(x,p-64-i*16,-s+10,140,4,6,0x747673)
    }
  }
  for(const side of [-1,1]){
    stone.box(side*16,-.5,-557,25,59,10,0x535b60,9)
    stone.box(side*16,31,-560,25,4,9,0x222629,9)
    stone.box(side*16,36,-557,25,6,11,0x66696d,9)
    stone.box(side*29,12,-555,3,68,9,0x595c5d,9)
    stone.box(side*5.5,-1,-553,5,85,6,0x777777,8)
    for (const y of [-27, -4, 19, 42]) red.push([side*5.5,y,-549.7])
    for (let i=0;i<4;i++) {
      const h=10+i*7, u=side*(21+i*5)
      stone.box(u,h-76,-482-i*18,16,152,17,0x72787a,9)
      white.push([u-side*8.2,h,-479-i*18])
      red.push([u-side*8.3,h-19,-473-i*18])
    }
  }
  // Корона водосброса, обрамляющая воронку.
  for (let i=0; i<=28; i++) {
    const theta = i / 28 * Math.PI*1.68 + Math.PI*.16
    const u = Math.sin(theta)*25, z = -525 + Math.cos(theta)*25
    // У дальней кромки оставляем подводный проход под венцом.
    const bridge = Math.abs(i-14) <= 2
    stone.box(u,bridge ? -46 : -57,z,5.1,bridge ? 20 : 42,5.1,0x646e6f,6)
    if(i%2 === 0) {
      stone.box(u,-44,z,2.5,26,2.5,0x666d6e)
      red.push([u,-30.8,z])
    }
  }
  viaduct(kit,555,102)
}

function mouth(kit: Kit, s: number, side: number) {
  const { x,y } = routeAt(s)
  const u = x + side*29, h=y+11
  kit.stone.box(u+side*7,h+12,-s,14,116,31,0x454947,8)
  const ellipse = (i: number,r: number,d:number):XYZ => {
    const a=2*Math.PI*i/40
    return [u-side*d,h+Math.cos(a)*r*1.5,-s+Math.sin(a)*r]
  }
  for(let i=0;i<40;i++) {
    const band = (r:number,d:number,t:number,e:number,color:number) => {
      const vertices: [XYZ,XYZ,XYZ,XYZ] = [ellipse(i,r,d),ellipse(i+1,r,d),ellipse(i+1,t,e),ellipse(i,t,e)]
      if(side>0) vertices.reverse()
      kit.stone.quad(...vertices,color,.35,1)
    }
    band(14,.05,12,6,0x656e69)
    band(12,6,10,7,0xa0aaa4)
    band(10,7,9,6.6,0x475953)
    band(9,6.6,8.6,7.15,0x7d8f8c)
    band(8.6,7.15,8.5,.4,0x283733)
    band(8.5,.4,0,.4,0x080f12)
  }
  for(const k of [-1,1]){
    for(let i=0;i<4;i++){
      kit.stone.box(u-side*(2+i),h+26,-s+k*(10+i*1.9),2.1,51+2*i,1.72,0x738781)
    }
  }
}

export function submerged(kit: Kit) {
  for (let s=566; s<=804; s+=47) {
    mouth(kit,s,1)
    if(s!==660) mouth(kit,s+5,-1)
  }
  viaduct(kit,602,23)
  viaduct(kit,764,24,-1)
  for(let i=0;i<4;i++){
    const s=809+i*21
    const {x,y}=routeAt(s)
    for(const sign of [-1,1]) kit.stone.box(x+sign*11,y-20,-s,8,72,8,0x7e8682)
    if(i<3) kit.stone.box(x,y+14,-s,32,3.6,7,0x6c7676)
  }
}

export function skyline(kit: Kit) {
  const {stone} = kit
  const rand=randomSequence(908)
  for(let s=894;s<1470;s+=28) {
    const {x,y} = routeAt(s)
    const side=s%3===0?1:-1
    const r=26+rand()*96
    const h=y+rand()**2*104
    stone.box(x+side*r,h-118,-s,12+rand()*18,236,16,0x767d7b,12)
    stone.box(x-side*(76+rand()*99),h-97,-s+6,30,194,16,0x7b827f,12)
  }
  stone.box(-24,-7,-924,14,261,64,0x565e5e,17)
  stone.box(38,4,-949,18,143,31,0x7d8181,12)
  for(let s=1005;s<1060;s+=17) {
    const {x,y}=routeAt(s)
    const h=17-(s-1005)*.11
    for(const sign of [-1,1]) {
      stone.box(x+sign*10.5,y+h-65,-s,7,130,9,0x9c9c89)
      stone.box(x+sign*10.5,y+h-9,-s,7.15,.62,9.2,0xa9a48e)
    }
    stone.box(x,y+h,-s,28,4,9,0xb0a994)
  }
  viaduct(kit,1120,25,-1)
  for(let i=0;i<12;i++){
    const s=1204+i*17
    const {x,y}=routeAt(s)
    stone.box(x-23-i*1.9,y-56,-s,12,111+rand()*44,13,0x7c8175,13)
    stone.box(x-36,y-14,-s,68,4,4,0x89887a)
  }
  viaduct(kit,1250,15,1)
  for(let i=0;i<14;i++){
    const z=-1337-i*18
    stone.box(0,-8,z,9,6,18,0x858778)
    stone.box(0,-68,z,6,120,7,0x818478)
  }
}
