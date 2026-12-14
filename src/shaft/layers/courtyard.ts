import type { Kit } from '../architecture'
import { cabin } from '../home.ts'
import { randomSequence } from '../random.ts'
import { courtyardPier, spring } from '../route.ts'

export function courtyard({stone, metal, stencil, red}: Kit) {
  const rand = randomSequence(383)
  const block = stone.box.bind(stone)
  // Двор с мелким бассейном и утопленным в стену порталом.
  block(0,-1.23,1,16,1.3,25,0x636347,5)
  block(0,-.51,(9+cabin.deck)/2,15,1,9-cabin.deck,0x75796a,5)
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
  block(courtyardPier.x,7,courtyardPier.z,courtyardPier.width,19,courtyardPier.depth,0x3f4339)
  block(0,6.9,9.7,21,19,2,0x555648)
  block(0,11.3,-4.5,15,1.6,1.3,0x737765)
  block(0,12.4,2,15,1.8,3,0x7d7a68)
  for (let k=0;k<6;k++) block(4+k*.55,5.82,-11.94,.07,11.8,.22,0x55584c)
  stencil.quad([-.66,5.34,-11.1],[.66,5.34,-11.1],[.66,6.66,-11.1],[-.66,6.66,-11.1],0xf4ecd1)
  metal.box(3.43,2.69,-11.09,.12,4.96,.07,0xf56b27)
  metal.box(0,5.15,-11.42,1.92,.17,.18,0x121412)
  metal.box(0,5.11,-11.29,1.62,.083,.086,0xff6532)
  red.push([0,5.1,-11.2])
  // Водосброс во дворе повторяет силуэт больших шлюзов в шахте.
  const { x, z, lip } = spring
  block(x,lip-.75,z,2.7,1.44,1.45,0x787c67,3)
  block(x,lip+.08,z-.17,1.42,.3,1.04,0x242a24,3)
  block(x,lip+.38,z,2.7,.3,1.54,0x979780,3)
  block(x,lip-.09,z+.36,1.65,.16,.9,0x474b41,3)
  for (const sign of [-1,1]) block(x+sign*1.02,lip+.09,z,.66,.28,1.54,0x6a6e5f,3)
}
