import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, MeshBasicMaterial, Raycaster, Vector3, Vector4 } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { createArc } from '../src/shaft/cableArc.ts'
import { blackDeck, canyon, faults } from '../src/shaft/layers/blackShaft.ts'
import { drain, routeAt } from '../src/shaft/route.ts'

test('Разряд ведёт по обрывам над настилом вплоть до водосброса',()=>{
  let station=43
  for(const f of faults){
    const s=-f.z
    const road=routeAt(s)
    assert.ok(s>station && s-station<=32,'Разрыв трассы перед '+s)
    assert.ok(Math.abs(f.x-road.x)<road.width/2 && Math.abs(f.x-road.x)<6)
    assert.ok(f.y>road.y+2 && f.y<road.y+3.3)
    station=s
  }
  assert.ok(drain-station<=6)
})

test('Из-за шлагбаума видны все четыре провода первой волны, включая дальний на повороте',()=>{
  const kit={stone:new Batch(),metal:new Batch()}
  const group=new Group(),material=new MeshBasicMaterial()
  blackDeck(kit)
  canyon(kit)
  kit.stone.attach(group,material)
  kit.metal.attach(group,material)
  for(const s of [44,48,52]){
    const eye=new Vector3(0,routeAt(s).y+1.68,-s)
    for(const f of faults.slice(0,4)){
      const dir=new Vector3(f.x,f.y,f.z).sub(eye)
      const ray=new Raycaster(eye,dir.clone().normalize(),0,dir.length()-.12)
      assert.equal(ray.intersectObject(group).length,0,'Закрыт обрыв '+(-f.z)+' из точки '+s)
    }
  }
  for(const mesh of group.children)mesh.geometry.dispose()
  material.dispose()
})

test('Поочерёдно горят четыре провода впереди, пятно света попадает точно в обрыв',()=>{
  for(let s=44;s<drain-4;s+=4){
    const light=new Vector4(0,0,0,0)
    const {mesh,update}=createArc(light)
    const seen=[]
    for(let i=0;i<80;i++){
      const cue=update(s,80+i/30,320,true)
      if(cue)assert.ok(Math.abs(s+cue.z)<=45)
      if(light.w<=0)continue
      assert.ok(mesh.visible)
      assert.equal(mesh.position.z,light.z)
      if(seen.at(-1)!==light.z)seen.push(light.z)
    }
    const ahead=faults.filter(f=>-f.z>=Math.min(s+3,drain-4)).slice(0,4)
    assert.deepEqual(seen,ahead.map(f=>f.z),'Ток прервался на '+s)
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
})

test('Между волнами редкие одиночные искры; нет постоянной подсветки и дублирования звука',()=>{
  const light=new Vector4(0,0,0,0)
  const {mesh,update}=createArc(light)
  let dark=0,sounds=0,flashes=0,lit=false
  for(let i=0;i<600;i++){
    const cue=update(49,i/60,320,true)
    if(cue)sounds++
    if(light.w>0 && !lit)flashes++
    lit=light.w>0
    if(!mesh.visible)dark++
  }
  assert.ok(dark>290 && flashes>=8 && flashes<=9)
  assert.ok(sounds>=2 && sounds<=flashes)
  assert.equal(update(49,10,320,false),undefined)
  assert.equal(mesh.visible,false)
  assert.equal(light.w,0)
  mesh.geometry.dispose()
  mesh.material.dispose()
})
