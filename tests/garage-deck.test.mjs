import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { garage } from './garage-fixture.mjs'
import { garageLight } from '../src/shaft/layers/garageLight.ts'
import { receiver, repairShedSite as shed } from '../src/shaft/repairYard.ts'
import { deckMechanism } from '../src/shaft/layers/turntable.ts'
import { vinyl } from '../src/shaft/vinyl.ts'

const body=garage.getObjectByName('metal')
const {position,_actuator}=body.geometry.attributes
const x=receiver.x-shed.x,z=receiver.z-shed.z

function rig(t){
  const c={createRadialGradient:()=>({addColorStop(){}}),fillRect(){}}
  globalThis.document={createElement:()=>({getContext:()=>c})}
  t.after(()=>delete globalThis.document)
  const model=new Group(),metal=new Mesh(body.geometry,new MeshBasicMaterial())
  model.add(metal)
  const tick=garageLight(model,garage.userData.bulbs,garage.userData.dial,new MeshBasicMaterial(),new MeshBasicMaterial())
  const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:''}
  metal.material.onBeforeCompile(shader)
  assert.match(shader.vertexShader,/_actuator/)
  return {tick,vertexShader:shader.vertexShader,...shader.uniforms}
}

test('Корпуса под полкой выше, подвижны только два диффузора, а не пищалки и панели',()=>{
  assert.equal(_actuator?.count,position.count)
  const sides=[0,0]
  for(let i=0;i<position.count;i++){
    if(_actuator.getX(i)!==2)continue
    const u=position.getX(i)-x,v=position.getZ(i)-z,h=position.getY(i)
    assert.ok(u<-.075 && Math.hypot(Math.abs(v)-.34,h-.972)<.06)
    sides[Number(v>0)]++
  }
  assert.ok(sides[0]>100 && sides[0]===sides[1])
  for(const sign of [-1,1]){
    const ray=new Raycaster(new Vector3(receiver.x+.065,1.165,receiver.z+sign*.34),new Vector3(0,-1,0))
    const y=ray.intersectObject(body)[0].point.y
    assert.ok(y>1.13 && y<1.15)
  }
})

test('Остриё на конце жёсткого тонарма идёт по канавкам пластинки, затем возвращается на упор',t=>{
  const {tick,armPose}=rig(t)
  const tip=new Vector3(0,Infinity,0)
  for(let i=0;i<position.count;i++){
    if(_actuator.getX(i)===1 && position.getY(i)<tip.y)tip.fromBufferAttribute(position,i)
  }
  const pivot=new Vector3(x+.061,1.011,z+.148)
  const distance=tip.distanceTo(pivot)
  const needle=()=>tip.clone().applyMatrix4(armPose.value)
  const radius=p=>Math.hypot(p.x-x+.03,p.z-z+.054)
  tick(0,false,null)
  assert.ok(radius(needle())>.21 && needle().y>.98)
  tick(.1,false,vinyl[0],{progress:0,bass:0})
  for(let i=0;i<=10;i++){
    tick(1+i,false,vinyl[0],{progress:i/10,bass:0})
    const p=needle()
    assert.ok(Math.abs(p.y-.975)<.001)
    assert.ok(Math.abs(distance-p.distanceTo(pivot))<.0001)
    assert.ok(Math.abs(radius(p)-(.144-.084*i/10))<.001)
  }
  const before=needle()
  tick(12,false,null)
  tick(12.17,false,null)
  const raised=needle()
  assert.ok(raised.y>before.y+.015)
  assert.ok(Math.hypot(raised.x-before.x,raised.z-before.z)<.004,'Сначала подъём без поворота')
  tick(12.37,false,null)
  assert.ok(needle().y>.99 && radius(needle())>radius(raised)+.05,'Отвод над диском')
  tick(13,false,null)
  assert.ok(radius(needle())>.21 && needle().y>.98)
})

test('Диффузор мягко следует басу, без быстрой вибрации при ровном звуке',t=>{
  const {tick,coneTravel,vertexShader}=rig(t)
  assert.match(vertexShader,/coneTravel\s*\*\s*weight/)
  const sample=(time,bass,reduced=false,record=vinyl[0])=>{
    tick(time,reduced,record,{progress:.5,bass})
    return coneTravel.value
  }
  sample(0,0)
  const on=Array.from({length:60},(_,i)=>sample((i+1)/60,1))
  assert.ok(on.every((v,i)=>v<=0 && v>=-.0012 && (!i || v<=on[i-1])))
  assert.ok(on[0]>-.00025 && on[59]<-.00065)
  const quiet=sample(1+1/60,0)
  assert.ok(quiet>on[59] && quiet<-.00045,'Плавный возврат, без скачка в тишине')
  for(let i=2;i<=60;i++)sample(1+i/60,0)
  assert.ok(Math.abs(coneTravel.value)<.00002)
  assert.equal(Math.abs(sample(3,1,true)),0)
  assert.equal(Math.abs(sample(4,1,false,null)),0)
})

test('У динамиков совпадает шов между неподвижным подвесом и диффузором',()=>{
  const front=x+.044-.109
  for (const sign of [-1,1]){
    const v=z+sign*.34
    const moving=new Set(),fixed=new Set()
    for(let i=0;i<position.count;i++){
      const d=Math.hypot(position.getY(i)-.972,position.getZ(i)-v)
      const depth=position.getX(i)-front
      if(Math.abs(d-.055)>.0002 || Math.abs(depth+.029)>.0002)continue
      const key=[position.getX(i),position.getY(i),position.getZ(i)].join(',')
      if(_actuator.getX(i)===2)moving.add(key)
      if(_actuator.getX(i)===0)fixed.add(key)
    }
    assert.equal(moving.size,24)
    assert.ok([...moving].every(point=>fixed.has(point)))
  }
})

test('Этикетка меняется только после подъёма иглы, при досрочном снятии не исчезает под ней',()=>{
  const {update,armPose}=deckMechanism()
  const a=vinyl[0], b=vinyl[1]
  assert.equal(update(0,false,a),a)
  update(1,false,a,{progress:.9,bass:0})
  assert.equal(update(2,false,b),a)
  assert.equal(update(2.2,false,b),b)
  assert.equal(update(2.32,false,null),b)
  assert.equal(update(2.5,false,null),b)
  assert.equal(update(2.9,false,null),null)
  assert.equal(update(3,true,a),a)
  const playing=armPose.value.clone()
  assert.equal(update(3,true,null),null)
  assert.ok(!armPose.value.equals(playing))
})
