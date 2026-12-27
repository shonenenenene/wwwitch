import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { NodeIO } from '@gltf-transform/core'
import { EXTMeshoptCompression } from '@gltf-transform/extensions'
import { MeshoptDecoder } from 'meshoptimizer'
import { DoubleSide, Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { createPoolIntake } from '../src/shaft/layers/poolIntake.ts'
import { plungePool, poolPortal } from '../src/shaft/layers/plungePool.ts'
import { jetsGeometry } from '../src/shaft/layers/outfall.ts'
import { glassView, stoneMotion } from '../src/shaft/layers/colossi.ts'
import { drainCenter, exit, inletAxis, routeAt, stairTop, waterfall, waterLevel } from '../src/shaft/route.ts'
import { neutral, spawn, step } from '../src/shaft/motion.ts'

function cast(scene,origin,direction,far){
  return new Raycaster(new Vector3(...origin),new Vector3(...direction).normalize(),0,far)
    .intersectObject(scene,true)[0]
}

test('The intake floor surrounds a clear vertical bore which turns into the service pipe',()=>{
  const inlet=createPoolIntake(true)
  inlet.root.updateMatrixWorld()
  assert.equal(cast(inlet.root,[0,-38,-drainCenter],[0,-1,0],23),undefined)
  for(let j=0;j<24;j++){
    const a=(j+.2)*Math.PI/12
    const hit=cast(inlet.root,[11*Math.cos(a),-38,-drainCenter+11*Math.sin(a)],[0,-1,0],12)
    assert.equal(hit?.object.name,'intake-ironwork')
  }
  for(let s=520;s<535;s+=.5){
    const {y,z,bend}=inletAxis(s)
    const eye=[0,y,z]
    for(const direction of [[1,0,0],[-1,0,0],[0,Math.sin(bend),-Math.cos(bend)],[0,-Math.sin(bend),Math.cos(bend)]]){
      assert.equal(cast(inlet.root,eye,direction,4),undefined)
      if(s>522)assert.ok(cast(inlet.root,eye,direction,8))
    }
  }
  assert.ok(Math.abs(inletAxis(535).y-routeAt(535).y-1.7)<1e-6)
  inlet.dispose()
})

test('The swivel lifts and follows through the glass. Sand and shake arrive in short bursts',()=>{
  const start=stoneMotion(640,false),end=stoneMotion(773,false)
  assert.ok(end.yaw<start.yaw-1.2 && end.pitch<start.pitch-.4 && end.lift>4)
  assert.ok(Math.abs(glassView(646.6,false).shake)>.6 && stoneMotion(649,false).dust>.75)
  let shaken=0
  for(let s=590;s<800;s+=.5){
    const m=stoneMotion(s,false)
    if(Math.abs(m.shake)>.08)shaken++
    assert.ok(m.yaw>=stoneMotion(s+.1,false).yaw)
    assert.deepEqual(glassView(s,true),{yaw:0,pitch:0,shake:0})
    assert.deepEqual(stoneMotion(s,true),stoneMotion(590,true))
  }
  assert.ok(shaken>5 && shaken<50)
  assert.ok(glassView(616,false).yaw>0 && glassView(710,false).yaw< -1)
})

test('There is exactly one connected water surface at each of the five dam outlets',()=>{
  const geo=jetsGeometry(),pos=geo.attributes.position,idx=geo.index.array
  const links=Array.from({length:pos.count},(_,i)=>i)
  const root=i=>links[i]===i?i:(links[i]=root(links[i]))
  for(let i=0;i<idx.length;i+=3){
    links[root(idx[i+1])]=root(idx[i])
    links[root(idx[i+2])]=root(idx[i])
  }
  const parts=new Map()
  for(let i=0;i<pos.count;i++){
    const k=root(i),y=pos.getY(i),z=pos.getZ(i)
    const bounds=parts.get(k)??{min:Infinity,max:-Infinity}
    bounds.min=Math.min(y,bounds.min)
    bounds.max=Math.max(z,bounds.max)
    parts.set(k,bounds)
  }
  assert.equal(parts.size,5)
  for(const b of parts.values())assert.ok(b.min<waterLevel-2 && b.max> -waterfall.lip)
  geo.dispose()
})

test('The tank encloses the landing, leaving the pipe mouth and stair path unobstructed',()=>{
  const scene=new Group(),stone=new Batch(),metal=new Batch()
  plungePool(stone)
  poolPortal({stone,metal})
  for(const b of [stone,metal])b.attach(scene,new MeshBasicMaterial({side:DoubleSide}))
  scene.updateMatrixWorld()
  const origin=[0,-14,-850]
  for(const d of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,-1],[0,0,1]]){
    assert.ok(cast(scene,origin,d,46))
  }
  assert.equal(cast(scene,[0,routeAt(waterfall.lip).y+1.7,-837],[0,0,1],20),undefined)
  for(let s=exit-1;s<=stairTop;s+=.5){
    const {width,y}=routeAt(s)
    for(const side of [-.4,0,.4])assert.equal(cast(scene,[width*side,y+1.7,-s],[0,0,-1],1),undefined)
  }
})

test('An idle player goes below the pool, resurfaces gradually, and can reach the open promenade',()=>{
  const p=spawn(11),input=neutral()
  const tick=n=>{for(let i=0;i<n;i++)step(p,input,1/60)}
  tick(300)
  assert.equal(-p.z,waterfall.pool)
  const bottom=p.y
  tick(60)
  assert.ok(p.y>bottom+1 && p.y+1.7<waterLevel)
  tick(240)
  assert.ok(p.y+1.7>waterLevel && p.y<waterLevel)
  input.forward=1
  tick(480)
  assert.ok(-p.z>stairTop && p.grounded)
})

test('Both detailed meshes decode offline and the monument retains its photographed shading',async()=>{
  await MeshoptDecoder.ready
  const io=new NodeIO().registerExtensions([EXTMeshoptCompression]).registerDependencies({'meshopt.decoder':MeshoptDecoder})
  const src=await readFile(new URL('../src/shaft/layers/colossi.glb',import.meta.url))
  const doc=await io.readBinary(src)
  const meshes=doc.getRoot().listMeshes()
  for(const name of ['Cyprus','Volgograd']){
    const p=meshes.find(m=>m.getName()===name).listPrimitives()[0]
    const points=p.getAttribute('POSITION')
    assert.ok(points.getArray().every(Number.isFinite))
    assert.ok(points.getMax([])[1]-points.getMin([])[1]>.95)
    assert.ok(p.getIndices().getCount()>45000)
    if(name==='Volgograd')assert.ok(p.getAttribute('COLOR_0').getMin([])[0]<p.getAttribute('COLOR_0').getMax([])[0])
  }
})
