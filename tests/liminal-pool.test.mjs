import test from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Vector3 } from 'three'
import { createLiminalPool } from '../src/shaft/layers/liminalPool.ts'
import { routeAt } from '../src/shaft/poolRoute.ts'

test('Expanded pool enclosing all six faces leaves both playable openings clear',()=>{
  const pool=createLiminalPool()
  pool.root.updateMatrixWorld(true)
  const shell=pool.root.getObjectByName('pool-ceramic')
  const hit=(p,d,far=400)=>new Raycaster(new Vector3(...p),new Vector3(...d),0,far).intersectObject(shell)[0]
  assert.equal(hit([12,-86,-660],[-1,0,0]).point.x,-64)
  assert.equal(hit([12,-86,-660],[1,0,0]).point.x,42)
  assert.equal(hit([12,-86,-660],[0,-1,0]).point.y,-104)
  assert.equal(hit([12,-86,-660],[0,1,0]).point.y,-42)
  for(const d of [[0,0,1],[0,0,-1]])assert.ok(hit([12,-86,-660],d))
  assert.equal(hit([-50,-73,-701],[-1,0,0],16),undefined,'single circular fan aperture behind grille')
  for(const [s,dir] of [[574,1],[812,-1]]){
    const site=routeAt(s)
    assert.equal(hit([site.x,site.y+1.7,-s-dir],[0,0,dir],2),undefined)
    assert.ok(hit([site.x,site.y+15,-s-dir],[0,0,dir],2))
  }
  pool.dispose()
})

test('Hall has no full-height columns or lane obstacles; pipe stays along the bottom',()=>{
  const pool=createLiminalPool()
  pool.root.updateMatrixWorld(true)
  for(const s of [620,672,716,790]){
    const ray=new Raycaster(new Vector3(12,-68,-s),new Vector3(-1,0,0),0,60)
    assert.equal(ray.intersectObject(pool.root,true).length,0,'old central column positions are clear')
  }
  const trunk=pool.root.getObjectByName('pool-pressure-trunk')
  assert.ok(trunk?.isMesh)
  trunk.geometry.computeBoundingBox()
  assert.ok(trunk.geometry.boundingBox.max.y < -89,'pipe is off playable centerline')
  assert.equal(trunk.geometry.boundingBox.max.x,0)
  pool.dispose()
})

test('Single 44m impeller reads behind a fixed grille; reduced motion freezes the wheel',()=>{
  const pool=createLiminalPool()
  const rotors=pool.root.children.filter(o=>o.name.startsWith('pool-rotor-'))
  assert.equal(rotors.length,1)
  assert.ok(pool.root.getObjectByName('pool-impeller-grille'))
  const rotor=rotors[0]
  assert.equal(rotor.position.y,-73);assert.equal(rotor.position.z,-701)
  assert.equal(rotor.userData.blades,3)
  pool.update(2,652,false)
  const angle=rotor.rotation.x
  pool.update(4,652,false)
  assert.ok(Math.abs(rotor.rotation.x-angle)>.05)
  pool.update(1,650,true);const calm=rotor.rotation.x
  pool.update(2,650,true);assert.equal(calm,rotor.rotation.x)
  pool.update(50,72,false);assert.equal(pool.root.visible,false)
  pool.update(51,650,false);assert.equal(pool.root.visible,true)
  let calls=0
  pool.root.traverse(o=>{if(o.isMesh)calls++})
  assert.ok(calls<=12,'shared hall batches, not separate meshes for each tile, bulb, rail or blade')
  pool.dispose()
})


test('Basin faces are tessellated: no giant triangles crossing the near plane at a grazing angle',()=>{
  const pool=createLiminalPool()
  const shell=pool.root.getObjectByName('pool-ceramic').geometry
  const p=shell.getAttribute('position'),index=shell.getIndex()
  const a=new Vector3(),b=new Vector3()
  let longest=0
  for(let i=0;i<index.count;i+=3)for(let k=0;k<3;k++){
    a.fromBufferAttribute(p,index.getX(i+k))
    b.fromBufferAttribute(p,index.getX(i+(k+1)%3))
    longest=Math.max(longest,a.distanceTo(b))
  }
  assert.ok(longest<24,`excessive polygon edge length: ${longest} metres`)
  pool.dispose()
})
