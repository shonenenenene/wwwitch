import test from 'node:test'
import assert from 'node:assert/strict'
import { MeshBasicMaterial,Vector3,Matrix4,Quaternion } from 'three'
import { groundPieces } from '../src/shaft/layers/yardDebris.ts'
import { yardLitter,garageLitterStart } from '../src/shaft/layers/yardLitter.ts'
import { garageScraps } from '../src/shaft/layers/garageLitter.ts'
import { broomGround } from '../src/shaft/broomCollision.ts'

test('every one of the 24 actual products appears; metal is commonplace along the main walks',()=>{
 const branded=groundPieces.filter(p=>p.tile>=0)
 assert.deepEqual([...new Set(branded.map(p=>p.tile))].sort((a,b)=>a-b),Array.from({length:24},(_,i)=>i))
 for(let i=19;i<24;i++)assert.ok(branded.filter(p=>p.tile===i).length>=4,'four or more cans of each drink')
 const tins=groundPieces.filter(p=>p.kind===4||p.tile>=19)
 assert.ok(tins.length>=groundPieces.length*.22 && tins.length<groundPieces.length/3)
 for(const [x,z] of [[17.6,-1.7],[21.5,6.1],[31.8,5.1],[29,-6.5],[24.3,6.9]])
   assert.ok(tins.some(p=>Math.hypot(p.x-x,p.z-z)<2.1),'can visible near '+[x,z])
 assert.ok(tins.every(p=>broomGround(p.x,p.z)!==null))
})
test('packets, cartons, trays, metal and PET are batched by shape while print identity varies by instance',()=>{
 const root=yardLitter(new MeshBasicMaterial(),{value:0}).mesh
 const meshes=root.children.filter(m=>m.geometry?.getAttribute('brandTile'))
 assert.equal(meshes.length,5)
 assert.ok(meshes.every(m=>m.isInstancedMesh&&m.material===root.material&&m.geometry.index.count/3<=(m.userData.kind===10?200:130)))
 for(const m of meshes){
   const ids=m.geometry.getAttribute('brandTile')
   assert.equal(ids.count,m.count)
   const f=groundPieces.filter(p=>p.kind===m.userData.kind)
   assert.deepEqual([...ids.array],f.map(v=>v.tile))
   for(let i=0;i<f.length;i++){
     const mat=new Matrix4(),pos=new Vector3(),rot=new Quaternion(),size=new Vector3()
     m.getMatrixAt(i,mat);mat.decompose(pos,rot,size)
     assert.ok(Math.abs(pos.x-f[i].x)<.00001&&Math.abs(pos.z-f[i].z)<.00001)
     assert.ok(size.x>=.045&&size.x<=.4&&size.z>=.035&&size.z<=.41)
   }
 }
 assert.equal(root.geometry.index.count,(root.geometry.attributes.position.count/36)*8*3*6)
 const uv=root.geometry.getAttribute('uv'),ids=[]
 for(let i=0;i<garageLitterStart+garageScraps.length;i++){
   const u=uv.getX(i*36+12),v=uv.getY(i*36+12)
   ids.push(Math.floor(u*8)+Math.floor((1-v)*4)*8)
 }
 assert.ok(new Set(ids).size>=9)
 assert.ok(ids.every(i=>i>=0 && i<19 && i!==3))
 const bottle=root.getObjectByName('PET | LifeLine');assert.ok(bottle.count>=3)
})
