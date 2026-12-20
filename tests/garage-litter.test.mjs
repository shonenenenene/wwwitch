import test from 'node:test'
import assert from 'node:assert/strict'
import { MeshBasicMaterial, PerspectiveCamera, Vector3 } from 'three'
import { garageScraps,garageScrapAt,clearDebrisSite } from '../src/shaft/layers/garageLitter.ts'
import { groundPieces } from '../src/shaft/layers/yardDebris.ts'
import { yardLitter,garageLitterStart } from '../src/shaft/layers/yardLitter.ts'
import { repairShedSite as shed,pivotPoint,shedFront } from '../src/shaft/repairYard.ts'
import { deckHeight } from '../src/shaft/starter.ts'
import { createBroom } from '../src/shaft/yardSweeping.ts'
const local=(x,z)=>pivotPoint(shed,x,z,true)
test('more scattered debris stays on clear portions of the yard and does not populate the cabin',()=>{
 assert.ok(groundPieces.length>=150 && groundPieces.length<=165)
 assert.ok(groundPieces.every(({x,z})=>clearDebrisSite(x,z,.13)))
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