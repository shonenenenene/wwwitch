import { clearDebrisSite } from './garageLitter.ts'
import { Color,DynamicDrawUsage,Group,InstancedMesh,Mesh,Object3D,type Material } from 'three'
import { Batch } from '../batch.ts'
import { deckHeight,starterHeight } from '../starter.ts'
import type { yardBroomRuntime } from './yardBroomRuntime.ts'

function news(m:Batch){
  const ink=0x535046
  m.box(0,.004,0,.165,.003,.218,0xb7ac91)
  m.box(0,.006,-.086,.146,.001,.019,ink)
  m.box(-.038,.006,-.032,.065,.001,.056,0x776b56)
  for(const s of [-1,1])for(let i=s<0?6:0;i<14;i++){
    m.box(s*.038,.006,-.064+.012*i,.056+.009*Math.sin(i*3+s),.001,.004,ink)
  }
  for(let i=0;i<6;i++){
    const a=-.082+i*.027
    m.quad([a,.004,.109],[a,.009,.12],[a+.027,.014,.127+.011*Math.sin(i*11)],[a+.027,.004,.109],0xc1b797)
  }
}
function wrapper(m:Batch){
  for(const s of [-1,1]){
    m.quad([0,.024,-.032],[0,.024,.032],[s*.049,.013,.023],[s*.049,.013,-.023],0xc6773b)
    m.quad([s*.048,.013,-.01],[s*.048,.013,.01],[s*.079,.021,.029],[s*.079,.004,-.027],0xbcad83)
    m.beam([s*.024,.02,-.029],[s*.024,.02,.029],.007,0xf2da9b)
  }
  m.box(0,.009,0,.095,.013,.048,0x85352a)
}

// Clusters on open concrete, with gaps along the footpaths.
const patches=[[29.7,5.3],[31.7,5.8],[26.3,6.1],[23.6,7.7],[21.4,5.8],[18.9,5.4],
  [17.9,-2.1],[20.7,-5.7],[22.8,-7.2],[26.6,-9],[28.7,-6.2],[32.5,-6.3],
  [33.7,-1.7],[35.55,1.3],[24,10.5],
  [18.8,-1.56],[17.25,-2.62],[19.85,-3.3],[21.0,-2.25],[25.5,-4.01],
  [23.65,-5.22],[27.83,-7.2],[32.6,1.2],[30.9,7.62],[21.84,8.52],
  [24.9,5.51],[20.33,1.71]]
export const groundPieces=patches.flatMap(([x,z],i)=>Array.from({length:4},(_,j)=>{
  const id=i*4+j
  return {x:x+.68*Math.sin(id*13.9),z:z+.54*Math.cos(id*17.27),kind:id%11===5?2:id%2}
})).filter(({x,z})=>clearDebrisSite(x,z,.13))
export const debrisCount=groundPieces.length
export function yardDebris(parent:Mesh,material:Material,rig:ReturnType<typeof yardBroomRuntime>,base:number,can:(m:Batch)=>void){
  const pose=new Object3D()
  const batches=[news,wrapper,can].map((build,k)=>{
    const holder=new Group(),batch=new Batch()
    build(batch);batch.attach(holder,material)
    const geo=(holder.children[0] as Mesh).geometry
    const pieces=groundPieces.map((piece,id)=>({...piece,id})).filter(piece=>piece.kind===k)
    const mesh=new InstancedMesh(geo,material,pieces.length)
    const palette=k===0?[0xfffdfa,0xd3c6b7,0xd3e0de]:[0xffefcf,0x80eaff,0xffac98,0xb5ffb3]
    pieces.forEach(({id},i)=>mesh.setColorAt(i,new Color(palette[(id*7+i)%palette.length])))
    mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    mesh.name=['Newsprint','Wrappers','Crushed tins'][k]
    mesh.frustumCulled=false
    parent.add(mesh)
    return {mesh,pieces,resting:new Uint8Array(pieces.length)}
  })
  let lastVersion=-1
  return (still:boolean)=>{
    if(lastVersion===rig.version())return
    lastVersion=rig.version()
    for(const [k,{mesh,pieces,resting}] of batches.entries()){
      let changed=false
      for(let i=0;i<pieces.length;i++){
        const {id,x,z}=pieces[i]
        const d=rig.slot(base+id,-1,x,z,true,still,k===2)
        if(!rig.placed(base+id) && d.amount && resting[i])continue
        resting[i]=rig.placed(base+id)?0:d.amount
        pose.position.set(x+d.x,rig.placed(base+id)?d.lift:starterHeight(x,z)-deckHeight,z+d.z)
        pose.rotation.set(d.flip,id*2.39+d.turn,0,'YXZ')
        pose.scale.setScalar(d.amount*(.96+.16*Math.cos(id*4)))
        pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);changed=true
      }
      if(changed)mesh.instanceMatrix.needsUpdate=true
    }
  }
}
