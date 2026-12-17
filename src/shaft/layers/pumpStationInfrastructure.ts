import { Color, Group, Quaternion, Vector3, type MeshBasicMaterial } from 'three'
import { Batch, type XYZ } from '../batch.ts'
import { poolBounds, pumpFootprint } from '../waterAccess.ts'

type Skin = { steel:MeshBasicMaterial, concrete:MeshBasicMaterial, light:MeshBasicMaterial }
const tau=Math.PI*2
const iron=0x465854, zinc=0x84938e, rust=0x87634d, grout=0x4e6361, pipe=0x5d7c78

// Long pipe runs share one set of world-space material samples; transported rings
// keep the seams continuous through the bends instead of cutting through elbows.
function pipeRun(batch:Batch,r:number,control:XYZ[],base:number,segments=16,bend=3) {
  const way=control.map(p=>new Vector3(...p))
  const center:Vector3[]=[way[0]]
  for(let i=1;i<way.length-1;i++){
    const p=way[i], a=way[i-1].clone().sub(p), b=way[i+1].clone().sub(p)
    const inset=Math.min(bend,a.length()*.38,b.length()*.38)
    const left=p.clone().add(a.setLength(inset)),right=p.clone().add(b.setLength(inset))
    for(let j=0;j<=7;j++){
      const t=j/7,n=1-t
      center.push(left.clone().multiplyScalar(n*n).addScaledVector(p,2*t*n).addScaledVector(right,t*t))
    }
  }
  center.push(way.at(-1)!)
  const old=new Vector3(), q=new Quaternion(), u=new Vector3(), tint=new Color(base)
  const rings=center.map((point,i)=>{
    const t=center[Math.min(i+1,center.length-1)].clone().sub(center[Math.max(i-1,0)]).normalize()
    if(i===0)u.set(Math.abs(t.y)<.9?0:1,Math.abs(t.y)<.9?1:0,0).cross(t).normalize()
    else u.applyQuaternion(q.setFromUnitVectors(old,t))
    old.copy(t)
    const v=t.clone().cross(u)
    return Array.from({length:segments},(_,j)=>{
      const a=j*tau/segments,n=u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v,Math.sin(a))
      return {p:point.clone().addScaledVector(n,r).toArray() as XYZ,tint:tint.clone().multiplyScalar(.68+.24*n.y-.15*n.x+.095*n.z).getHex()}
    })
  })
  for(let i=1;i<rings.length;i++)for(let j=0;j<segments;j++){
    const k=(j+1)%segments, a=rings[i-1][j],b=rings[i-1][k],c=rings[i][k],d=rings[i][j]
    batch.quad(a.p,b.p,c.p,d.p,[a.tint,b.tint,c.tint,d.tint])
  }
}

function collar(b:Batch,p:XYZ,axis:'x'|'y'|'z',r:number,w=.22){
  const n=axis==='x'?0:axis==='y'?1:2
  const side=(sign:number)=>p.map((v,i)=>i===n?v+sign*w/2:v) as XYZ
  pipeRun(b,r,[side(-1),side(1)],rust,r>1.3?24:16)
  pipeRun(b,r*.93,[side(-1.3),side(1.3)],zinc,16)
  const vs=n===0?[1,2]:n===1?[2,0]:[0,1]
  const bolts=r>1.9?14:10
  for(let j=0;j<bolts;j++){
    const a=j*tau/bolts, x=[...p] as XYZ
    x[vs[0]]+=Math.sin(a)*r*.985;x[vs[1]]+=Math.cos(a)*r*.985
    b.box(...x,n===0?w+.11:.12,n===1?w+.11:.12,n===2?w+.11:.12,zinc)
  }
}

export function buildPumpInfrastructure(root:Group,{steel,concrete,light}:Skin){
  const masonry=new Batch(), structure=new Batch(), lamps=new Batch(), risers=new Batch(),trunk=new Batch()
  // Separate concrete pedestals meet the basin floor and its east wall. Steel
  // brackets actually pick up the dry capsule's perimeter beams rather than
  // hanging one metre below it in free water.
  const ci=0x65706b, floor=poolBounds.floor-pumpFootprint.floor
  const supportTop=-1.63, supportHeight=supportTop-floor
  masonry.box(12.37,floor+supportHeight/2,-1.5,1.26,supportHeight,26.2,ci)
  masonry.box(11.25,floor+.29,-1.5,3.54,.80,28.25,0x535f5b)
  masonry.box(10.49,-1.69,-1.5,5.08,.7,24.3,0x778784)
  masonry.box(12.03,7.23,-1.55,2.01,.54,26.35,0x75837d)
  for(const z of [-11.6,-4.75,4.0,8.85]){
    masonry.box(11.95,floor+supportHeight/2,z,2.08,supportHeight,1.32,ci)
    masonry.box(11.15,-7.3,z,3.64,1.18,1.58,0x6a756d)
    masonry.box(11.26,floor+.97,z,3.61,.78,1.86,0x586d6a)
    masonry.box(12.02,floor+supportHeight*.38,z,2.19,.24,1.55,0x5b6d6a)
    structure.beam([7.47,-1.42,z],[12.35,-7.82,z],.41,iron)
    structure.beam([7.47,-1.42,z+.91],[12.41,-5.27,z],.17,zinc)
    structure.box(8.42,-.49,z,4.16,.19,1.03,iron)
    structure.box(9.54,-1.0,z,6.41,.4,.23,iron)
    structure.box(12.35,-5.63,z,.6,2.91,1.14,iron)
    for(const y of [-6.52,-4.74]) for(const o of [-.42,.42]){
      structure.box(11.98,y,z+o,.14,.118,.123,zinc)
    }
  }
  for(const z of [-12.2,9.37]){
    masonry.box(12.61,.16,z,.85,15.2,2.88,0x78877d)
    structure.box(11.96,6.78,z,.4,.22,1.74,zinc)
  }
  // Pipe geometry is local to the station: x=worldX−29, y=worldY+73.3, z=761−s.
  // An uninterrupted deep-water seam x=0/s=701/y=−96.5 joins the rotor's section.
  pipeRun(trunk,2.35,[[-29,-23.2,60],[10.22,-23.2,60],[10.22,-23.2,14.4]],pipe,24,7)
  collar(trunk,[-27.5,-23.2,60],'x',2.52)
  collar(trunk,[10.22,-23.2,39],'z',2.52)
  // Concrete saddles, spaced to the pipe's joints, bring its load to the basin floor.
  const saddle=(x:number,z:number,rotated:boolean)=>{
    const y=-25.60, height=y-floor
    const base=()=>{
      masonry.box(x,floor+.48,z,4.0,1.16,2.75,0x64726c)
      masonry.box(x,floor+height/2,z,2.65,height,1.2,0x536866)
      masonry.box(x-1.42,y-.18,z,.54,.48,1.39,0x687d76)
      masonry.box(x+1.42,y-.18,z,.54,.48,1.39,0x687d76)
    }
    const clamps=()=>{
      const pad=(dx:number)=>structure.box(x+dx,y-.57,z,.21,.11,1.43,zinc)
      pad(-1.28);pad(1.28)
    }
    if(rotated){masonry.rotatedY(x,z,Math.PI/2,base);structure.rotatedY(x,z,Math.PI/2,clamps)}
    else {base();clamps()}
  }
  for(const z of [18.5,27,39,48.5])saddle(10.22,z,false)
  for(const x of [-18,-8.25,.2])saddle(x,60,true)
  pipeRun(risers,1.88,[[10.22,-23.2,14.57],[10.22,-23.2,13.3],[10.22,7.70,13.3],[9.85,9.45,13.3],[9.85,9.45,11.80]],pipe,22,3.2)
  pipeRun(risers,1.53,[[9.85,9.45,-13.02],[9.85,9.45,-16.88],[10.97,7.64,-16.88],[10.97,-16.82,-16.88],[10.97,-18.48,-18.23],[10.97,-18.48,-31.6],[14.5,-18.48,-32.6]],0x557578,18,3.15)
  pipeRun(risers,.67,[[7.0,8.60,-4.15],[9.3,10.38,-4.15],[12.05,10.38,-4.1],[12.09,2.73,-4.1],[12.09,1.26,-1],[12.44,1.26,-1]],0x8c8062,14,1.36)
  for(const [x,z,r] of [[10.22,13.3,1.88],[10.97,-16.88,1.53]]){
    for(const y of [-16.4,-9.6,-2.8,4.0]){
      collar(risers,[x,y,z],'y',r+.16)
      structure.box((13+x)/2,y,z,13-x,.36,1.45,iron)
      structure.box(12.75,y,z,.44,1.14,1.61,zinc)
      structure.box(12.515,y,z,.07,.63,1.22,grout)
      for(const q of [-1,1]){
        structure.beam([x+r*.34,y,z+q*r*.74],[12.68,y-.56,z+q*.69],.10,zinc)
      }
    }
    const shoe=x<10.5?-25.65:-20.61
    masonry.box(x,floor+(shoe-floor)/2,z,4.54,shoe-floor,2.2,0x5c6e67)
    structure.box(x,shoe,z,5.16,.24,4.4,iron)
    structure.box(x,shoe+.11,z,4.42,.09,3.5,grout)
  }
  collar(risers,[9.85,9.45,12.4],'z',1.64,.26)
  collar(risers,[9.85,9.45,-13.11],'z',1.67,.26)
  for(const z of [-14.45,11.93]){
    // Recessed white engineering lamps distinguish the pressure line from pool fixtures.
    structure.box(8.62,6.5,z,.31,.35,1.03,iron)
    lamps.box(8.442,6.46,z,.06,.105,.76,0xb7d7d4)
  }
  for(const z of [-7.2,4.55]) {
    const x=5.39
    structure.box(x,3.66,z,.22,.85,1.34,iron)
    structure.box(x-.124,3.66,z,.042,.74,1.22,zinc)
    for(let j=0;j<6;j++)structure.box(x-.156,3.39+.098*j,z,.037,.039,1.17,grout)
  }
  const add=(b:Batch,m:MeshBasicMaterial,name:string)=>{b.attach(root,m);root.children.at(-1)!.name=name}
  add(masonry,concrete,'Concrete service bay')
  add(structure,steel,'Pressure support brackets')
  add(risers,steel,'Supply and outlet returns')
  add(trunk,steel,'Pressure trunk – east')
  add(lamps,light,'Service bay lighting')
}
