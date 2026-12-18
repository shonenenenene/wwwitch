import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { garageLight } from '../src/shaft/layers/garageLight.ts'
import { vinyl } from '../src/shaft/vinyl.ts'
import { garage as scene } from './garage-fixture.mjs'
import { print } from '../src/shaft/layers/garagePrints.ts'
import { receiver, repairShedSite as shed, sideBenches } from '../src/shaft/repairYard.ts'

test('Гараж из Sculta загружается в Three.js четырьмя материалами вместе с привязками света и проигрывателя', ()=>{
  assert.match(scene.userData.generator,/sculta/i)
  assert.deepEqual(scene.children.map(o=>o.name).sort(),['metal','photos','posters','stone'])
  const {bulbs}=scene.userData
  assert.equal(bulbs.length,24) // only the two actual wire strands, no floating workbench markers
  assert.ok(bulbs.every(([, ,z])=>Math.abs(z-1.39)>.05))
  const [u,,v]=scene.userData.dial
  assert.ok(Math.abs(u+shed.x-receiver.x+.137)<.001 && Math.abs(v+shed.z-receiver.z-.214)<.001)
  for(const {name,geometry} of scene.children){
    const {position,uv,color}=geometry.attributes
    assert.ok(position.count>0 && position.count===color.count)
    if(name!=='metal')assert.equal(uv.count,position.count)
    for(const attr of [position,color,uv].filter(Boolean))assert.ok(attr.array.every(Number.isFinite))
  }
})

function printFaces(region){
  const {uv}=scene.getObjectByName('posters').geometry.attributes
  const [l,t,r,b]=region
  let corners=0
  for(let i=0;i<uv.count;i++){
    const u=uv.getX(i)*1024, v=(1-uv.getY(i))*1024
    if((u===l || u===r) && (v===t || v===b)) corners++
  }
  return corners/4
}

test('В гараже одна шкала амперметра и один шильдик двигателя',()=>{
  assert.equal(printFaces(print.gauge),0,'Старые парные шкалы остались на панели')
  for(const name of ['ammeter','serial'])assert.equal(printFaces(print[name]),1,name)
})

test('По обе стороны от пластинки есть колонки, на диске выступает шпиндель',()=>{
  const {x,z}=receiver
  const top=(dx,dz)=>new Raycaster(new Vector3(x+dx,1.15,z+dz),new Vector3(0,-1,0))
    .intersectObject(scene.getObjectByName('metal'))[0]?.point.y
  const rim=top(-.03,-.19), pin=top(-.03,-.054)
  assert.ok(rim>.9 && rim<1 && pin>rim+.005)
  for(const sign of [-1,1]){
    assert.ok(top(.065,sign*.34)>1.07)
    assert.ok(top(.065,sign*.25)<.9,'Колонки стоят отдельно от проигрывателя')
  }
})

test('На диске видна круглая этикетка, на колонках отдельные шильдики',()=>{
  const {x,z}=receiver
  const hit=new Raycaster(new Vector3(x-.03,1.15,z-.084),new Vector3(0,-1,0)).intersectObject(scene)[0]
  assert.equal(hit.object.name,'posters')
  const [l,t,r,b]=print.vinyl
  assert.ok(Math.abs(hit.uv.x*1024-(l+(r-l)*.4))<.5)
  assert.ok(Math.abs((1-hit.uv.y)*1024-(t+b)/2)<.5)
  assert.equal(printFaces(print.edifier),2)
})

test('У станка нет старого плаката, коробка под столом маркирована',()=>{
  assert.equal(printFaces([688,132,1020,508]),0)
  assert.equal(printFaces(print.carton),1)
  assert.equal(printFaces(print.handling),1)
  const [x,z]=sideBenches.press
  const ray=new Raycaster(new Vector3(x+.156,1.19,z-.377),new Vector3(0,1,0))
  const tip=ray.intersectObject(scene)[0].point.y
  assert.ok(tip>1.21 && tip<1.239,'Коническая вершина сверла должна висеть над отверстием стола')
})

test('Этикетка делает оборот за 1,8 с и замирает при паузе или reduced motion',t=>{
  const ctx={createRadialGradient:()=>({addColorStop(){}}),fillRect(){}}
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  t.after(()=>delete globalThis.document)
  const posters=new MeshBasicMaterial(), garage=new Group()
  const face=new Mesh(scene.getObjectByName('posters').geometry,posters)
  garage.add(face)
  const tick=garageLight(garage,scene.userData.bulbs,scene.userData.dial,posters,new MeshBasicMaterial())
  const shader={uniforms:{},vertexShader:'#include <uv_vertex>',fragmentShader:''}
  face.material.onBeforeCompile(shader)
  const spin=shader.uniforms.vinylSpin.value
  tick(0,false,vinyl[0])
  tick(.45,false,vinyl[0])
  assert.ok(Math.abs(spin.x)<1e-6 && spin.y>.99)
  tick(1,true,vinyl[0])
  tick(2,false,null)
  tick(3,false,vinyl[0])
  assert.ok(Math.abs(spin.x)<1e-6 && spin.y>.99)
  tick(4.35,false,vinyl[0])
  assert.ok(spin.x>.99 && Math.abs(spin.y)<1e-6)
})

test('На фасаде нет старой вывески или таблички с лотка бонсая',()=>{
  const {uv}=scene.getObjectByName('posters').geometry.attributes
  const [l,t,r,b]=print.specimen
  for(let i=0;i<uv.count;i++){
    const x=uv.getX(i)*1024, y=(1-uv.getY(i))*1024
    assert.ok(x<l-7 || x>r+7 || y<t-7 || y>b+7)
  }
})
