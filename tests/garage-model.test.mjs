import test from 'node:test'
import assert from 'node:assert/strict'
import { garage as scene } from './garage-fixture.mjs'
import { print } from '../src/shaft/layers/garagePrints.ts'
import { receiver, repairShedSite as shed } from '../src/shaft/repairYard.ts'

test('Гараж из Sculta загружается в Three.js четырьмя материалами вместе с привязками света и радио', ()=>{
  assert.match(scene.userData.generator,/sculta/i)
  assert.deepEqual(scene.children.map(o=>o.name).sort(),['metal','photos','posters','stone'])
  assert.ok(scene.userData.bulbs.length>=27)
  const [u,,v]=scene.userData.dial
  assert.ok(Math.abs(u+shed.x-receiver.x+.137)<.001 && Math.abs(v+shed.z-receiver.z-.214)<.001)
  for(const {name,geometry} of scene.children){
    const {position,uv,color}=geometry.attributes
    assert.ok(position.count>0 && position.count===color.count)
    if(name!=='metal')assert.equal(uv.count,position.count)
    for(const attr of [position,color,uv].filter(Boolean))assert.ok(attr.array.every(Number.isFinite))
  }
})

test('На фасаде нет старой вывески или таблички с лотка бонсая',()=>{
  const {uv}=scene.getObjectByName('posters').geometry.attributes
  const [l,t,r,b]=print.specimen
  for(let i=0;i<uv.count;i++){
    const x=uv.getX(i)*1024, y=(1-uv.getY(i))*1024
    assert.ok(x<l-7 || x>r+7 || y<t-7 || y>b+7)
  }
})
