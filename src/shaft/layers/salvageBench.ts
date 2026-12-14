import type { Kit } from '../architecture'
import type { XYZ } from '../batch'
import { yardProps } from '../repairYard.ts'

const iron = 0x384641, steel = 0x667772, oxide = 0x93654a, ochre = 0xc19d58

export function salvageBench({ stone, metal }: Kit) {
  const [x,z,w,d] = yardProps.seat
  const rear = z-d/2+.073, front = z+d/2-.04
  const left = x-w/2+.39, right = x+w/2-.435
  const box = metal.box.bind(metal)

  // Two ends sawn off different concrete ribs. Profiles run CCW facing the tree.
  function rib(cx: number, profile: [number,number][]) {
    const face = (depth: number) => profile.map(([dx,y]): XYZ => [cx+dx,y,depth])
    const a = face(front-.05), b = face(rear+.064)
    for (const i of [1,3]) {
      stone.quad(a[0],a[i],a[i+1],a[i+2],0x928e7d,.48,.42)
      stone.quad(b[0],b[i+2],b[i+1],b[i],0x797b70,.48,.42)
    }
    const shades = [0x424e48,0x646960,0x918c78,0xb7b29b,0x858272,0x747b6d]
    for (let i=0;i<profile.length;i++) {
      const j = (i+1)%profile.length
      stone.quad(a[i],b[i],b[j],a[j],shades[i],.67,.27)
    }
  }
  rib(left, [[-.23,0],[.15,0],[.21,.08],[.21,.345],[-.08,.345],[-.23,.17]])
  rib(right,[[-.18,0],[.11,0],[.24,.15],[.24,.345],[-.14,.345],[-.18,.27]])
  for (const dz of [-.08,.18]) {
    metal.beam([left-.12,.274,z+dz],[left-.315,.225,z+dz+.023],.018,oxide)
    metal.beam([right+.13,.118,z+dz],[right+.32,.082,z+dz-.04],.017,oxide)
  }

  // Cut catwalk slats sit on two channels. One was replaced with bare stock.
  const start = rear+.138, pitch = (front-.02-start)/7
  for (const cx of [left,right]) {
    box(cx,.393,z+.048,.155,.096,d-.176,iron)
    box(cx,.428,z+.048,.21,.023,d-.16,steel)
    for (const i of [0,6]) box(cx,.499,start+(i+.5)*pitch,.038,.015,.038,0x574c3d)
  }
  for (let i=0;i<7;i++) {
    box(x,.467,start+(i+.5)*pitch,w-.1,.054,pitch-.016,i===4 ? 0x92836a : 0x758175)
  }
  for (const side of [-1,1]) box(x+side*(w/2-.026),.457,z+.075,.052,.072,front-start,iron)
  box(x,.415,front-.036,w-.09,.06,.052,0x56645d)

  // Salvaged guardrail, leaning away from the sitter. A brace repairs the short end.
  for (const cx of [left,right]) {
    metal.beam([cx,.373,rear+.153],[cx,.993,rear],.055,cx===left ? iron : oxide)
    box(cx,.5,rear+.108,.136,.145,.09,steel)
    box(cx,.956,rear+.035,.131,.146,.139,iron)
    for (const side of [-1,1]) box(cx,.953,rear+.035+side*.074,.047,.047,.024,0xb3a67e)
  }
  metal.beam([right,.56,rear+.101],[right-.39,.914,rear+.025],.033,iron)
  box(x-.034,.717,rear+.121,w-.224,.091,.065,steel)
  box(x,.945,rear+.054,w-.086,.125,.076,0x485650)
  box(x,.998,rear+.054,w-.062,.031,.087,steel)
  // Remnants of diagonal safety paint on both faces of the original top rail.
  for (const offset of [-.66,-.48,-.3]) {
    const u = x+offset, a = rear+.094, b = rear+.014
    metal.quad([u,.89,a],[u+.09,.89,a],[u+.16,.98,a],[u+.07,.98,a],ochre)
    metal.quad([u,.89,b],[u+.07,.98,b],[u+.16,.98,b],[u+.09,.89,b],ochre)
  }
}
