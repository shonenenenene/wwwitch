import type { Assembly, XYZ } from './parts.ts'
import { drum, iron, wire, wood } from './parts.ts'
import { repairShedSite as shed, shedFront } from '../../src/shaft/repairYard.ts'
import { regions } from '../../src/shaft/cabin/regions.ts'
import { print } from '../../src/shaft/layers/garagePrints.ts'

// Короткая рабочая куртка из плотной парусины, по образцу Carhartt Detroit J01.
// Отдельный воротник, латунная молния, прорезные карманы и тканая нагрудная бирка.
export function detroit({metal:m,photos,posters}:Assembly){
  const x=shed.x+1.691,z=shedFront-.218
  const duck=0xaf7342, worn=0xc58a4d, cord=0x513527, brass=0xc5a160, seam=0x845431
  const b=m.box.bind(m)
  b(x,1.871,z+.029,.047,.118,.217,iron)
  wire(m,[[x-.215,1.68,z],[x,1.807,z],[x+.215,1.68,z]],.014,wood)
  m.cable([[x,1.786,z],[x,1.852,z-.01],[x-.03,1.884,z],[x-.022,1.915,z],[x,1.92,z],[x+.025,1.903,z]],.005,iron)
  m.plate(x,0,z,.113,duck,[[-.229,1.697],[-.086,1.768],[.078,1.772],[.229,1.698],[.204,1.473],
    [.187,1.292],[.208,1.063],[.078,1.04],[-.179,1.055],[-.205,1.067],[-.187,1.316],[-.195,1.487]])
  const front=z-.059
  for(const s of [-1,1]){
    const outline=(xy:number[][])=>xy.map(([dx,h])=>[s*dx,h])
    const offset=s===1 ? 0 : .034
    // Свободные рукава на разной высоте, с заломами на локте.
    m.plate(x,offset,z-.014,.109,s>0 ? 0xa26232 : 0xb57541,outline([
      [.18,1.614],[.212,1.689-offset],[.274,1.665-offset],[.292,1.587],[.28,1.425],
      [.291,1.371],[.283,1.364],[.304,1.296],[.29,1.284],[.302,1.199],
      [.288,1.107],[.204,1.099],[.195,1.235],[.209,1.388],[.193,1.504]]))
    const cuff=x+s*.245
    b(cuff,1.097+offset,z-.018,.099,.071,.118,seam)
    b(cuff,1.103+offset,z-.079,.094,.049,.008,duck)
    drum(m,2,cuff+s*.024,1.1+offset,z-.084,.009,.006,cord,brass)
    const p=(u:number,h:number,d=.071):XYZ=>[x+s*u,h+offset,z-d]
    m.beam(p(.229,1.62),p(.248,1.136),.004,worn)
    for(const dy of [1.29,1.359,1.416]){
      m.beam(p(.214,dy),p(.276,dy+.021),.006,seam)
      m.beam(p(.214,dy+.009),p(.264,dy+.024),.003,worn)
    }
    const l=s<0 ? .102 : .1
    photos.patch([x+s*l,1.366,front],[-.175,0,0],[0,.526,0],regions.linen,s<0 ? 0xe4a769 : 0xd19252)
    // Наклонный вход в карман и двойной шов вдоль него.
    for(const da of [0,.013,.024]){
      m.beam([x+s*(.074+da),1.186,front-.007],[x+s*(.146+da),1.336,front-.007],
        da===.013 ? .008 : .004,da===.013 ? cord : worn)
    }
    m.plate(x,0,z-.075,.029,cord,outline([[0,1.694],[.022,1.601],[.145,1.67],[.102,1.764],[.074,1.788],[.005,1.737]]))
    m.beam([x+s*.022,1.614,z-.091],[x+s*.131,1.673,z-.091],.004,0x856041)
    m.beam([x+s*.046,1.714,z-.091],[x+s*.083,1.765,z-.091],.003,0x73503a)
    b(x+s*.014,1.359,front-.006,.008,.592,.006,worn)
    b(x+s*.174,1.094,front-.005,.048,.036,.009,seam)
    drum(m,2,x+s*.163,1.094,front-.011,.006,.003,iron,brass)
  }
  b(x,1.078,front,.389,.038,.007,duck)
  for(const s of [-1,1])b(x+s*.101,1.063,front-.005,.181,.005,.006,worn)
  b(x,1.337,front-.004,.018,.561,.008,cord)
  b(x,1.337,front-.01,.007,.559,.005,brass)
  b(x,1.553,front-.015,.017,.024,.009,brass)
  b(x-.004,1.525,front-.021,.011,.036,.004,iron)
  b(x-.106,1.552,front-.006,.14,.026,.008,seam)
  b(x-.106,1.552,front-.011,.13,.008,.006,brass)
  b(x-.048,1.541,front-.016,.008,.027,.005,iron)
  posters.patch([x-.124,1.492,front-.007],[-.069,0,0],[0,.069,0],print.carhartt)
}
