import type { Kit } from '../architecture'
import type { Batch, XYZ } from '../batch'
import { randomSequence } from '../random.ts'
import { pondLevel, spring } from '../route.ts'

function lilies(leaves: Batch, x: number, z: number, size: number, bloom: boolean) {
  const y = pondLevel + .017
  const edge = (angle: number): XYZ => [x + Math.cos(angle)*size, y, z + Math.sin(angle)*size*.93]
  for (let i=0; i<10; i++) {
    const a = i * .58 + x
    leaves.quad([x,y+.01,z], edge(a+.58), edge(a+.29), edge(a), i%3 ? 0x63833c : 0x758c47)
    if (!bloom) continue
    const u = Math.cos(a)*size*.56, v = Math.sin(a)*size*.56
    leaves.quad([x,y+.04,z], [x+u*.44-v*.27,y+.085,z+v*.44+u*.27],
      [x+u,y+.14+i%3*.02,z+v], [x+u*.44+v*.27,y+.085,z+v*.44-u*.27], 0xfff8dd)
  }
  if (bloom) leaves.box(x,y+.10,z,.073,.065,.073,0xffac29)
}

export function gardenPatch(leaves: Batch, x: number, y: number, z: number, r: number, seed: number) {
  const rand = randomSequence(seed)
  for (let i = 0; i < 80*r; i++) {
    const a = i*2.4, d = Math.sqrt(rand())*r
    const px=x+d*Math.cos(a), pz=z+d*Math.sin(a)*.75
    const height=.14+rand()**2*.57
    const green = [0x445034,0x809143,0x626e2a,0x99a453,0x323d27][i%5]
    for (let j = 0; j < 3; j++) {
      const t = a+j*2.09, u=Math.cos(t), v=Math.sin(t)
      const w = .014+rand()*.035
      leaves.quad([px-v*w,y,pz+u*w],[px+v*w,y,pz-u*w],
        [px+u*.14,y+height*.72,pz+v*.14],[px+u*.24,y+height,pz+v*.24],green)
    }
    if (i%6) continue
    const h = height+.18+rand()*.32
    leaves.beam([px,y,pz],[px+.08,y+h,pz],.009,0x718237)
    const col = i%18 ? 0xfffce4 : 0xff6430
    const size = .05+rand()*.065
    for (let j = 0; j < 5; j++) {
      const t = a + j*Math.PI*.4, u=Math.cos(t)*size,v=Math.sin(t)*size
      const ax=px+.08, ay=y+h
      leaves.quad([ax,ay,pz],[ax+u*.68+v*.47,ay+.03,pz+v*.68-u*.47],
        [ax+u,ay+.055+u*.43,pz+v],[ax+u*.68-v*.47,ay+.03,pz+v*.68+u*.47],col)
    }
    leaves.box(px+.08,y+h+.038,pz,.055,.05,.055,0xffbc2c)
  }
}

export function courtyard({stone, metal, foliage, stencil, red}: Kit) {
  const rand = randomSequence(383)
  const block = stone.box.bind(stone)
  // Двор с мелким бассейном и утопленным в стену порталом.
  block(0,-1.23,1,16,1.3,25,0x636347,5)
  block(0,-.52,5.25,15,1,7.5,0x75796a,5)
  for (let i=0;i<8;i++) {
    const z=1-i*1.72
    block(0,-.33,z,2.95,.66,1.69,0xb3af94,4)
    for (const sign of [-1,1]) block(sign*1.56,-.26,z,.16,.56,1.68,0x89887a,4)
  }
  block(0,-.74,-17,5,1.47,10,0x8c8d7e,5)
  for (const sign of [-1,1]) {
    block(sign*9,13,0,3,44,26,sign===1?0x77796a:0x43453b)
    block(sign*5.7,7,-16,6.4,16,8,0x999780,7)
    block(sign*7.4,2,-17,1.3,40,9,0x656457)
    block(sign*3,3,-11.68,1,8,1,0x838470,4)
    metal.box(sign*2.4,2.1,-13.7,.07,4.2,.22,0xff9f3c)
    metal.box(sign*2.49,2.1,-13.7,.09,4.5,.4,0x493e32)
    for (let i=0;i<5;i++) {
      block(sign*7.25,5,8-i*4.8,.75,18+rand()*12,.88,0x6a6b5b)
      block(sign*6.86,-.56,-8+i*4,1.42,1.26,4,0x535643)
    }
  }
  block(0,7.8,-16,5.1,5,8,0x777965)
  block(0,6,-11.66,7,1.5,1.05,0xa8a792,6)
  block(-3.9,10,-10,2.6,25,2.8,0x5c6356)
  block(-5.65,7,-4,3.5,19,3.2,0x3f4339)
  block(0,6.9,9.7,21,19,2,0x555648)
  block(0,11.3,-4.5,15,1.6,1.3,0x737765)
  block(0,12.4,2,15,1.8,3,0x7d7a68)
  block(-5,17,-29,5.5,39,7,0x686b5c)
  block(11,28,-27,9,60,11,0x87887c)
  block(1,28,-41,10,48,8,0xaaa593)
  for (let k=0;k<6;k++) block(4+k*.55,5.82,-11.94,.07,11.8,.22,0x55584c)
  stencil.quad([3.62,2.38,-11.62],[6.17,2.38,-11.62],[6.17,5.52,-11.62],[3.62,5.52,-11.62],0xf4ecd1)
  metal.box(3.43,2.69,-11.09,.12,4.96,.07,0xf56b27)
  metal.box(0,5.15,-11.42,1.92,.17,.18,0x121412)
  metal.box(0,5.11,-11.29,1.62,.083,.086,0xff6532)
  red.push([0,5.1,-11.2])
  // Водосброс в саду повторяет силуэт больших шлюзов в шахте.
  const { x, z, lip } = spring
  block(x,lip-.75,z,2.7,1.44,1.45,0x787c67,3)
  block(x,lip+.08,z-.17,1.42,.3,1.04,0x242a24,3)
  block(x,lip+.38,z,2.7,.3,1.54,0x979780,3)
  block(x,lip-.09,z+.36,1.65,.16,.9,0x474b41,3)
  for (const sign of [-1,1]) block(x+sign*1.02,lip+.09,z,.66,.28,1.54,0x6a6e5f,3)
  gardenPatch(foliage,5.64,.02,-8.42,.59,213)
  gardenPatch(foliage,5.88,.02,-6.14,.55,312)
  lilies(foliage,2.8,-5.27,.28,true)
  lilies(foliage,3.15,-5.6,.19,false)
  lilies(foliage,2.89,-4.76,.18,false)
  lilies(foliage,2.16,-3.42,.21,false)
  lilies(foliage,4.91,-3.31,.27,true)
  lilies(foliage,5.1,-3.84,.22,false)
  for (const sign of [-1,1]) {
    for(let i=0;i<7;i++){
      const cx=sign*(3+rand()*2.9), cz=.4-i*1.8
      const h=rand()*.21
      if (sign > 0 && i < 6) continue
      block(cx,h-.45,cz,1.85,.88,1.7,0x596040,4)
      gardenPatch(foliage,cx,h,cz,.95,432+i*37+sign)
    }
    for (let i=0;i<4;i++) {
      if (sign === 1 && (i === 1 || i === 2)) continue
      gardenPatch(foliage,sign*2.5,.015,1-i*3.1,.68,i*56+sign)
    }
  }

  function leaves(x:number,y:number,z:number,r:number,count:number) {
    for(let k=0;k<count;k++){
      const a=rand()*6.28, d=Math.sqrt(rand())*r, size=.07+rand()*.23
      const u=x+Math.sin(a)*d,v=y+rand()*.58*r,w=z+Math.cos(a)*d
      const c=[0x4f6330,0x354223,0x829642,0x91a146,0x536e31][k%5]
      const dy = (rand()-.5)*size*1.9
      foliage.quad([u-size,v+dy,w],[u,v+size,w+size],[u+size,v-dy,w],[u,v-size*.47,w-size],c)
    }
  }
  function vine(x:number,y:number,z:number,length:number){
    let p:XYZ=[x,y,z]
    for(let k=0;k<length;k+=.2){
      const n:XYZ=[p[0]+(rand()-.5)*.11,p[1]-.2,p[2]+(rand()-.5)*.11]
      foliage.beam(p,n,.017,0x454825)
      leaves(...n,.12,3)
      p=n
    }
  }
  for(let i=0;i<68;i++){
    const x=rand()*14-7
    const length = x>3 && x<6.4 ? 1.65 : Math.abs(x)<2 ? 1.8 : 5.2
    vine(x,Math.abs(x)<3.5?6.75:7,-11,.26+rand()**3*length)
    if(i%2) vine(6.89,8,rand()*14-11,rand()*6)
  }
  function branch(a:XYZ,b:XYZ,r:number,level:number) {
    foliage.beam(a,b,r,0x3e3924)
    if(level===0) {
      leaves(...b,.72,62)
      return
    }
    for(let i=0;i<3;i++){
      const angle=i*2.09+rand()*2
      const d=(.25+rand()*.48)*level
      const p:XYZ=[b[0]+Math.cos(angle)*d,b[1]+rand()*1.08,b[2]+Math.sin(angle)*d]
      branch(b,p,r*.57,level-1)
    }
  }
  branch([5.7,0,-5],[5.3,4.15,-5.7],.33,4)
  branch([-5,0,-8],[-4.9,2.55,-7.2],.32,3)
}
