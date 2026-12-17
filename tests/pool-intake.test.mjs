import test from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Vector3 } from 'three'
import { createPoolIntake } from '../src/shaft/layers/poolIntake.ts'
import { routeAt } from '../src/shaft/route.ts'

const eye=s=>new Vector3(routeAt(s).x,routeAt(s).y+1.7,-s)
test('Синие трубка и обечайка идут вдоль маршрута, оставляя живой просвет',()=>{
  const intake=createPoolIntake()
  const shell=intake.root.getObjectByName('intake-shell')
  assert.ok(shell)
  assert.ok(intake.root.getObjectByName('intake-phosphor'))
  assert.ok(intake.root.getObjectByName('intake-call-button'))
  intake.root.updateMatrixWorld(true)
  for(const s of [538,548,558,565]){
    for(const dir of [new Vector3(1,0,0),new Vector3(-1,0,0),new Vector3(0,1,0),new Vector3(0,-1,0)]){
      const hit=new Raycaster(eye(s),dir).intersectObject(shell)[0]
      assert.ok(hit && hit.distance>2.9 && hit.distance<3.25,'цельная стенка вокруг трубы '+s)
    }
  }
  intake.update(12,.4,100,false)
  assert.equal(intake.root.visible,false)
  intake.dispose()
})
test('Закрытые створки преграждают проход, раскрытые прячутся по бокам',()=>{
  const intake=createPoolIntake()
  const shutters=['intake-shutter-left','intake-shutter-right'].map(n=>intake.root.getObjectByName(n))
  assert.ok(shutters.every(Boolean))
  const origin=eye(567.5), ray=new Raycaster(origin,new Vector3(0,0,-1),0,3.8)
  const hits=()=>ray.intersectObjects(shutters,true)
  for(const input of [0,1,0]){
    intake.update(15,input,567.5,false)
    intake.root.updateMatrixWorld(true)
    assert.equal(hits().length>0,input===0)
  }
  // Никаких отдельных DrawCall на каждый болт/скобу или растущих буферов.
  let calls=0
  intake.root.traverse(m=>{if(m.isMesh)calls++})
  assert.ok(calls<13)
  intake.dispose()
})
