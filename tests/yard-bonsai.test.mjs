import { deckHeight } from '../src/shaft/starter.ts'
import { yardWind } from '../src/shaft/layers/yardWind.ts'
import { frameHeight } from '../src/shaft/layers/treeWheels.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, DoubleSide, Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { yardTree, pivotPoint } from '../src/shaft/repairYard.ts'
import { yardBonsai } from '../src/shaft/layers/yardBonsai.ts'
import { droneView, flightDuration, landingDuration } from '../src/intro/flight.ts'

const { x, z, width, depth } = yardTree
const kit = { photos:new Batch(),stone:new Batch(), metal:new Batch(), foliage:new Batch(), posters:new Batch(), red:[], white:[] }
const tarp=new Batch()
yardBonsai(kit,tarp)
const planter = new Group(), tree = new Group()
const mat = new MeshBasicMaterial({side:DoubleSide})
kit.stone.attach(planter,mat)
kit.metal.attach(planter,mat)
tarp.attach(planter,mat)
kit.foliage.attach(tree,mat)

kit.photos.attach(planter,mat)
kit.posters.attach(planter,mat)

test('Лоток и ограждение помещаются в габариты, брезент закрывает часть верха и бока',()=>{
  const {min,max}=new Box3().setFromObject(planter)
  assert.ok(min.y>=-.01 && max.y>3 && max.y<3.7)
  assert.ok(min.x>=x-width/2-.01 && max.x<=x+width/2+.01)
  assert.ok(min.z>=z-depth/2-.01 && max.z<=z+depth/2+.01)
  const hit=(u,v,h,dx,dy,dz)=>new Raycaster(new Vector3(x+u,h,z+v), new Vector3(dx,dy,dz))
    .intersectObject(planter)[0]?.point
  let covered=0
  for(let i=0;i<20;i++){
    const p=hit((i-9.5)*.12,0,4,0,-1,0)
    if(p?.y>2.9)covered++
  }
  assert.ok(covered>=8 && covered<=12)
  assert.ok(hit(-2,-.33,2.52,1,0,0).x<x-1.18)
  assert.equal(hit(0,2,1.4,0,0,-1),undefined)
  assert.ok(hit(.54,0,2,0,-1,0).y>.55)
})

test('Дерево наклонено влево у основания, нижняя лапа растёт вправо, крона не касается крыши',()=>{
  const {min,max}=new Box3().setFromObject(tree)
  assert.ok(max.y>2.65 && max.y<2.97 && min.y>.5)
  assert.ok(max.x>x+1.12 && min.x<x-1.09)
  assert.ok(min.z>z-depth/2 && max.z<z+depth/2)
  const p=tree.children[0].geometry.attributes.position
  const elbow=[]
  for(let i=0;i<p.count;i++){
    // Сечение ствола ниже хвои свисающей правой ветки.
    if(Math.abs(p.getY(i)-1.2)<.04)elbow.push(p.getX(i)-x)
  }
  assert.ok(elbow.length>5 && Math.max(...elbow)<-.44)
})

test('Ограждение и крона не перекрывают камеру дрона и линию высадки', () => {
  const corner=pivotPoint(yardTree,0,0)
  const group=new Group()
  group.add(tree,planter)
  group.position.set(corner[0],frameHeight+deckHeight,corner[1])
  group.rotation.y=yardTree.yaw
  const b = new Box3().setFromObject(group).expandByScalar(.24)
  for(const portrait of [false,true]) for(let i=0;i<=120;i++) {
    for(const frame of [
      droneView(flightDuration*i/120,portrait),
      droneView(flightDuration,portrait,false,landingDuration*i/120),
    ]) assert.ok(frame.x>b.max.x || frame.x<b.min.x || frame.y>b.max.y ||
      frame.y<b.min.y || frame.z>b.max.z || frame.z<b.min.z)
  }
})

test('Кора и хвоя имеют собственные текстурные координаты, ткань отделена от рамы',()=>{
  const {uv,position}=tree.children[0].geometry.attributes
  let bark=0,needles=0
  for(let i=0;i<uv.count;i++){
    const u=uv.getX(i),v=uv.getY(i)
    if(u<=0 || u>=1)continue
    if(position.getY(i)<1.2 && v>.4)bark++
    if(position.getY(i)>1.5 && v<.35)needles++
  }
  assert.ok(bark>200 && needles>800)
  const cloth=new Box3().setFromBufferAttribute(planter.children[1].geometry.attributes.position)
  assert.ok(cloth.min.y>1.2 && cloth.min.y<1.4 && cloth.max.y>3.25)
})

test('Порывы общие у брезента и хвои, при уменьшении движения ткань замирает',()=>{
  const canvas=new MeshBasicMaterial(),leaves=new MeshBasicMaterial()
  const wind=yardWind(new Batch(),mat,leaves,canvas)
  const uniforms=material=>{
    const shader={uniforms:{},vertexShader:'#include <begin_vertex>'}
    material.onBeforeCompile(shader)
    return shader.uniforms
  }
  const a=uniforms(canvas),b=uniforms(leaves)
  assert.equal(a.gust,b.gust)
  assert.equal(a.windTime,b.windTime)
  wind.update(1.7,false)
  assert.ok(a.gust.value>0)
  assert.equal(a.windTime.value,1.7)
  wind.update(2,true)
  assert.equal(a.gust.value,0)
})
