import assert from 'node:assert/strict'
import test from 'node:test'
import { Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { finalSaucer } from '../src/shaft/layers/finalSaucer.ts'
import { routeAt, end, exit } from '../src/shaft/route.ts'

test('Киевский зал имеет непрерывную широкую линзу над узкой остеклённой опорой',()=>{
  const geometry=[]
  const batch={quad(...args){geometry.push(args.slice(0,4))},box(){},beam(){}}
  finalSaucer({stone:batch,metal:{quad(){assert.fail('stone lens has no glazing overlays')},box(){assert.fail('stone plinth has no metal overlays')}}})
  const vertices=geometry.flat()
  const at=(y)=>vertices.filter(p=>Math.abs(p[1]-y)<.05)
  const width=p=>Math.max(...p.map(a=>a[0]))-Math.min(...p.map(a=>a[0]))
  assert.ok(at(-4.3).length>=96,'The dome rim is a continuous surface')
  assert.ok(width(at(-4.3))>34 && width(at(-15.2))<30)
  assert.ok(vertices.every(([x,y,z])=> -z<exit || -z>end || x>routeAt(-z).x+routeAt(-z).width/2+3))
})

test('the exposed Kyiv plinth stair joints have no duplicate front faces', () => {
  const stone=new Batch(),group=new Group(),material=new MeshBasicMaterial()
  finalSaucer({stone,metal:new Batch()})
  stone.attach(group,material)
  try {
    for(const x of [54.66,54.67,54.68]) {
      const probe = new Raycaster(new Vector3(x,-31.271,-994),new Vector3(0,0,-1),0,100)
      const hits = probe.intersectObject(group)
      assert.ok(hits.length)
      assert.ok(hits.length===1 || hits[1].distance-hits[0].distance>.01)
    }
  } finally {
    group.children[0].geometry.dispose()
    material.dispose()
  }
})
