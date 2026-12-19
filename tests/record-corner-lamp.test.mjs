import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { garage } from './garage-fixture.mjs'
import { Batch } from '../src/shaft/batch.ts'
import { receiver, sideBenches, repairShedSite as shed } from '../src/shaft/repairYard.ts'
import { addRecordDeskLamp, recordDeskAim, recordDeskClamp, recordDeskSource } from '../src/shaft/layers/recordDeskLamp.ts'
import { recordCorner, addRecordFloorLamp } from '../src/shaft/layers/recordFloorLamp.ts'

test('the freestanding record light fits between the stool and the corner, outside the entrance',()=>{
  const {x,z,radius,footRadius}=recordCorner
  const [sx,sz,sw,sd]=sideBenches.stool
  assert.ok(z<sz-shed.z && x>sx-shed.x)
  assert.ok(x+radius<shed.width/2-shed.wall/2 && z-radius> -shed.depth/2+shed.wall/2)
  assert.ok(x-radius>shed.opening/2)
  assert.ok(Math.hypot(Math.max(0,Math.abs(sx-shed.x-x)-sw/2),Math.max(0,Math.abs(sz-shed.z-z)-sd/2))>footRadius)
  const [,tz,,td]=sideBenches.tea
  assert.ok(z+radius<tz-shed.z-td/2)
})

test('the shade and stand share existing garage/lens batches with a modest triangle budget',()=>{
  const hardware=new Batch(), diffuser=new Batch(), scene=new Group(), mat=new MeshBasicMaterial()
  addRecordFloorLamp(hardware,diffuser)
  hardware.attach(scene,mat); diffuser.attach(scene,mat)
  assert.equal(scene.children.length,2)
  const [stand,glass]=scene.children.map(m=>m.geometry)
  stand.computeBoundingBox(); glass.computeBoundingBox()
  assert.ok(stand.boundingBox.min.y>=.034 && stand.boundingBox.min.y<.036)
  assert.ok(glass.boundingBox.min.y>.8 && glass.boundingBox.max.y<1.6)
  assert.ok(stand.index.count/3+glass.index.count/3<900)
  stand.dispose();glass.dispose();mat.dispose()
})

test('the floor shade clears the actual baked shed wall and interior front panel',()=>{
  const {x,z,radius}=recordCorner
  // Trace out from the shade with a 6.5 cm safety margin on its rim; the model is in metres.
  for(const height of [1.052,1.128,1.284]) for(let i=0;i<32;i++){
    const a=2*Math.PI*i/32
    const ray=new Raycaster(new Vector3(shed.x+x,height,shed.z+z),
      new Vector3(Math.cos(a),0,Math.sin(a)),0,radius+.065)
    const close=ray.intersectObject(garage)
    assert.equal(close.length,0,`interior clearance at ${height} m, sample ${i}`)
  }
})

test('the record lamp clamps to the actual motor bench at its ammeter end',()=>{
  const [x,y,z]=recordDeskClamp
  assert.ok(x>shed.bench[2]/2-.24)
  const top=new Raycaster(new Vector3(shed.x+x,y+.1,shed.z+z+.031),new Vector3(0,-1,0))
    .intersectObject(garage.getObjectByName('stone'))[0]?.point.y
  const apron=new Raycaster(new Vector3(shed.x+x,y-.25,shed.z+z+.051),new Vector3(0,1,0))
    .intersectObject(garage.getObjectByName('metal'))[0]?.point.y
  assert.ok(Math.abs(top-.95)<.001 && Math.abs(apron-.7535)<.001)
})

test('there is a clear path for the desk light to the platter and sleeve faces',()=>{
  const [x,y,z]=recordDeskSource
  const source=new Vector3(shed.x+x,y,shed.z+z)
  for(const [u,h,v] of [[receiver.x-.033,.974,receiver.z-.054],
    [receiver.x+.128,1.344,receiver.z],[receiver.x+.128,1.344,receiver.z+.13]]){
    const toward=new Vector3(u,h,v).sub(source)
    const ray=new Raycaster(source,toward.clone().normalize(),0,toward.length()-.02)
    assert.equal(ray.intersectObject(garage).length,0)
  }
})

test('the articulated record lamp has a closed rear housing and a front-facing diffuser',()=>{
  const shell=new Batch(),lens=new Batch(),lamp=new Group(),material=new MeshBasicMaterial()
  addRecordDeskLamp(shell,lens)
  shell.attach(lamp,material);lens.attach(lamp,material)
  const [hardware,glass]=lamp.children
  const p=new Vector3(...recordDeskSource)
  const aim=new Vector3(...recordDeskAim).sub(p).normalize()
  const across=new Vector3(0,1,0).cross(aim).normalize()
  const up=aim.clone().cross(across)
  for(let n=0;n<12;n++){
    const a=2*Math.PI*n/12
    const rear=p.clone().addScaledVector(aim,-.245).addScaledVector(across,.036*Math.cos(a))
      .addScaledVector(up,.036*Math.sin(a))
    const hood=new Raycaster(rear,aim,0,.122).intersectObject(hardware)[0]
    assert.ok(hood,`rear housing sample ${n}`)
  }
  const front=p.clone().addScaledVector(aim,.22).addScaledVector(across,.035)
  assert.ok(new Raycaster(front,aim.clone().negate(),0,.285).intersectObject(glass)[0])
  hardware.geometry.dispose();glass.geometry.dispose();material.dispose()
})
