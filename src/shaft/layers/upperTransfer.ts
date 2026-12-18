import { archLamps } from './yardPracticals.ts'
import type { Kit } from '../architecture'
import { homeX, spineZ } from '../starter.ts'

export const transferFrames = [
  { x: 27.1, z: -45, half: 6.1, soffit: 13.2, reach: 30, width: 7.8 },
  { x: 26.4, z: -63, half: 5.2, soffit: 20.4, reach: 42, width: 11 },
  { x: 24.7, z: -83, half: 4.3, soffit: 15.6, reach: 52, width: 13 },
] as const

// Precast transfer portals descend well below the deck, framing a district rather than a wall.
export function upperTransfer({ stone, metal, lampGlass=metal }: Pick<Kit, 'stone' | 'metal' | 'lampGlass'>) {
  const patina = 0x778477, pier = 0x637169, soot = 0x4c5d54, oxide = 0x766e5c
  for (const {x,z,half,soffit,reach,width} of transferFrames) {
    for (const side of [-1,1]) {
      const px=x+side*(half+width/2)
      stone.box(px,-27.5,z,width,49,4.4,pier,7.2)
      stone.box(px,soffit/2+3,z,width,soffit+12,4.4,patina,7.2)
      stone.box(x+side*(half+1.15),-22,z+2.6,2.1,65,.82,soot,5)
      stone.box(px+side*.5,-62,z,width+1,36,6.1,soot,9)
      for (const y of [-32,-13,7]) {
        stone.box(px+side*.275,y,z+.84,width+.55,.62,5.25,pier,5)
        metal.box(x+side*(half+1.13),y+.6,z+3.06,1.3,1.18,.18,0x394741)
      }
    }
    stone.box(x,soffit+1.15,z,2*half,2.3,4.4,patina,7.2)
    stone.box(x,soffit+2.6,z-.8,2*(half+width)+1.2,.6,5.5,pier,7.2)
    stone.box(x,soffit-1.25,z,2*half+1.2,.44,3.8,soot,5)
    for (const u of [-.69,0,.69]) {
      metal.box(x+u*half,soffit-1.48,z,.32,.11,1.8,oxide)
    }
    // A perpendicular service wing turns the farther portal into a district, not nested frames alone.
    const inset = x+half+width
    stone.box(inset+reach/2,1,z-6.5,reach,153,13,soot,11)
    stone.box(inset+reach*.56,soffit+6.1,z-11,reach*.88,1.25,8,pier,10)
  }

  // First gate-like threshold: an untended overhead service gantry, clear below at jump height.
  const cz = spineZ + 3.9
  for (const side of [-1,1]) {
    const x = homeX + side*(side<0 ? 4.18 : 4.43)
    stone.box(x,-8.8,cz,1.14,18,1.48,soot,5)
    stone.box(x,2.53,cz,.92,5.1,1.12,pier,4)
    stone.box(x,4.86,cz,1.56,.52,1.62,patina,5)
    metal.box(x,1.93,cz+.568,.59,.79,.07,0x3e4c46)
    for (const y of [1.71,1.83,1.95,2.07]) metal.box(x,y,cz+.61,.48,.034,.05,oxide)
    metal.beam([x,3.88,cz],[x-side*1.35,5.11,cz],.16,soot)
  }
  stone.box(homeX+.13,5.7,cz,9.82,1.04,2.24,patina,4.5)
  stone.box(homeX+.13,6.39,cz-.55,10.2,.34,2.84,pier,6)
  metal.box(homeX+.13,5.1,cz-.73,9.31,.21,.23,soot)
  for (const [x,y,z] of archLamps) {
    metal.box(x,5.09,cz+.5,1.08,.14,.29,soot)
    lampGlass.box(x,y,z,.87,.086,.14,0xffe6ac)
  }

  // A louvred extraction box beyond the rail faces the player across the gap.
  const plantX=38.2, plantZ=-20.8
  stone.box(plantX,-14,plantZ,10.2,15,4.6,soot,6)
  stone.box(plantX,-6.8,plantZ,11.1,1.05,5.5,patina,5)
  for (const dx of [-3.15,0,3.15]) {
    metal.box(plantX+dx,-3.96,plantZ,2.75,4.65,4.5,pier)
    metal.box(plantX+dx,-3.78,plantZ+2.28,2.36,3.46,.17,0x29352f)
    for (let i=0;i<8;i++){
      metal.box(plantX+dx,-5.15+i*.39,plantZ+2.41,2.27,.13,.21,i%4===0 ? oxide : 0x5d6c61)
    }
    metal.box(plantX+dx,-1.62,plantZ,3.05,.16,4.8,patina)
  }
}
