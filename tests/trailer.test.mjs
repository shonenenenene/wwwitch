import test from 'node:test'
import assert from 'node:assert/strict'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { cabinGeometry, metadata } from './cabin-fixture.mjs'
import { clockDigits } from '../src/shaft/cabin/clock.ts'
import { cabin, furniture, porch, shelfClock } from '../src/shaft/home.ts'
import { regions } from '../src/shaft/cabin/regions.ts'

test('Обивка на сиденье и спинке совпадает, дверца без фотографии, на столике есть предмет',()=>{
  const mesh=new Mesh(cabinGeometry,new MeshBasicMaterial({side:DoubleSide}))
  const hit=(from,dir)=>new Raycaster(new Vector3(...from),new Vector3(...dir)).intersectObject(mesh)[0]
  const hasUV=({uv},[l,t,r,b])=>uv.x*1024>=l && uv.x*1024<=r && (1-uv.y)*1024>=t && (1-uv.y)*1024<=b
  const [x,z]=furniture.sofa
  assert.ok(hasUV(hit([x,1,z],[0,-1,0]),regions.roses))
  assert.ok(hasUV(hit([x,.88,.13],[0,0,1]),regions.roses))
  assert.ok(!hasUV(hit([furniture.wardrobe[0]-.64,1.3,0],[0,0,-1]),regions.mirror))
  const [u,v]=furniture.endTable
  assert.ok(v<-.9 && hit([u,1.6,v],[0,-1,0]).point.y>.87)
  mesh.material.dispose()
})

test('Из двора через открытый проём видна кухня, а вдоль вагончика свободен проход', () => {
  const geometry = cabinGeometry
  assert.equal(metadata.generator,'sculta-3d')
  assert.ok(geometry.index.count/3 < 65000)
  assert.equal(geometry.attributes.position.count,geometry.attributes.color.count)
  const mesh = new Mesh(geometry,new MeshBasicMaterial({side:DoubleSide}))
  const cast = (origin, direction) => new Raycaster(new Vector3(...origin), new Vector3(...direction))
    .intersectObject(mesh)[0].point
  try {
    assert.ok(geometry.attributes.position.array.every(Number.isFinite))
    assert.ok(geometry.attributes.uv.array.every(v => v >= 0 && v <= 1))
    // Столешница не должна перекрывать чашу; передняя кромка сиденья плавно поднимается.
    const heightAt = (x,z) => cast([x,1.1,z],[0,-1,0]).y
    const basin = heightAt(.68,.95)
    assert.ok(basin > .7 && heightAt(.4,.95) - basin > .12)
    const [sx,sz,,depth] = furniture.sofa
    const front = sz - depth/2
    assert.ok(heightAt(sx,front+.04) < heightAt(sx,front+.1) - .01)
    for (const x of [-cabin.door/2, 0, cabin.door/2]) {
      const first = cast([x,.72,porch.end-.5],[0,0,1])
      assert.ok(Math.abs(first.z - furniture.kitchen[1]) < .5)
      const exit = new Raycaster(new Vector3(x,1.7,0), new Vector3(0,0,-1),0,-porch.end-.1)
      assert.equal(exit.intersectObject(mesh).length,0)
    }
    for (const sign of [-1,1]) {
      const end = cast([0,1.65,0],[sign,0,0])
      assert.ok(Math.abs(end.x) > cabin.half-.25)
    }
  } finally {
    geometry.dispose()
    mesh.material.dispose()
  }
})

test('Часы показывают местное время, включая секунды и смену суток',()=>{
  assert.equal(clockDigits(new Date(2026,11,16,23,59,59)),'23:59:59')
  assert.equal(clockDigits(new Date(2026,11,16,0,0,0)),'00:00:00')
  assert.equal(clockDigits(new Date(2026,11,16,7,5,4)),'07:05:04')
})

test('Экран часов повёрнут в комнату и прилегает к рамке, папки возвышаются над коробкой',()=>{
  const mesh=new Mesh(cabinGeometry,new MeshBasicMaterial({side:DoubleSide}))
  const {x,y,z,yaw,offset}=shelfClock
  assert.ok(yaw>.25 && yaw<.9)
  const dir=new Vector3(Math.sin(yaw),0,Math.cos(yaw))
  for(const u of [-.09,0,.09]){
    const face=new Vector3(x+u*dir.z,y,z-u*dir.x).addScaledVector(dir,-.3)
    const [rim]=new Raycaster(face,dir).intersectObject(mesh)
    const gap=rim.distance-(.3-offset)
    assert.ok(gap>0 && gap<.005)
    const lowerEdge=face.clone().addScaledVector(dir,.3-offset)
    lowerEdge.y-=.036
    const eye=new Vector3(3.18,1.6,-.1)
    const ray=new Raycaster(eye,lowerEdge.clone().sub(eye).normalize(),0,eye.distanceTo(lowerEdge))
    assert.equal(ray.intersectObject(mesh).length,0,'Полка закрывает нижнюю часть цифр')
  }
  const [u,v]=furniture.endTable
  for(const dz of [-.09,0,.09]){
    const [file]=new Raycaster(new Vector3(u,1.55,v+dz),new Vector3(0,-1,0)).intersectObject(mesh)
    assert.ok(file.point.y>1.085 && file.point.y<1.225)
  }
  mesh.material.dispose()
})
