import type { Kit } from '../architecture'
import type { XYZ } from '../batch.ts'

// A stone reinterpretation of Kyiv's 1971 auditorium. The negative seam is
// cut into one contiguous profile, not a glass strip or a second set of polygons.
// Reference: https://visitkyiv.com/sights-and-landmarks/the-flying-saucer-building/
export function finalSaucer({stone}:Pick<Kit,'stone'|'metal'>){
  const x=66,s=1037,tau=2*Math.PI
  const concrete=0xa9aea2, coping=0xc9c9b5, shade=0x5c6863
  const p=(a:number,r:number,y:number):XYZ=>[x+Math.cos(a)*r,y,-s+Math.sin(a)*r]
  const profile=[
    [6,-25.5,shade],[6.06,-18.95,shade],[6.45,-17.35,0x939588],[9.6,-15.2,0xa7a699],
    [13.7,-13.4,0xa5a89b],[17.7,-11.2,0xafae9d],[19.9,-8.66,0xbbbaab],
    [19.9,-8.11,0x838981],[18.86,-7.76,0x68706a],[18.83,-7.27,0x727975],
    [19.14,-5.24,0x8c9389],[20.26,-4.55,0x9ca49a],
    [20.7,-4.3,coping],[20.72,-3.54,concrete],[20.21,-2.14,concrete],
    [18.5,-.69,concrete],[15.05,.46,0xacae9e],[11.3,1.33,0xa5aa9d],[6.3,2.1,0x969e94],[.03,2.3,shade],
  ] as const
  const tint=(c:number,a:number,y:number)=>{
    const l=.81+.18*Math.cos(a-2.37)+.016*Math.cos(a*11+y*.60)
    return (Math.floor((c>>16)*l)<<16)|(Math.floor(((c>>8)&255)*l)<<8)|Math.floor((c&255)*l)
  }
  for(let i=0;i<64;i++){
    const a= i*tau/64,b=(i+1)*tau/64
    for(let j=0;j<profile.length-1;j++){
      const [r,y,col]=profile[j], [r1,y1]=profile[j+1]
      stone.quad(p(a,r,y),p(a,r1,y1),p(b,r1,y1),p(b,r,y),
        [tint(col,a,y),tint(col,a,y1),tint(col,b,y1),tint(col,b,y)],
        Math.max(r,r1)*tau/64/5.6,Math.hypot(y1-y,r1-r)/5.6)
    }
  }

  // Broad plinth and stepped stone block shoulder. The cylinder actually
  // penetrates the upper footing, with all horizontal faces at distinct levels.
  stone.box(x+3,-49.9,-s,53,35,46,shade,9)
  stone.box(x+2,-31.85,-s,53.8,1.15,46.6,concrete,6)
  stone.box(x+9.3,-29.22,-s-5.7,30.2,4.18,35.6,0x939b8f,6)
  stone.box(x+10,-26.31,-s-5.7,29.9,1.98,33.2,0xa1a79a,6)
  const tread=.41
  for(let j=0;j<9;j++){
    const dx=j*tread
    // Adjacent faces meet edge-to-edge; front risers never occupy the same plane region.
    stone.box(x-14.4+dx,-32.83+dx*.47,-s+9.3,tread,.44,13.8,j%3===0?0xb5b7a5:concrete,3)
  }
}
