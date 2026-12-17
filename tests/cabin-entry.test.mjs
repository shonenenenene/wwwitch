import assert from 'node:assert/strict'
import test from 'node:test'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { cabin } from '../src/shaft/home.ts'
import { regions } from '../src/shaft/cabin/regions.ts'
import { cabinGeometry } from './cabin-fixture.mjs'

const mesh=new Mesh(cabinGeometry,new MeshBasicMaterial({side:DoubleSide}))
const top=(x,z)=>new Raycaster(new Vector3(x,.46,z),new Vector3(0,-1,0),0,.46).intersectObject(mesh)[0]
const inTile=(hit,[l,t,r,b])=>{
  const x=hit.uv.x*1024,y=(1-hit.uv.y)*1024
  return x>=l && x<=r && y>=t && y<=b
}

test('Вход: рифлёный настил, надпись коврика читается со двора, проход свободен',()=>{
  const front=cabin.front
  const deck=top(-.31,front-.224)
  assert.ok(deck && inTile(deck,regions.tread))
  const left=top(.32,front-.60),right=top(-.32,front-.60),low=top(0,front-.78)
  for(const sample of [left,right,low]){
    assert.ok(inTile(sample,regions.welcome))
    assert.ok(sample.point.y>deck.point.y && sample.point.y<.07)
  }
  // Текстура повёрнута на четверть оборота по часовой в атласе.
  assert.ok(left.uv.y>right.uv.y && low.uv.x<left.uv.x)
  for(const x of [-.3,0,.3]) for(let i=1;i<=13;i++)
    assert.ok((top(x,front-i*.1)?.point.y ?? 0)<.07)
})

test('У косяка пара низких ботинок: мысок, берец и два открытых верха',()=>{
  for(const [x,z,yaw] of [[.602,-.546,.112],[.769,-.46,-.08]]){
    const c=Math.cos(yaw),s=Math.sin(yaw)
    const sample=(u,v)=>top(x+u*c+v*s,cabin.front+z-u*s+v*c)
    const ankle=sample(0,.075)
    const toe=sample(0,-.104)
    assert.ok(ankle && toe && inTile(toe,regions.hide))
    assert.ok(toe.point.y>.107 && toe.point.y<.16)
    assert.ok(ankle.point.y>.2 && ankle.point.y<.285)
    for(const side of [-1,1])assert.ok(sample(side*.049,.075).point.y>ankle.point.y+.01)
  }
})

test('Мойка: на сатинированном дне приподнятая корзина со съёмной пробкой',()=>{
  const x=.755,z=.976
  const basin=new Raycaster(new Vector3(x-.13,1.04,z),new Vector3(0,-1,0)).intersectObject(mesh)[0]
  assert.ok(inTile(basin,regions.steel))
  const plug=new Raycaster(new Vector3(x,1.04,z),new Vector3(0,-1,0)).intersectObject(mesh)[0]
  assert.ok(plug.point.y>basin.point.y+.01 && plug.point.y<basin.point.y+.03)
})
