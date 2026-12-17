import test from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Vector3 } from 'three'
import { garageClock } from '../src/shaft/layers/garageClock.ts'
import { clockDigits } from '../src/shaft/cabin/clock.ts'
import { garage } from './garage-fixture.mjs'
import { repairShedSite as shed, sideBenches } from '../src/shaft/repairYard.ts'

test('На старых положениях стрелок нет неподвижной геометрии, вал сохранён',()=>{
  const cy=1.919,cz=sideBenches.tea[1]+.925
  const face=(dy,dz)=>new Raycaster(
    new Vector3(shed.x,cy+dy,cz+dz),new Vector3(1,0,0),
  ).intersectObject(garage)[0]?.object.name
  assert.equal(face(-.056,-.0135),'posters')
  assert.equal(face(-.041,.066),'posters')
  assert.equal(face(0,0),'metal','Сохраняем объёмный центральный колпачок')
})

test('Гаражные стрелки совпадают с местным временем вагончика и догоняют его после паузы',()=>{
  const rotations=[],pictures=[],regions=[]
  const portrait={}
  const c=new Proxy({
    rotate:a=>rotations.push(a),
    drawImage:image=>pictures.push(image),
    rect:(...region)=>regions.push(region),
  },{get:(target,key)=>target[key]??(()=>{})})
  let updates=0
  const map={image:{getContext:()=>c},set needsUpdate(value){updates+=Number(value)}}
  const tick=garageClock(map,portrait)
  const day=(h,m,s)=>new Date(2026,11,17,h,m,s)
  const matches=(value,expectedHands)=>{
    tick(value)
    const [h,m]=clockDigits(value).split(':').map(Number)
    const actual=rotations.slice(-2)
    assert.ok(Math.abs(actual[0]-(h%12+m/60)*Math.PI/6)<1e-8)
    assert.ok(Math.abs(actual[1]-m*Math.PI/30)<1e-8)
    assert.deepEqual(actual.map(a=>[Math.round(Math.sin(a)*1000),Math.round(Math.cos(a)*1000)]),expectedHands)
  }
  matches(day(3,30,0),[[966,-259],[0,-1000]])
  assert.equal(updates,1)
  assert.deepEqual(pictures,[portrait])
  assert.deepEqual(regions,[[0,512,256,256]])
  const unchanged=rotations.length
  tick(day(3,30,59))
  assert.equal(rotations.length,unchanged)
  assert.equal(updates,1)
  matches(day(23,59,58),[[-9,1000],[-105,995]])
  matches(day(0,0,1),[[0,1000],[0,1000]])
  assert.equal(updates,3)
  assert.equal(pictures.length,3)
})
