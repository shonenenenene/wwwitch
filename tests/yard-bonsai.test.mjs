import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Group, MeshBasicMaterial } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { yardTree } from '../src/shaft/repairYard.ts'
import { yardBonsai } from '../src/shaft/layers/yardBonsai.ts'
import { droneView, flightDuration, landingDuration } from '../src/intro/flight.ts'

const { x, z, width, depth } = yardTree
const kit = { stone:new Batch(), metal:new Batch(), foliage:new Batch(), stencil:new Batch(), red:[], white:[] }
yardBonsai(kit)
const planter = new Group(), tree = new Group()
const mat = new MeshBasicMaterial()
kit.stone.attach(planter,mat)
kit.metal.attach(planter,mat)
kit.foliage.attach(tree,mat)

test('Кашпо совпадает с границами препятствия, крона оставляет проход вокруг ствола', () => {
  const { min, max } = new Box3().setFromObject(planter)
  for(const [a,b] of [[min.x,x-width/2],[max.x,x+width/2],[min.z,z-depth/2],[max.z,z+depth/2]]) {
    assert.ok(Math.abs(a-b)<.001)
  }
  for(const { geometry } of tree.children) {
    const p = geometry.attributes.position
    for(let i=0;i<p.count;i++) {
      if(p.getY(i)<2.05) {
        assert.ok(Math.abs(p.getX(i)-x)<width/2 && Math.abs(p.getZ(i)-z)<depth/2)
      }
    }
  }
})

test('Силуэт взрослого бонсая читается над вагончиком и с обеих дорожек', () => {
  const { min, max } = new Box3().setFromObject(tree)
  assert.ok(max.y>=3.95 && max.y<=4.3)
  assert.ok(max.x-min.x>=4.3 && max.x-min.x<=5)
  assert.ok(min.z<z-1.3 && max.z>z+1.3)
})

test('Переднее дерево не перекрывает камеру дрона и линию высадки', () => {
  const b = new Box3().setFromObject(tree).expandByScalar(.24)
  for(const portrait of [false,true]) for(let i=0;i<=120;i++) {
    for(const frame of [
      droneView(flightDuration*i/120,portrait),
      droneView(flightDuration,portrait,false,landingDuration*i/120),
    ]) assert.ok(frame.x>b.max.x || frame.x<b.min.x || frame.y>b.max.y ||
      frame.y<b.min.y || frame.z>b.max.z || frame.z<b.min.z)
  }
})
