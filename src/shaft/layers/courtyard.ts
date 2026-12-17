import type { LineGeometry } from './transmissionTower.ts'
import type { Kit } from '../architecture'
import { liftDrum } from './liftDrum.ts'
import { homeX, spineZ, starterHeight } from '../starter.ts'
import { islandDeck } from './islandDeck.ts'
import { islandLandmarks } from './islandLandmarks.ts'
import { islandBackdrop } from './islandBackdrop.ts'
import { islandServiceyard } from './islandServiceyard.ts'
import { serviceDescent } from './serviceDescent.ts'

export function courtyard(kit: Kit, line?:LineGeometry) {
  const {stone,metal}=kit
  const block=stone.box.bind(stone)
  islandDeck(kit)
  block(homeX,-31,1,6.6,61,6.2,0x59645f,6)
  block(homeX+1,-72,1.3,4.5,31,4.1,0x4e5e58,6)
  for(const s of [-1,1]) {
    block(homeX+s*4.4,-3.1,-.8,4.8,3.2,13.8,0x63736a)
    stone.box(homeX+s*5.7,-9,2,2.1,13,6.4,0x54675b,5)
    metal.beam([homeX+s*8.6,-1.7,-5.7],[homeX+s*3.1,-10,-1.1],.26,0x3e5149)
  }

  // Перекрёсток читается по швам и редким утопленным светильникам, не по интерфейсу.
  for(let x=-18;x<=27;x+=2.8) {
    metal.box(x,.006,spineZ-2.45,.52,.021,.12,0xb7bba2)
    if(Math.round((x+18)/2.8)%3===0) block(x,-13,spineZ,1.9,25,3.1,0x5c6760)
  }
  for(const z of [-6,-8,-10,-14,-19,-21]) {
    const x=z>-16 ? homeX : 0
    metal.box(x+1.6,starterHeight(x,z)+.02,z,.105,.028,.58,0xb5bc9b)
  }
  // Низкие фонари обозначают поворот влево, не перекрывая саму развилку.
  for(const x of [22.8,17,10.5,4]) {
    metal.box(x,.23,spineZ-2.68,.22,.46,.24,0x46534a)
    metal.box(x,.49,spineZ-2.63,.18,.082,.14,0xffc694)
  }

  liftDrum(kit)
  islandBackdrop(kit,line)
  serviceDescent(kit)

  islandLandmarks(kit)
  islandServiceyard(kit)
}
