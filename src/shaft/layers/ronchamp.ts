import type { Kit } from '../architecture'
import type { Batch, XYZ } from '../batch'

type Masonry = Pick<Kit, 'stone' | 'metal'>
// Local coordinates: u along the long elevation, h above its terrace, d behind it.
// The perforated elevation faces the player's walk; no new walkable route.
const point = (u: number, h: number, d: number): XYZ => [-33-d, -39.5+h, -954-u]
const clamp = (x: number) => Math.min(1, Math.max(0, x))
const crown = (u: number) => {
  const t = (u+21)/42
  return 10.1 + 1.8*(1-t)**4 + 8.5*t**3
}
const toe = (u: number) => -2.35 + .0105*(u+1.5)**2
const wall = (u: number, h: number, reveal = 0) => point(u,h,toe(u) + .072*h + reveal)
const span = (a: XYZ, b: XYZ) => Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2])
type Tint = number | readonly [number, number, number, number]
function face(batch: Batch, a: XYZ, b: XYZ, c: XYZ, d: XYZ, tint: Tint, tile = 7) {
  batch.quad(a,b,c,d,tint,.5*(span(a,b)+span(c,d))/tile,.5*(span(a,d)+span(b,c))/tile)
}

// Irregular daylight openings, grouped by the masons rather than punched on a lattice.
// [along-wall centre, sill height, width, height]
const lights = [
  [-17.8,2.1,1.3,1.8], [-17.2,6.0,2.4,1.3],
  [-13.7,3.8,2.1,3.7], [-10.9,1.4,1.3,1.8],
  [-9.7,7.3,2.4,1.3], [-7.8,4.0,1.4,1.5],
  [-3.0,3.1,3.0,2.9], [-1.6,7.6,1.2,1.0],
  [1.0,1.3,1.5,2.0], [2.4,6.1,2.6,2.0],
  [5.8,3.1,2.1,2.3], [7.6,7.4,1.4,2.6],
  [9.5,1.5,2.2,1.4], [10.7,5.0,1.4,1.6],
  [12.5,9.0,2.5,2.2], [14.9,2.2,1.5,2.5],
  [16.4,6.4,2.9,3.1], [17.6,11.8,1.35,1.7],
] as const
// The same pale aggregate throughout; depth and exposure, not pigments, set the value.
const plaster = 0xbebebe
const uv = [0,1024,1024,0] as const
const facet = (x:number) => x*0x010101
function elevation({stone,metal}: Masonry) {
  const edges = new Set<number>([-21, 21])
  for (const [u,,w] of lights) { edges.add(u-w/2); edges.add(u+w/2) }
  const cuts = [...edges].sort((a,b)=>a-b)
  const panel = (a: number,b: number,l: number,topA: number,topB: number) =>
    stone.patchPolygon([
      [wall(a,l),a/7,l/7], [wall(b,l),b/7,l/7],
      [wall(b,topB),b/7,topB/7], [wall(a,topA),a/7,topA/7],
    ],uv,plaster)
  for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1], b=cuts[i], mid=(a+b)/2
    const openings=lights.filter(([u,,w])=>Math.abs(mid-u)<w/2).sort((x,y)=>x[1]-y[1])
    let h=0
    for(const [,sill,,height] of openings) {
      panel(a,b,h,sill,sill)
      h=sill+height
    }
    panel(a,b,h,crown(a),crown(b))
    const ca=crown(a),cb=crown(b)
    face(stone,wall(a,ca),wall(b,cb),wall(b,cb,3),wall(a,ca,3),0xa1a1a1)
    // This dark recess sits back from the cornice. It is not a painted line on the facade.
    face(metal,wall(a,ca-.05,3),wall(b,cb-.05,3),wall(b,cb+1.05,3),wall(a,ca+1.05,3),0x3c3c3c)
  }
  for(const [i,[u,h,w,v]] of lights.entries()){
    const depth=1.62 + (i%4)*.20, ix=u+(i%3-1)*w*.08, ih=h+v*(.48+(i%2)*.08)
    const lo=u-w/2, hi=u+w/2
    const outer = [wall(lo,h),wall(hi,h),wall(hi,h+v),wall(lo,h+v)]
    const inner = [wall(ix-w*.23,ih-v*.255,depth),wall(ix+w*.23,ih-v*.255,depth),
      wall(ix+w*.23,ih+v*.255,depth),wall(ix-w*.23,ih+v*.255,depth)]
    // Subdivide both lips by the same u stations as the facade strips. This
    // removes T-junction cracks where the curved plaster meets a recess.
    const stations=cuts.filter(x=>x>=lo&&x<=hi)
    const along=(x:number,l:number,r:number):XYZ=> {
      const t=(x-lo)/w
      return inner[l].map((p,j)=>p+(inner[r][j]-p)*t) as XYZ
    }
    for(let k=1;k<stations.length;k++){
      const a=stations[k-1],b=stations[k]
      face(stone,wall(a,h),wall(b,h),along(b,0,1),along(a,0,1),
        [0x9b9b9b,0x9b9b9b,0x747474,0x747474])
      face(stone,wall(b,h+v),wall(a,h+v),along(a,3,2),along(b,3,2),
        [0x777777,0x777777,0x515151,0x515151])
    }
    face(stone,outer[1],outer[2],inner[2],inner[1],[0x878787,0x878787,0x595959,0x595959])
    face(stone,outer[3],outer[0],inner[0],inner[3],[0x949494,0x949494,0x656565,0x656565])
    face(metal,inner[0],inner[1],inner[2],inner[3],
      [facet(58+i%3*3),facet(58+i%3*3),facet(76+i%3*3),facet(76+i%3*3)])
  }
  // Curving rear wall and thick closed ends; the eastern end is tucked under the shell.
  for(let i=0;i<16;i++){
    const a=-21+42*i/16,b=-21+42*(i+1)/16
    const back=(u:number,h:number)=>point(u,h,21.6+1.8*Math.cos(u*.088))
    face(stone,back(b,0),back(a,0),back(a,crown(a)-1.2),back(b,crown(b)-1.2),0x959595)
  }
  for(const u of [-21,21]){
    const end=(t:number,h:number)=>point(u,h,(toe(u)+.072*h)*(1-t)+(21.6+1.8*Math.cos(u*.088))*t)
    const panel=(a:number,b:number,h:number)=>face(stone,end(a,h),end(b,h),
      end(b,crown(u)-1.2*b),end(a,crown(u)-1.2*a),u>0?0xaaaaaa:0xa0a0a0)
    if(u>0){panel(0,1,0);continue}
    // A recessed entrance and stone pivot door set a human scale under the eave.
    const left=.15, right=.38, head=3.65
    panel(left,0,0); panel(1,right,0); panel(right,left,head)
    const door=(t:number,h:number):XYZ=>{
      const [x,y,z]=end(t,h)
      return [x,y,z-.92]
    }
    face(stone,end(left,0),end(left,head),door(left,head),door(left,0),0x707070)
    face(stone,end(right,head),end(right,0),door(right,0),door(right,head),0x6f6f6f)
    face(stone,end(left,head),end(right,head),door(right,head),door(left,head),0x616161)
    const middle=(left+right)*.5
    face(metal,door(right,0),door(left,0),door(left,head),door(right,head),0x383838)
    for(const [a,b,tone] of [[left,middle-.003,0x737373],[middle+.003,right,0x696969]]){
      const slab=(t:number,h:number):XYZ=>{
        const [x,y,z]=door(t,h)
        return [x,y,z+.09]
      }
      face(stone,slab(b,.035),slab(a,.035),slab(a,head-.04),slab(b,head-.04),tone)
    }
  }
}

// A lenticular concrete shell. Its underside is as important as the top when seen from below.
// Keep the shape continuous at the eave rather than faking an arch with rectangular slabs.
function shell(stone: Batch) {
  const p=(u:number,t:number,top:boolean):XYZ=>{
    const d0=toe(u)-2.5, d1=25.3+1.55*Math.cos(u*.11)
    const bulge=4*t*(1-t)
    const base=crown(u)+.64 + 1.35*bulge-1.42*t
    const thickness=.83+1.52*bulge+1.1*(1-t)*clamp((u+21)/42)
    return point(u,base+(top?thickness:0),d0+(d1-d0)*t)
  }
  const N=22, M=5
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){
    const a=-23.8+48*i/N,b=-23.8+48*(i+1)/N,t=j/M,q=(j+1)/M
    face(stone,p(a,t,true),p(b,t,true),p(b,q,true),p(a,q,true),0x777777,8)
    face(stone,p(a,q,false),p(b,q,false),p(b,t,false),p(a,t,false),0x4f4f4f,8)
    if(!j)face(stone,p(a,t,false),p(b,t,false),p(b,t,true),p(a,t,true),0x4b4b4b)
    if(j===M-1)face(stone,p(b,q,false),p(a,q,false),p(a,q,true),p(b,q,true),0x5b5b5b)
    if(!i)face(stone,p(a,q,false),p(a,t,false),p(a,t,true),p(a,q,true),0x5c5c5c)
    if(i===N-1)face(stone,p(b,t,false),p(b,q,false),p(b,q,true),p(b,t,true),0x696969)
  }
}

// Horseshoe daylight scoops: a rounded back rises into a hood over a recessed open face.
// The tall scoop and shorter rear scoop have independent orientations, like turned ears.
function lantern({stone,metal}:Masonry,u:number,d:number,r:number,H:number,yaw:number) {
  const local=(x:number,y:number,z:number)=>point(u+x*Math.cos(yaw)-z*Math.sin(yaw),y,d+x*Math.sin(yaw)+z*Math.cos(yaw))
  const n=14
  const rim=(a:number)=>{
    const x=r*Math.cos(a), z=r*Math.sin(a)
    return {x,z, h:H-2.85*Math.sin(a)}
  }
  for(let i=0;i<n;i++){
    const a=rim(i*Math.PI/n), b=rim((i+1)*Math.PI/n)
    const shade=(h:number)=> {
      const t=(1+Math.cos(h))/2
      const c=Math.floor(143+45*t)
      return facet(c)
    }
    const col=shade((i+.5)*Math.PI/n)
    face(stone,local(a.x,0,a.z),local(b.x,0,b.z),local(b.x,b.h,b.z),local(a.x,a.h,a.z),col)
    // Crown and underside taper into the curved back.
    const ah=a.h+.85,bh=b.h+.85
    face(stone,local(a.x,a.h,a.z),local(b.x,b.h,b.z),local(b.x,bh,b.z),local(a.x,ah,a.z),0x9c9c9c)
  }
  // The curved hood is tessellated by strips across its width, without a solid front cap.
  for(let i=0;i<n;i++){
    const a=rim((i+1)*Math.PI/n),b=rim(i*Math.PI/n)
    const nose=-1.05*r
    face(stone,local(a.x,H+.93,nose),local(b.x,H+.93,nose),
      local(b.x,b.h+.85,b.z),local(a.x,a.h+.85,a.z),0xb3b3b3)
    face(stone,local(a.x,a.h,a.z),local(b.x,b.h,b.z),local(b.x,H,nose),local(a.x,H,nose),0x6c6c6c)
  }
  for(const side of [-1,1]){
    const x=side*r,[front,back]=side<0?[0,-1.05*r]:[-1.05*r,0]
    face(stone,local(x,0,front),local(x,0,back),local(x,H+.93,back),local(x,H+.93,front),0xb3b3b3)
  }
  const nose=-1.05*r, throat=-.14*r
  face(stone,local(-r,H,nose),local(r,H,nose),local(r,H+.93,nose),local(-r,H+.93,nose),0xa7a7a7)
  face(stone,local(-r,0,nose),local(r,0,nose),local(r,H-3.7,nose),local(-r,H-3.7,nose),0xb5b5b5)
  face(metal,local(-r,H-3.7,throat),local(r,H-3.7,throat),local(r,H,throat),local(-r,H,throat),0x4d4d4d)
  for(const x of [-r*.48,0,r*.48])
    metal.beam(local(x,H-3.7,throat-.08),local(x,H-.1,throat-.08),.09,0x868686)
}

export function ronchamp(kit: Masonry){
  const {stone}=kit
  // Submerged-in-haze footing, with a terrace above its battered parapet.
  stone.box(-44.8,-53.55,-954,37.4,26.8,53,0x838383,9)
  stone.box(-44.8,-39.91,-954,37.9,.82,53.35,0xa4a4a4)
  elevation(kit)
  shell(stone)
  lantern(kit,-14.5,14.7,4.4,23.5,-.51)
  lantern(kit,6.8,20.2,3.0,17.1,2.46)
  // Two cast U-sections in place of square rail tubes: a true open channel,
  // with separate lips and a clear air gap rather than intersecting trim.
  for(const d of [6.8,8.0]){
    const rim=[[-.055,.29],[-.055,-.15],[.975,-.15],[.975,.29],
      [.845,.29],[.845,0],[.075,0],[.075,.29]]
    const flume=(end:boolean,k:number):XYZ=>{
      const [x,h]=rim[k%rim.length]
      return point(end?-26:-21,(end?11.56:14.66)+h,d+x)
    }
    const shade=[0x747474,0x646464,0x7b7b7b,0xa0a0a0,0x858585,0x999999,0x828282,0xa0a0a0]
    for(let i=0;i<rim.length;i++)
      face(stone,flume(false,i),flume(true,i),flume(true,i+1),flume(false,i+1),shade[i])
    // Open ends with concrete thickness at the lip (no fourth surface across the water).
    const lip=(x:number,h:number)=>point(-26,11.56+h,d+x)
    for(const [a,b,h,H] of [[-.055,.075,-.15,.29],[.075,.845,-.15,0],[.845,.975,-.15,.29]])
      face(stone,lip(b,h),lip(a,h),lip(a,H),lip(b,H),0x8c8c8c)
  }
  // Flared catch-basin with a dark standing water surface, all inside the terrace footprint.
  const r=1.45
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,b=(i+1)*Math.PI/6
    const c=(k:number,h:number,rad:number)=>point(-25.1+Math.cos(k)*rad,h,8.0+Math.sin(k)*rad)
    face(stone,c(a,0,r*.70),c(b,0,r*.70),c(b,.71,r),c(a,.71,r),0x909090)
    face(stone,c(a,.71,r),c(b,.71,r),c(b,.71,r*.82),c(a,.71,r*.82),0xafafaf)
    stone.planarTriangle(c(a,.59,r*.82),c(b,.59,r*.82),point(-25.1,.59,8.0),0x595959,4)
  }
}