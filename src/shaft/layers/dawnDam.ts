import type { Kit } from '../architecture'
import type { Batch, XYZ } from '../batch'
import type { Cascade } from '../water'
import { routeAt, waterfall, waterLevel } from '../route.ts'

type DamKit = Pick<Kit, 'stone'|'metal'>
const lip = waterfall.lip, rear = lip-25.2, face = lip-7.9, mouth = lip+.58
const halfWidth = 1050, sole = -240, crest = 950, halfFrame = 13.5
const datum = routeAt(lip).y+1.7
export const dawnDamOutletSpacing = 108
const outlets = [-2,-1,0,1,2].map(n=>n*dawnDamOutletSpacing)
const piers = [18,54,90,126,180,244,338,465,635,818,991]
const clamp = (x:number)=>Math.max(0,Math.min(1,x))
const v = (x:number,y:number,s:number):XYZ=>[x,y,-s]
const span = (a:XYZ,b:XYZ)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
function panel(batch:Batch,a:XYZ,b:XYZ,c:XYZ,d:XYZ,tint:number,tile=12){
  batch.quad(a,b,c,d,tint,(span(a,b)+span(c,d))/(2*tile),(span(a,d)+span(b,c))/(2*tile))
}

// Every mouth, even the playable one, uses the same seven accelerating
// ribbons and the same spray budget. Outer jets clear the flange before
// spreading, leaving the space above the main current open.
const ribbons = [
  [0,-5.7,8,-3,0], [0,-3.3,12,-1,0], [0,-1.2,12.5,0,0],
  [-4.65,.4,3.8,2,-.069], [4.65,.4,3.8,2,.069],
  [-4.05,2,2.1,0,-.12], [4.05,2,2.1,0,.12],
] as const
export const dawnDamSpills: Cascade[] = outlets.flatMap(outlet=>
  ribbons.map(([x,offset,width,reach,dx])=>({
    x:outlet+x,y:datum+offset,z:-lip+.1,width,dx,dz:-1,
    reach:waterfall.impact-lip+reach,bottom:waterLevel-.9,sprayCount:48,
  })),
)

function rib(x:number){
  const u=Math.abs(x)
  return Math.max(...piers.map(p=>clamp((5.5-Math.abs(u-p))/3.5)))
}
function shoulder(y:number){
  return 26*clamp((y-48)/598)
}
function station(x:number,y:number){
  const slope=clamp((Math.abs(y-datum)-halfFrame)/20)
  const gallery=clamp((y-205)/4)*clamp((230-y)/5)*(1-rib(x))
  return face-shoulder(y) + rib(x)*3.2*slope - gallery*3.5
}
const down=(x:number,y:number)=>v(x,y,station(x,y))
const up=(x:number,y:number)=>v(x,y,rear-shoulder(y))
const sorted=(ns:number[])=>[...new Set(ns)].sort((a,b)=>a-b)

function wall(stone:Batch){
  const xs=sorted([...outlets.flatMap(x=>[x-halfFrame,x+halfFrame]),
    ...piers.flatMap(p=>[p-5.5,p,p+5.5]).filter(x=>outlets.every(c=>Math.abs(x-c)>=halfFrame))
      .flatMap(x=>[-x,x]),-halfWidth,halfWidth])
  const ys=sorted([sole,-110,-53,datum-halfFrame,datum+halfFrame,48,98,
    205,209,225,230,396,646,crest])
  for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++){
    const [l,r,b,t]=[xs[i-1],xs[i],ys[j-1],ys[j]],x=(l+r)/2,y=(b+t)/2
    if(outlets.some(c=>Math.abs(x-c)<halfFrame) && Math.abs(y-datum)<halfFrame)continue
    const relief=station(r,y)-station(l,y)
    const shade=relief>1 ? 0x87908a : relief < -1 ? 0x757e79
      : y>205 && y<230 ? 0x697471 : t<=-53 ? 0x737f7d : y< -8 ? 0x848e87 : 0x939b92
    panel(stone,down(l,t),down(r,t),down(r,b),down(l,b),shade)
    if(i===1)panel(stone,up(l,t),down(l,t),down(l,b),up(l,b),0x707c76)
    if(i===xs.length-1)panel(stone,down(r,t),up(r,t),up(r,b),down(r,b),0x858d86)
    if(j===ys.length-1)panel(stone,down(l,t),up(l,t),up(r,t),down(r,t),0xb2b5a7)
    if(j===1)panel(stone,up(l,b),down(l,b),down(r,b),up(r,b),0x6a746f)
  }
  // Upstream elevation is flat between engineering seams; it needs far fewer
  // quads than the downstream pilasters. Three long bands close the shell.
  const backX = [-halfWidth,...outlets.flatMap(x=>[x-halfFrame,x+halfFrame]),halfWidth]
  const backY = [sole,datum-halfFrame,datum+halfFrame,48,646,crest]
  for(let i=1;i<backX.length;i++)for(let j=1;j<backY.length;j++){
    if(i%2===0 && j===2)continue
    const [l,r,b,t]=[backX[i-1],backX[i],backY[j-1],backY[j]]
    panel(stone,up(l,b),up(r,b),up(r,t),up(l,t),0x7d8983)
  }
}

function outfall({stone,metal}:DamKit,cx:number){
  const n=32, socketR=9.27
  const p=(s:number,r:number,a:number):XYZ=>{
    // The main passage continues into the existing inclined tube. Auxiliary
    // outlets use the very same mouth and a straight throat behind the wall.
    const axis=cx===0 && s<810?routeAt(s):null
    return v(cx+(axis?.x ?? 0)+r*Math.cos(a),(axis?axis.y+1.7:datum)+r*Math.sin(a),s)
  }
  const corner=(a:number,s:number)=>{
    const c=Math.cos(a),d=Math.sin(a),q=halfFrame/Math.max(Math.abs(c),Math.abs(d))
    return v(cx+c*q,datum+d*q,s)
  }
  const rim=[
    [face,8.44], [face+.44,8.44], [face+.82,7.99],
    [mouth-1.22,7.99], [mouth-.91,8.34], [mouth-.23,8.34],
    [mouth,8.17],
  ] as const
  for(let i=0;i<n;i++){
    const a=2*Math.PI*i/n,b=2*Math.PI*(i+1)/n, mid=(a+b)/2
    const belt=(batch:Batch,s:number,r:number,nextS:number,R:number,color:number,outside=false)=>{
      const A=p(s,r,a),B=p(s,r,b),C=p(nextS,R,b),D=p(nextS,R,a)
      if(outside)panel(batch,B,A,D,C,color,4)
      else panel(batch,A,B,C,D,color,4)
    }
    const tone=.5+.5*Math.sin(mid-.37)
    const rust=[0x495f62,0x596c6d,0x697b7b,0x82908c][Math.floor(tone*3.99)]
    const cast=[0x748079,0x8e998a,0x99a49a,0xa6aea1][Math.floor(tone*3.99)]
    // Joining faces run to the edges of the rectangular missing sector. The
    // outer edge of the steel receiver is sealed by this concrete socket.
    panel(stone,p(face,socketR,a),p(face,socketR,b),corner(b,face),corner(a,face),0x949e94)
    belt(stone,face+.08,8.44,face,socketR,cast)
    panel(stone,corner(a,rear),corner(b,rear),p(rear,7.82,b),p(rear,7.82,a),0x7d8983)
    const stages=cx===0?[rear,800,810,face]:[rear,face-5,face]
    for(let k=1;k<stages.length;k++){
      belt(stone,stages[k-1],7.82,stages[k],7.82,k===1?0x303a39:0x505b54)
    }
    if(cx!==0) {
      // A bulkhead deep inside each wet tunnel, not a painted hole at the rim.
      const m=p(rear,0,a)
      stone.quad(m,p(rear,7.82,b),p(rear,7.82,a),m,0x222b2e)
    }
    for(let j=1;j<rim.length;j++){
      const [s,r]=rim[j-1],[nextS,R]=rim[j]
      belt(metal,s,r,nextS,R,j===1||j===6?cast:rust,true)
    }
    belt(metal,face,7.82,face,7.49,0x384849,true)
    belt(metal,face,7.49,mouth-.22,7.45,0x37494a)
    belt(metal,mouth-.22,7.45,mouth,7.42,0x657876)
    belt(metal,mouth,7.42,mouth,8.17,cast)
    if(i%4===0){
      const [x,y,z]=p(mouth+.026,7.83,mid)
      const tip:XYZ=[x,y,z-.03]
      const a:XYZ=[x-.12,y,z+.01], b:XYZ=[x,y+.12,z+.01]
      const c:XYZ=[x+.12,y,z+.01], d:XYZ=[x,y-.12,z+.01]
      metal.planarTriangle(a,b,tip,0x84938b,4)
      metal.planarTriangle(b,c,tip,0x84938b,4)
      metal.planarTriangle(c,d,tip,0x687a77,4)
      metal.planarTriangle(d,a,tip,0x687a77,4)
    }
  }
}

export function dawnDam(kit:DamKit){
  wall(kit.stone)
  for(const x of outlets)outfall(kit,x)
}
