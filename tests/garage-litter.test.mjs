import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, MeshBasicMaterial, PerspectiveCamera, Vector3 } from 'three'
import { garageScraps,garageScrapAt,clearDebrisSite } from '../src/shaft/layers/garageLitter.ts'
import { groundPieces } from '../src/shaft/layers/yardDebris.ts'
import { scrapModels } from '../src/shaft/layers/yardScrap.ts'
import { yardLitter,garageLitterStart } from '../src/shaft/layers/yardLitter.ts'
import { repairShedSite as shed,pivotPoint,shedFront } from '../src/shaft/repairYard.ts'
import { deckHeight, homeX, homeZ, lift } from '../src/shaft/starter.ts'
import { descent, serviceFloorHeight } from '../src/shaft/serviceWalk.ts'
import { cabin,homeWalls } from '../src/shaft/home.ts'
import { broomGround } from '../src/shaft/broomCollision.ts'
import { createBroom,aimStroke,insideSweep,useBroom } from '../src/shaft/yardSweeping.ts'
import { blowerStrength } from '../src/shaft/blowerAir.ts'
const local=(x,z)=>pivotPoint(shed,x,z,true)
test('seven different shapes share instanced draws across the yard, bridge and pylon deck',()=>{
 const root=yardLitter(new MeshBasicMaterial()).mesh
 const models=Object.values(scrapModels)
 assert.ok(new Set(models.map(m=>m.kind)).size>=7)
 for(const {kind,name} of models){
   const mesh=root.getObjectByName(name),pieces=groundPieces.filter(p=>p.kind===kind)
   assert.ok(mesh?.isInstancedMesh)
   assert.equal(mesh.count,pieces.length)
   assert.ok(pieces.some(p=>Math.hypot(p.x-homeX,p.z)<11))
   assert.ok(pieces.some(p=>p.x>=0 && p.z< -13))
   assert.ok(pieces.some(p=>serviceFloorHeight(p.x,p.z)===descent.bottom))
   assert.ok(pieces.every(p=>broomGround(p.x,p.z)!==null))
   const geometry=mesh.geometry
   geometry.computeBoundingBox()
   const {min,max}=geometry.boundingBox
   assert.ok(min.y>=-.00001 && min.y<.005 && max.y>.02,name)
   assert.ok(geometry.index.count/3<=220 && !geometry.getAttribute('brandTile'))
 }
})

test('both tools move the rendered paper and workshop parts on the way to the lift',()=>{
 const scene=yardLitter(new MeshBasicMaterial()),cam=new PerspectiveCamera()
 const matrix=new Matrix4()
 for(const {kind,name} of Object.values(scrapModels))for(const rack of [0,1]){
   const pieces=groundPieces.filter(p=>p.kind===kind)
   const i=pieces.findIndex(p=>p.x>0 && p.z< -13 && p.z> -19)
   assert.ok(i>=0,name+' on the bridge')
   const {x,z}=pieces[i],mesh=scene.mesh.getObjectByName(name)
   const tool=Object.assign(createBroom(),{rack,held:true,blowing:rack===1})
   const side=broomGround(x,z+2)===0?1:-1
   const actor={x,y:0,z:z+side*(rack?2:1),grounded:true,travel:0}
   const input={yaw:side===1?0:Math.PI,pitch:rack?-.7:-1.04}
   cam.position.set(x,1.7,actor.z)
   cam.rotation.set(input.pitch,input.yaw,0,'YXZ')
   const frame=t=>{scene.broomFrame(tool,cam,t,true,false,actor,input);scene.update(t,false)}
   frame(0)
   if(!rack)assert.ok(useBroom(tool,'sweep',x,actor.z,input.yaw,1000,1,0,undefined,.55,input.pitch))
   for(let j=1;j<=23;j++)frame(j/40)
   mesh.getMatrixAt(i,matrix)
   assert.ok(Math.hypot(matrix.elements[12]-x,matrix.elements[14]-z)>.12,name+' rack '+rack)
 }
})

test('litter reaches the bridge, lift doors, trailer aisle and lower deck on usable floor',()=>{
 const tower=groundPieces.filter(p=>serviceFloorHeight(p.x,p.z)===descent.bottom)
 const interior=groundPieces.filter(({x,z})=>Math.abs(x-homeX)<cabin.half && z>homeZ+cabin.front && z<homeZ+cabin.back)
 const exterior=groundPieces.filter(p=>!tower.includes(p)&&!interior.includes(p))
 assert.ok(groundPieces.length>=310 && groundPieces.length<=325,'about 70% of the original 453 pieces')
 assert.ok(exterior.filter(p=>Math.hypot(p.x-homeX,p.z)<11.6).length>=160)
 assert.ok(exterior.every(({x,z})=>clearDebrisSite(x,z,.13)&&z>-lift.entry))
 for(const [x,z] of [[25,-14],[18,-16],[11,-16],[5,-16],[0,-19],[0,-23],[0,-27]])
   assert.ok(exterior.filter(p=>Math.hypot(p.x-x,p.z-z)<3.6).length>=3,'coverage at '+[x,z])
 assert.ok(interior.length>=6)
 for(const p of interior)assert.ok(homeWalls.every(([x,z,w,d])=>
   Math.abs(p.x-homeX-x)>w/2+.1 || Math.abs(p.z-homeZ-z)>d/2+.1))
 assert.ok(tower.length>=53 && tower.length<=62)
 const scene=yardLitter(new MeshBasicMaterial()),matrix=new Matrix4()
 for(const p of tower){
   const mesh=scene.mesh.children.find(m=>m.userData.kind===p.kind)
   mesh.getMatrixAt(groundPieces.filter(t=>t.kind===p.kind).indexOf(p),matrix)
   assert.ok(Math.abs(matrix.elements[13]+deckHeight-descent.bottom)<.09)
 }
})
test('a broom and a blower can move real litter below the tower and beside the lift',()=>{
 for(const floor of [descent.bottom,0]){
   const p=groundPieces.find(({x,z})=>broomGround(x,z)===floor && broomGround(x,z+2)===floor &&
     (floor<0||z < -22))
   const b=Object.assign(createBroom(),{held:true})
   aimStroke(b,p.x,floor,p.z+1,0,-1.04)
   assert.ok(insideSweep(b,p.x,p.z))
   Object.assign(b,{rack:1,blowing:true,airPitch:-.64,z:p.z+2})
   assert.ok(blowerStrength(b,p.x,p.z)>0)
 }
})
test('entrance gust moves wrappers through the real doorway to safe garage floor',()=>{
 assert.ok(garageScraps.length>=9&&garageScraps.length<=15)
 for(const scrap of garageScraps){
  const first=garageScrapAt(scrap,0),last=garageScrapAt(scrap,120)
  const [,z0]=local(first[0],first[1]),[,z1]=local(last[0],last[1])
  if('arrival' in scrap){assert.ok(z0<shedFront-.24);assert.ok(z1>shedFront+.30)}
  for(let t=0;t<=40;t+=.25){
    const [x,z]=garageScrapAt(scrap,t)
    assert.ok(clearDebrisSite(x,z,scrap.size*.54),[x,z,t])
  }
 }
})
test('a garage wrapper slides in the same simulated blower flow as all yard litter',()=>{
 const scene=yardLitter(new MeshBasicMaterial()),cam=new PerspectiveCamera()
 const [x,z]=garageScrapAt(garageScraps[0],0),player=pivotPoint(shed,shed.x-.47,shedFront-.80)
 const yaw=Math.atan2(player[0]-x,player[1]-z)
 const b=Object.assign(createBroom(),{rack:1,held:true,blowing:true})
 const actor={x:player[0],y:deckHeight,z:player[1],grounded:true,travel:0}
 cam.position.set(actor.x,1.7+deckHeight,actor.z)
 const idx=garageLitterStart*36+17
 const p=scene.mesh.geometry.attributes.position
 const get=()=>new Vector3().fromBufferAttribute(p,idx)
 cam.rotation.set(-.61,yaw,0,'YXZ')
 scene.broomFrame(b,cam,0,true,false,actor,{yaw,pitch:-.61});scene.update(0,false)
 const start=get()
 cam.rotation.set(-.42,yaw,0,'YXZ')
 for(let n=1;n<80;n++){scene.broomFrame(b,cam,n/90,true,false,actor,{yaw,pitch:-.42});scene.update(n/90,false)}
 assert.ok(b.collected>=1)
 assert.ok(start.distanceTo(get())>.16,'visible wrapper moved, not only a score effect')
})
