import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { createDisposal } from '../src/shaft/layers/disposal.ts'
import { createPoolIntake } from '../src/shaft/layers/poolIntake.ts'
import { skyline } from '../src/shaft/layers/structures.ts'
import { turbinePair } from '../src/shaft/layers/turbine.ts'
import { swimProfile } from '../src/shaft/swim.ts'
import { routeAt, end, exit } from '../src/shaft/route.ts'

function scene(build){
  const kit={stone:new Batch(),metal:new Batch(),white:[],red:[]}
  const group=new Group(),material=new MeshBasicMaterial()
  build(kit)
  kit.stone.attach(group,material)
  kit.metal.attach(group,material)
  group.updateMatrixWorld(true)
  return {group,kit}
}

const under=new Group()
under.add(createPoolIntake(true).root,createDisposal().root)
under.updateMatrixWorld(true)
const {group:day}=scene(skyline)
test('Широкий вход в коллектор имеет сплошную обшивку и лампы, за ним стекло',()=>{
  const s=547,{x,eye,half}=swimProfile(s)
  assert.ok(half===7.2 && swimProfile(630).half===half)
  for(let i=0;i<18;i++){
    const a=2*Math.PI*(i+.33)/18
    const [hit]=new Raycaster(new Vector3(x,eye,-s),new Vector3(Math.cos(a),Math.sin(a),0),0,8)
      .intersectObject(under)
    assert.ok(hit && hit.distance>6.5,'Разрыв или преграда в трубе '+i)
  }
  const origin=routeAt(626)
  const ray=new Raycaster(new Vector3(origin.x,origin.y+1.7,-626),new Vector3(1,0,0),0,8)
  const hits=ray.intersectObject(under)
  assert.ok(hits.length && hits.every(h=>h.object.material.transparent))
})

test('Ось автотура и подход к террасе не пересекаются с декоративными конструкциями',()=>{
  const point=s=>{ const {x,y}=routeAt(s);return new Vector3(x,y+1.7,-s) }
  for(let s=535;s<end;s+=4){
    const from=point(s),dir=point(s+4).sub(from),len=dir.length()
    const hit=new Raycaster(from,dir.normalize(),0,len).intersectObject(s<exit?under:day)[0]
    assert.ok(!hit,'Камера встретила декорацию у отметки '+s)
  }
})

test('Две крыльчатки медленно двигаются только под водой, режим без движения фиксирует их',()=>{
  const pair=turbinePair(new MeshBasicMaterial())
  pair.update(0,648,false)
  const [a,b]=pair.group.children
  assert.ok(a.visible && !b.visible && a.position.x>routeAt(650).x+routeAt(650).width/2)
  const initial=a.rotation.x
  pair.update(3,648,false)
  assert.ok(a.rotation.x>initial)
  pair.update(7,648,true)
  const still=a.rotation.x
  pair.update(10,648,true)
  assert.equal(a.rotation.x,still)
  pair.update(11,760,false)
  assert.ok(b.visible && b.position.x<routeAt(760).x-routeAt(760).width/2)
  pair.update(12,910,false)
  assert.ok(!a.visible && !b.visible)
})
