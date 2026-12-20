import { tubeFinish,tubeGeometry } from './discardedTubes.ts'
import { printedLitterFinish,printedLitterGeometry } from './printedLitter.ts'
import { clearDebrisSite,garageScrapSurface } from './garageLitter.ts'
import { Color,DynamicDrawUsage,InstancedBufferAttribute,InstancedMesh,Mesh,Object3D,type Material } from 'three'
import { packageGeometry,packageSizes,familyFor } from './yardPackages.ts'
import { deckHeight,starterHeight } from '../starter.ts'
import type { yardBroomRuntime } from './yardBroomRuntime.ts'

// Clusters on open concrete, with gaps along the footpaths.
const patches=[[29.7,5.3],[31.7,5.8],[26.3,6.1],[23.6,7.7],[21.4,5.8],[18.9,5.4],
  [17.9,-2.1],[20.7,-5.7],[22.8,-7.2],[26.6,-9],[28.7,-6.2],[32.5,-6.3],
  [33.7,-1.7],[35.55,1.3],[24,10.5],
  [18.8,-1.56],[17.25,-2.62],[19.85,-3.3],[21.0,-2.25],[25.5,-4.01],
  [23.65,-5.22],[27.83,-7.2],[32.6,1.2],[30.9,7.62],[21.84,8.52],
  [24.9,5.51],[20.33,1.71]]
// Existing safe points become recognizable packs instead of procedural
// newsprint. Cycle *after* filtering so every variant is actually visited.
let paper=0,drink=0
const oldPieces=patches.flatMap(([x,z],i)=>Array.from({length:4},(_,j)=>{
  const id=i*4+j;return {x:x+.68*Math.sin(id*13.9),z:z+.54*Math.cos(id*17.27)}
})).filter(({x,z})=>clearDebrisSite(x,z,.15)).map((p,i)=>{
  const tile=i%3===1?19+((drink++)%5):((paper++)*7)%19
  return {...p,tile,kind:familyFor(tile)}
})
const pockets=[
  [17.36,-.24],[16.89,.83],[17.31,-2.62],[18.54,-2.06],
  [21.72,-4.23],[26.12,-6.76],[29.24,-7.42],[33.05,-5.24],
  [32.78,4.92],[30.68,6.11],[24.51,7.36],[21.03,7.11],[20.26,4.88],
  [34.18,2.12],[19.17,.23],[28.13,5.17],
]
const printed=pockets.flatMap(([x,z],i)=>Array.from({length:3},(_,j)=>{
  const n=i*3+j
  return {x:x+.48*Math.sin(n*17.53+.2),z:z+.49*Math.cos(n*13.8),kind:[3,5,4,3,4,5,3][n%7],tile:-1}
})).filter(({x,z})=>clearDebrisSite(x,z,.15) && oldPieces.every(p=>Math.hypot(p.x-x,p.z-z)>.14))
// Not hidden exclusively inside the old wind piles: cans catch the eye on
// the open apron, beside the repair doorway and along the main walking loop.
const anchors=[[17.6,-1.7],[21.5,6.1],[31.8,5.1],[29,-6.5],[24.3,6.9],[19.7,-3.4],
 [20.5,3.8],[34.6,-3.9],[22.7,-5.1],[31.1,7.4],[32.5,.9],[23.4,8.6],[18.5,2.1],[27.2,-7.9]]
const showpieces:typeof oldPieces=[]
for(const [i,[cx,cz]] of anchors.entries()){
  for(let n=0;n<40;n++){
    const r=.13*Math.sqrt(n),x=cx+r*Math.cos(n*2.39996),z=cz+r*Math.sin(n*2.39996)
    if(!clearDebrisSite(x,z,.17)||[...oldPieces,...printed,...showpieces].some(p=>Math.hypot(p.x-x,p.z-z)<.22))continue
    showpieces.push({x,z,kind:i%6===5?4:9,tile:i%6===5?-1:19+(i%5)});break
  }
}
// Negative tile IDs keep the tube prints separate from the photographic atlas.
const tubes=[
  [17.33,-1.63,0],[20.1,-2.1,1],[31.9,4.4,0],[24.6,7.36,2],
  [21.6,6.42,1],[29.19,-6.62,2],[18.6,-1.26,0],
].map(([x,z,label])=>({x,z,kind:11,tile:-2-label}))
export const groundPieces=[...oldPieces,...printed,...showpieces,...tubes]
export const debrisCount=groundPieces.length
export function yardDebris(parent:Mesh,material:Material,photo:Material,rig:ReturnType<typeof yardBroomRuntime>,base:number){
  const pose=new Object3D(),finish=printedLitterFinish(material)
  const batches=[3,4,5,6,7,8,9,10,11].map(kind=>{
    const pieces=groundPieces.map((piece,id)=>({...piece,id})).filter(p=>p.kind===kind)
    const tube=kind===11
    const geo=tube?tubeGeometry():kind>=6?packageGeometry(kind):printedLitterGeometry(kind)
    if(tube)geo.setAttribute('tubePrint',new InstancedBufferAttribute(Float32Array.from(pieces,p=>-2-p.tile),1))
    else if(kind>=6)geo.setAttribute('brandTile',new InstancedBufferAttribute(Float32Array.from(pieces,p=>p.tile),1))
    const mesh=new InstancedMesh(geo,tube?tubeFinish(material):kind>=6?photo:finish,pieces.length)
    const tints=[0xf2eee6,0xe6e1d8,0xe9e5db,0xf4f1eb]
    pieces.forEach(({id},i)=>mesh.setColorAt(i,new Color(tints[(id*7+i)%tints.length])))
    mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    mesh.name=['Candy paper | Bobs','Milk tins | condensed','Cartons | L&M','Wrappers','Printed folding cartons','Moulded food trays','Drink cans','PET | LifeLine','Crimped tubes | La Roche-Posay, mint, adhesive'][kind-3]
    mesh.userData.kind=kind;mesh.frustumCulled=false;parent.add(mesh)
    return {kind,mesh,pieces,resting:new Uint8Array(pieces.length)}
  })
  let lastVersion=-1
  return (still:boolean)=>{
    if(lastVersion===rig.version())return
    lastVersion=rig.version()
    for(const {kind,mesh,pieces,resting} of batches){
      let changed=false
      for(let i=0;i<pieces.length;i++){
        const {id,x,z,tile}=pieces[i],heavy=kind===4||kind===9
        const dims=tile>=0?packageSizes[tile]:null
        const height=dims?dims[1]:kind===11?.044:kind===4?.081:kind===3?.021:.03
        const radius=dims?Math.min(.105,Math.hypot(dims[0],dims[2])*.43):.063
        const d=rig.slot(base+id,-1,x,z,true,still,heavy,heavy?.049:kind===5||kind===7||kind===8?.045:.026,height,radius)
        if(!rig.placed(base+id) && d.amount && resting[i])continue
        resting[i]=rig.placed(base+id)?0:d.amount
        const scale=d.amount*(.99+.12*Math.cos(id*4))
        const upright=kind===9&&i%4===1?Math.max(0,1-Math.hypot(d.x,d.z)*7):0
        const tilt=-Math.PI*.5*upright*upright*(3-2*upright)
        const lift=dims?dims[2]*scale*.506*Math.abs(Math.sin(tilt)):0
        pose.position.set(x+d.x,lift+(rig.placed(base+id)?d.lift:starterHeight(x,z)-deckHeight)+(d.falling?0:garageScrapSurface(x+d.x,z+d.z)),z+d.z)
        pose.rotation.set(d.flip+tilt,(kind===11?(i-2)*.79:id*2.39)+d.turn,0,'YXZ')
        if(dims)pose.scale.set(dims[0]*scale,dims[1]*scale,dims[2]*scale)
        else pose.scale.setScalar(scale)
        pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);changed=true
      }
      if(changed)mesh.instanceMatrix.needsUpdate=true
    }
  }
}
