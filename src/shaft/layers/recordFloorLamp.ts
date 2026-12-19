import type { Batch, XYZ } from '../batch.ts'
import { drum, wire } from './machinery.ts'

// Shed-local. The stool sits at (1.446,-1.51); the right-hand record desk ends at z=-1.245.
export const recordCorner={x:1.761,z:-1.768,radius:.191,footRadius:.126,bulbY:1.147} as const

// A small salvaged reading lamp: weighted foot, pull-chain, ceramic lampholder and lined shade.
// No new mesh, texture, point light or shadow pass: it joins the workshop's two batches.
export function addRecordFloorLamp(frame:Batch, diffuser:Batch){
  const {x,z,footRadius,bulbY}=recordCorner
  const brass=0x9a7954, dark=0x393e3d, rim=0x625140
  drum(frame,1,x,.053,z,footRadius,.037,0x535950,dark)
  drum(frame,1,x,.079,z,.103,.015,0x777569,0x676758)
  drum(frame,1,x,.098,z,.049,.068,0x686a5e,brass)
  frame.beam([x,.129,z],[x,1.076,z],.019,0x797665)
  drum(frame,1,x,.839,z,.029,.045,brass)
  const n=14
  const ring=(i:number,r:number,y:number):XYZ=>{
    const a=2*Math.PI*i/n
    return [x+r*Math.sin(a),y,z+r*Math.cos(a)]
  }
  const shell=(m:Batch,i:number,j:number,r:number,y:number,s:number,h:number,tint:number,inner=false)=>{
    const a=ring(i,r,y), b=ring(j,r,y), c=ring(j,s,h), d=ring(i,s,h)
    if(inner)m.quad(b,a,d,c,tint)
    else m.quad(a,b,c,d,tint)
  }
  for(let i=0;i<n;i++){
    const j=i+1
    // Each sewn panel has a narrow raised seam and illumination through the same textile.
    const bottom=i%2===0 ? 0xf6be74 : 0xfcc67b, top=i%2===0 ? 0xbd763e : 0xcb8247
    diffuser.quad(ring(i+.026,.188,1.061),ring(j-.026,.188,1.061),
      ring(j-.026,.117,1.302),ring(i+.026,.117,1.302),[bottom,bottom,top,top])
    const seamBottom=0xe6b579, seamTop=0xba784b
    diffuser.quad(ring(i-.026,.188,1.061),ring(i+.026,.188,1.061),
      ring(i+.026,.117,1.302),ring(i-.026,.117,1.302),[seamBottom,seamBottom,seamTop,seamTop])
    // The lining really faces into the shade. From above it remains cloth, not an open cut-out.
    diffuser.quad(ring(j,.181,1.057),ring(i,.181,1.057),
      ring(i,.110,1.305),ring(j,.110,1.305),[0xe9b881,0xe9b881,0xc3a17c,0xc3a17c])
    // Folded hems close the gap between the outside fabric and the inner liner on both ends.
    shell(frame,i,j,.190,1.051,.188,1.061,rim)
    shell(frame,i,j,.181,1.057,.190,1.051,0x4e4236)
    shell(frame,i,j,.188,1.061,.181,1.057,rim,true)
    shell(frame,i,j,.117,1.302,.119,1.311,brass)
    shell(frame,i,j,.119,1.311,.110,1.305,0x957851)
    shell(frame,i,j,.110,1.305,.117,1.302,rim,true)

    // Ferrule and ceramic socket sleeve: the stem, cradle and bulb are separate parts.
    shell(frame,i,j,.020,1.042,.030,1.061,brass)
    shell(frame,i,j,.030,1.061,.030,1.077,0x73684e)
    shell(frame,i,j,.030,1.077,.018,1.086,dark)
    shell(frame,i,j,.022,1.084,.022,1.117,0xc8b591)
    shell(frame,i,j,.023,1.117,.028,1.125,brass)

    // The frosted bulb connects to the socket, neck first; the top is sealed.
    shell(diffuser,i,j,.015,1.121,.032,bulbY+.005,0xffd797)
    shell(diffuser,i,j,.032,bulbY+.005,.022,bulbY+.037,0xffe2b2)
    shell(diffuser,i,j,.022,bulbY+.037,0,bulbY+.045,0xffe6bc)
  }
  // Two bowed harp legs hold a spider above the bulb, rather than rods glued into the bulb.
  for(const s of [-1,1]){
    wire(frame,[[x+s*.021,1.071,z],[x+s*.052,1.137,z],
      [x+s*.062,1.235,z],[x+s*.036,1.288,z],[x,1.303,z]],.0048,brass)
  }
  for(const i of [1,6,10])frame.beam([x,1.303,z],ring(i,.113,1.302),.0042,0xa88e66)
  drum(frame,1,x,1.308,z,.016,.018,0xa58b68,0x9a805c)
  // Pull cord and a small insulated knob emerge from the socket collar, not the bulb.
  wire(frame,[[x-.020,1.091,z],[x-.050,1.045,z-.025],[x-.060,.967,z-.030]],.0033,brass)
  frame.box(x-.060,.956,z-.030,.012,.021,.012,brass)
  // Flex stays against the skirting, beyond the stool and outside the opening.
  wire(frame,[[x+.08,.066,z],[1.91,.042,-1.858],[1.981,.042,-1.969],[1.963,.056,-2.044],[1.963,.207,-2.045]],.007,dark)
  frame.box(1.963,.230,-2.051,.065,.080,.025,0x64645b)
}
