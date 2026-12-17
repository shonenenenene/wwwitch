import type { Kit } from '../architecture'
import type { Batch, XYZ } from '../batch'

type AssemblyKit = Pick<Kit, 'stone' | 'metal'>
const chalk = 0xa9a8a4, concrete = 0x92918e, cool = 0x7f7e7b, sunken = 0x62615e
const point = (x: number, y: number, s: number): XYZ => [x, y, -s]

// The assembly chamber is a hollow shell. Varying the last rings' heights cuts the
// mouth obliquely; a darker return skin and lit stone lip keep it legible from below.
function chamber(stone: Batch) {
  const x = 70, s = 954, segments = 36
  // [elevation, radius, amplitude of oblique cut]
  const rings = [
    [-7.4, 13.6, 0], [-4.3, 13.0, 0], [1.4, 11.6, 0], [8, 10.1, 0],
    [16, 9.35, 0], [23, 9.6, .95], [29.5, 10.65, 3.6], [36.1, 12.2, 6.8],
    [38.5, 12.9, 8.1], [39.2, 13.0, 8.1],
  ] as const
  const p = (a: number, ring: number, inset = 0): XYZ => {
    const [y, r, slope] = rings[ring]
    return point(x + (r - inset) * Math.cos(a), y + slope * Math.cos(a + .66), s - (r - inset) * Math.sin(a))
  }
  const shade = (a: number, j: number) => {
    // Broad baked light planes, continuous across the circumferential seam.
    const k = .74 + Math.cos(a - 2.45) * .17 + j / rings.length * .055
    return (Math.round(169*k)<<16) | (Math.round(168*k)<<8) | Math.round(164*k)
  }
  const top = rings.length - 1
  for (let i=0; i<segments; i++) {
    const a=2*Math.PI*i/segments, b=2*Math.PI*(i+1)/segments
    for (let j=0; j<top; j++) {
      const [y,r] = rings[j], [next] = rings[j+1]
      stone.quad(p(a,j),p(a,j+1),p(b,j+1),p(b,j),
        [shade(a,j),shade(a,j+1),shade(b,j+1),shade(b,j)],(next-y)/5,r*(b-a)/5)
    }
    const inner = (ang: number, lower: boolean) => lower ? p(ang,5,1.05) : p(ang,top,1.05)
    stone.quad(p(a,top),inner(a,false),inner(b,false),p(b,top),chalk,.25,.58)
    stone.quad(inner(a,false),inner(a,true),inner(b,true),inner(b,false),[cool,sunken,sunken,cool],3,.55)
  }
}

function councilLantern(stone: Batch) {
  const corners=[point(69,-6.8,969),point(93,-6.8,969),point(93,-6.8,986),point(69,-6.8,986)]
  // An asymmetric pyramidal roof beside the curved chamber. The raised north-light
  // blade shades a real narrow opening, instead of a generic solid pyramid point.
  const crown=[point(85.3,14.4,976),point(87.2,14.4,976),point(87.2,14.4,978),point(85.3,14.4,978)]
  const shades=[concrete,cool,cool,chalk]
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    stone.quad(corners[i],corners[j],crown[j],crown[i],shades[i],3.7,4.1)
  }
  for(const x of [85.45,87.05]) stone.box(x,14.83,-977,.3,.86,1.5,cool)
  stone.box(86.25,15.55,-977,2.45,.58,2.5,concrete)
  stone.box(86.25,14.8,-977.78,1.3,.85,.23,sunken)
  // Low maintenance gantry crosses the real gap between chamber and council room.
  stone.box(74.3,-4.2,-967.8,2.05,.72,9.3,cool)
}

function portico(stone: Batch) {
  // Eight deep blade piers, seven openings: a common sill and a single continuous
  // sickle-section rain canopy. Its tips rise toward the sky, the soffit stays dark.
  for(let i=0;i<8;i++){
    const s=934+i*7.42
    stone.box(46,-22.25,-s,6.65,28.5,.98,concrete,5)
    stone.box(45.65,-9.17,-s,7.35,2.36,1.2,cool,5)
  }
  const e0=930.7, e1=989.3
  const profile=[
    [35.3,-.25],[36.2,-3.15],[37.75,-5.75],[40,-7.77],[43,-8.77],
    [46.4,-9.14],[50.3,-8.93],[53.9,-8.12],[56.6,-7.08],
  ] as const
  const face=(j:number,s:number,under=false) => {
    const [x,y]=profile[j]
    return point(x+(under && j===0 ? .43 : 0),y-(under ? 1.06 : 0),s)
  }
  for(let i=0;i<profile.length-1;i++){
    const a=face(i,e0),b=face(i+1,e0),c=face(i+1,e1),d=face(i,e1)
    stone.quad(a,b,c,d,concrete,.8,9)
    stone.quad(face(i,e1,true),face(i+1,e1,true),face(i+1,e0,true),face(i,e0,true),
      [cool,sunken,sunken,cool],.8,9)
    for(const s of [e0,e1]){
      const quad:[XYZ,XYZ,XYZ,XYZ]=[face(i,s),face(i,s,true),face(i+1,s,true),face(i+1,s)]
      if(s===e1)quad.reverse()
      stone.quad(...quad,concrete,.84,.21)
    }
  }
  const last=profile.length-1
  stone.quad(face(0,e0),face(0,e1),face(0,e1,true),face(0,e0,true),chalk,11,.2)
  stone.quad(face(last,e0,true),face(last,e1,true),face(last,e1),face(last,e0),cool,11,.2)

  // Three slightly staggered leaves cut into the same stone relief, no enamel sheets.
  for(const [s,y,h,w,depth] of [
    [956.8,-28.3,11.4,2.76,.50], [959.82,-27.65,12.7,2.91,.73],
    [962.94,-28.54,10.92,2.88,.59],
  ]) stone.box(55.94-depth*.5,y,-s,depth,h,w,cool,5)
}

function plaza(stone: Batch) {
  const x0=24,x1=102,s0=925,s1=993,base=-39.05,ground=-38
  const rimX=25.3, farX=34.55, rimS=937.35, farS=983.6
  const slab=(a:number,b:number,c:number,d:number,top:number,tint:number)=>{
    stone.box((a+b)/2,(top+base)/2,-(c+d)/2,b-a,top-base,d-c,tint,6)
  }
  stone.box((x0+x1)/2,base-2.625,-(s0+s1)/2,x1-x0,5.25,s1-s0,cool,7)
  // Surround the dry basin with four abutting slabs. There are no two top faces
  // on the same plane: the bed is a physically recessed, matte, single surface.
  slab(x0,rimX,s0,s1,ground,concrete)
  slab(farX,x1,s0,s1,ground,concrete)
  slab(rimX,farX,s0,rimS,ground,concrete)
  slab(rimX,farX,farS,s1,ground,concrete)
  slab(rimX,farX,rimS,farS,-38.74,cool)
  for(let t=0;t<3;t++){
    const left=35.7+t*.85, right=t===2 ? 57 : left+.85
    const top=-37.455+t*.36, bottom=ground
    stone.box((left+right)/2,(top+bottom)/2,-960,right-left,top-bottom,58.4-t*.48,concrete,5)
  }
}

// Reinterpretation, not a scale replica: the plaza elevation matches the existing
// promenade. Westward-facing portico; no extra lights, textures, animation or colliders.
export function finalAssembly({stone}: AssemblyKit) {
  plaza(stone)
  // Closed administrative block behind the open stoa, with a square-section
  // brise-soleil on the second face (seen first as the player comes up the stairs).
  stone.box(77.8,-21.96,-959.4,43.6,29.3,55.8,cool,6)
  stone.box(77.8,-7.05,-959.4,44.5,.85,57.1,concrete,5)
  // The cast crosspieces terminate at the adjacent pier. Their fronts no longer
  // overlap the verticals across a fraction of a depth-buffer step.
  for(let col=0;col<=7;col++)stone.box(57.55+col*5.7,-21.95,-930.41,.63,28.3,2.28,concrete,4.8)
  for(let col=0;col<7;col++){
    const x=57.55+(col+.5)*5.7
    for(let row=0;row<=5;row++){
      stone.box(x,-36.03+row*5.54,-930.41,5.07,.65,2.28,concrete,4.8)
    }
  }
  for(const s of [936.25,947.25,970.75,981.75]){
    stone.box(55.9,-22.8,-s,.39,18.3,5.4,sunken,5)
    stone.box(55.65,-13.5,-s,.71,.42,5.8,cool)
  }
  portico(stone)
  chamber(stone)
  councilLantern(stone)
}
