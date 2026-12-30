import { tubeFinish,tubeGeometry } from './discardedTubes.ts'
import { printedLitterFinish,printedLitterGeometry } from './printedLitter.ts'
import { clearDebrisSite,garageScrapSurface } from './garageLitter.ts'
import { Color,DynamicDrawUsage,InstancedBufferAttribute,InstancedMesh,Mesh,Object3D,Vector3,type Material } from 'three'
import { scrapGeometry,scrapModels } from './yardScrap.ts'
import { packageGeometry,packageSizes,familyFor } from './yardPackages.ts'
import { deckHeight,homeX,homeZ,lift,starterHeight } from '../starter.ts'
import { broomGround } from '../broomCollision.ts'
import { descent,serviceFloorHeight,servicePoint } from '../serviceWalk.ts'
import { cabin } from '../home.ts'
import { randomSequence } from '../random.ts'
import { yardTree,pivotPoint,repairShedSite,shedFront } from '../repairYard.ts'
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
const candidates=[...oldPieces,...printed,...showpieces,...tubes]

// Wind catches packets against railings and in corners, with a few strays
// across the walking line. Keep the same physical slots on every visit.
const rand=randomSequence(301226)
// Give the larger trays, bottles and bags extra weight on long sightlines.
const packageTiles=[2,14,19,1,7,3,15,20,5,12,16,21,2,13,22,18,3,17,23,8,14,6,9,10,11,0,4]
function scatter(centers:number[][],lower=false){
  for(const [cx,cz] of centers){
    const count=3+Math.floor(rand()*5)
    for(let i=0;i<count;i++){
      const a=rand()*Math.PI*2,r=.14+rand()**1.5*1.53
      let x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r
      if(lower){
        ;[x,,z]=servicePoint(x,0,z)
        if(serviceFloorHeight(x,z)!==descent.bottom)continue
      }else{
        if(!clearDebrisSite(x,z,.18)||z < -lift.entry+.6)continue
        const [u,v]=pivotPoint(yardTree,x,z,true)
        if(Math.abs(u-yardTree.x)<yardTree.width/2+.18 && Math.abs(v-yardTree.z)<yardTree.depth/2+.18)continue
        // Keep pieces off the risers and out of the doorway.
        if(starterHeight(x-.18,z+.18)!==starterHeight(x+.18,z-.18)||
          (Math.abs(x-homeX)<1.02 && z>-1.46 && z<0))continue
      }
      if(candidates.some(p=>(p.x-x)**2+(p.z-z)**2<.24**2))continue
      const tile=packageTiles[Math.floor(rand()*packageTiles.length)]
      candidates.push({x,z,tile,kind:familyFor(tile)})
    }
  }
}
scatter([
  [26.9,-1.7],[29.5,-2.3],[23,-.8],[26.8,-4.3],[28.1,-5.7],[21.5,-6.7],
  [24,-8.6],[27.2,-10.7],[30.4,-8.55],[17.7,-6.1],[15.2,-2.7],[15,2.2],
  [17.9,6.6],[19.9,8.35],[23.6,9.7],[26.7,10.2],[28.4,7.3],[30.4,4.2],
  [33.5,5],[34.3,-.4],[35,-4.1],[38,-3.3],[40,.9],[43,-2],[46,.6],
  [23.4,-12.95],[26.9,-13.6],[25,-15],[27.2,-17.6],[22.5,-17.2],[20.6,-14],
  [18.1,-16.3],[15.6,-18],[13.2,-14.3],[10.9,-16.55],[8.5,-13.9],[6,-17.8],
  [3.3,-15.65],[.9,-17.3],[-1.6,-14.1],[-4.8,-17.5],[-8,-15],[-12,-18],
  [-15.6,-14.3],[-19.8,-16.45],[-1.7,-19.8],[1.2,-20.4],[-.65,-22.9],
  [1.73,-24.3],[-1.68,-25.9],[.62,-27.1],
])
scatter([
  [-1.6,.6],[1.5,1.3],[4.3,-.5],[9.2,1.7],[13.85,-.46],[14.5,4.4],
  [11.4,6.7],[7.9,5.25],[4.38,4.9],[2.5,7.5],[-1.6,5.14],[-1.36,11.3],
  [1.4,13.2],[4.2,11.9],[6.9,10.4],[8.74,13.1],[10.8,11.7],[13.65,11.35],[14.7,8.9],
],true)
// A few loose packages by the chair, printer and sofa on the raised lino.
for(const [x,z,tile] of [[-3.54,.2,15],[-3.29,.35,5],[-2.84,-.94,19],[-1.75,-.42,14],
  [-1.42,.39,3],[-.9,.45,7],[1.88,.21,13],[2.21,.33,1],[3.3,-.93,20],[3.69,-.87,2]]){
  candidates.push({x:homeX+x,z:homeZ+z,tile,kind:familyFor(tile)})
}

// Keep the same clear spots and random sequence. Avoid identical neighbours
// and favour spare parts near the workshop and the pylon.
const {cup,carton,newspaper,cable,board,gear,glove}=scrapModels
const household=[newspaper,cup,carton,glove,cup,cable,carton,newspaper,gear,board,cup,carton]
const workshop=[cable,board,cup,gear,carton,glove,newspaper,cable,carton,board,gear]
function repeats(index:number,kind:number,tile:number){
  const {x,z}=candidates[index]
  for(let i=0;i<index;i++){
    const p=candidates[i]
    if(p.kind===kind && p.tile===tile && (p.x-x)**2+(p.z-z)**2<2.2**2)return true
  }
  return false
}
let wrappers=0,parts=0,packets=0
for(const [i,piece] of candidates.entries()){
  if(piece.tile<0)continue
  if(piece.kind===9){
    for(let n=0;n<4 && repeats(i,piece.kind,piece.tile);n++)piece.tile=piece.tile===23?19:piece.tile+1
    continue
  }
  const replace=piece.kind===6 && wrappers++%2===0
  if(!replace && !repeats(i,piece.kind,piece.tile))continue
  const industrial=(piece.x<20 && piece.z>-9) || serviceFloorHeight(piece.x,piece.z)===descent.bottom
  const stock=industrial?workshop:household
  let slot=industrial?parts++:packets++
  for(let n=0;n<stock.length && repeats(i,stock[slot%stock.length].kind,-1);n++)slot++
  piece.kind=stock[slot%stock.length].kind
  piece.tile=-1
}

// Thin each print and shape independently, keeping the rare hand-placed
// tubes and workshop props. The same layout is used when resuming a run.
const seen=new Map<number,number>()
export const groundPieces=candidates.filter(({kind,tile})=>{
  if(kind===11)return true
  const variant=tile>=0?tile:-kind
  const n=seen.get(variant)??0
  seen.set(variant,n+1)
  return Math.round((n+1)*.69)>Math.round(n*.69)
})
for(const [u,v,model] of [[-1.05,.95,glove],[-1.05,2.79,gear],[.75,2.56,board],[1.05,.95,cable]] as const){
  const [x,z]=pivotPoint(repairShedSite,repairShedSite.x+u,shedFront+v)
  groundPieces.push({x,z,kind:model.kind,tile:-1})
}

function floorFinish(x:number,z:number){
  if(Math.abs(x-homeX)<cabin.half && z>homeZ+cabin.front && z<homeZ+cabin.back)return .023
  return garageScrapSurface(x,z)
}
export const debrisCount=groundPieces.length
export function yardDebris(parent:Mesh,material:Material,photo:Material,rig:ReturnType<typeof yardBroomRuntime>,base:number){
  const pose=new Object3D(),finish=printedLitterFinish(material)
  const models=Object.values(scrapModels)
  const indexed=groundPieces.map((piece,id)=>({...piece,id}))
  const batches=[3,4,5,6,7,8,9,10,11,...models.map(model=>model.kind)].map(kind=>{
    const pieces=indexed.filter(p=>p.kind===kind)
    const model=models.find(m=>m.kind===kind),tube=kind===11,branded=kind>=6&&kind<=10
    const geo=model?scrapGeometry(model):tube?tubeGeometry():branded?packageGeometry(kind):printedLitterGeometry(kind)
    const size=geo.boundingBox?.getSize(new Vector3())
    if(tube)geo.setAttribute('tubePrint',new InstancedBufferAttribute(Float32Array.from(pieces,p=>-2-p.tile),1))
    if(branded)geo.setAttribute('brandTile',new InstancedBufferAttribute(Float32Array.from(pieces,p=>p.tile),1))
    const mesh=new InstancedMesh(geo,model?material:tube?tubeFinish(material):branded?photo:finish,pieces.length)
    const tints=model?[0xffe6c6,0xd3c0ae,0xc6d8ed,0xe6ebd0]:[0xf2eee6,0xe6e1d8,0xe9e5db,0xf4f1eb]
    pieces.forEach(({id},i)=>mesh.setColorAt(i,new Color(tints[(id*7+i)%tints.length])))
    mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    mesh.name=model?.name??['Candy paper | Bobs','Milk tins | condensed','Cartons | L&M','Wrappers','Printed folding cartons','Moulded food trays','Drink cans','PET | LifeLine','Crimped tubes | La Roche-Posay, mint, adhesive'][kind-3]
    mesh.userData.kind=kind;mesh.frustumCulled=false;parent.add(mesh)
    const heavy=model?.heavy??(kind===4||kind===9)
    const depth=size?.y??(tube?.044:kind===4?.081:kind===3?.021:.03)
    const radius=size?Math.min(.11,Math.hypot(size.x,size.z)*.41):.063
    const clearance=heavy?.049:model||kind===5||kind===7||kind===8?.045:.026
    return {kind,mesh,pieces,heavy,depth,radius,clearance,resting:new Uint8Array(pieces.length)}
  })
  let lastVersion=-1
  return (still:boolean)=>{
    if(lastVersion===rig.version())return
    lastVersion=rig.version()
    for(const {kind,mesh,pieces,heavy,depth,radius,clearance,resting} of batches){
      let changed=false
      for(let i=0;i<pieces.length;i++){
        const {id,x,z,tile}=pieces[i]
        const dims=tile>=0?packageSizes[tile]:null
        const reach=dims?Math.min(.105,Math.hypot(dims[0],dims[2])*.43):radius
        const d=rig.slot(base+id,-1,x,z,true,still,heavy,clearance,dims?.[1]??depth,reach)
        if(!rig.placed(base+id) && d.amount && resting[i])continue
        resting[i]=rig.placed(base+id)?0:d.amount
        const scale=d.amount*(.99+.12*Math.cos(id*4))
        const upright=kind===9&&i%4===1?Math.max(0,1-Math.hypot(d.x,d.z)*7):0
        const tilt=-Math.PI*.5*upright*upright*(3-2*upright)
        const lift=dims?dims[2]*scale*.506*Math.abs(Math.sin(tilt)):0
        const floor=rig.placed(base+id)?d.lift:(broomGround(x,z)??deckHeight)-deckHeight
        pose.position.set(x+d.x,lift+floor+(d.falling?0:floorFinish(x+d.x,z+d.z)),z+d.z)
        pose.rotation.set(d.flip+tilt,(kind===11?(i-2)*.79:id*2.39)+d.turn,0,'YXZ')
        if(dims)pose.scale.set(dims[0]*scale,dims[1]*scale,dims[2]*scale)
        else pose.scale.setScalar(scale)
        pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);changed=true
      }
      if(changed)mesh.instanceMatrix.needsUpdate=true
    }
  }
}
