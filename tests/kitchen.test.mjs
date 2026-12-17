import test from 'node:test'
import assert from 'node:assert/strict'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { cabinGeometry } from './cabin-fixture.mjs'

const kitchen=new Mesh(cabinGeometry,new MeshBasicMaterial({side:DoubleSide}))
const ray=(from,dir,far)=>new Raycaster(new Vector3(...from),new Vector3(...dir),0,far)
  .intersectObject(kitchen)

test('Мойка: на бортике и внутри чаши нет двойных граней',()=>{
  for(const [x,z] of [[.733,.78],[.783,1.173],[.489,.962],[1.021,.996]]){
    const hits=ray([x,1.02,z],[0,-1,0],.075)
    assert.equal(hits.length,1,`Бортик: ${x}, ${z}`)
  }
  for(const dir of [[0,0,-1],[0,0,1],[1,0,0],[-1,0,0]]){
    const hits=ray([.739,.949,.989],dir,.32)
    assert.ok(hits.length>=2 && hits[1].distance-hits[0].distance>.005,'Внутренняя стенка')
  }
  const [bottom]=ray([.704,1.02,.939],[0,-1,0],.3)
  assert.ok(bottom.point.y>.74 && bottom.point.y<.79)
})

test('Умывальник: бачок и носик над центром слива, выше свободная стена',()=>{
  const front=(x,y)=>ray([x,y,.9],[0,0,1],.43)[0]
  assert.ok(front(.755,1.32)?.point.z<1.03)
  for(const sign of [-1,1]){
    assert.ok(front(.755+sign*.145,1.47)?.point.z<1.12)
    assert.equal(front(.755+sign*.17,1.47),undefined)
  }
  assert.ok(front(.755,1.66)?.point.z<1.16)
  assert.equal(front(.711,1.9),undefined)
})

test('Из кружки видны две ложки, четыре зубца вилки и столовый нож',()=>{
  const front=(x,y)=>ray([x,y,1.13],[0,0,1],.13)[0]
  assert.ok(front(.289,1.18) && front(.453,1.203),'Ложки по краям')
  const tips=[-.012,-.008,-.004,0,.004,.008,.012]
  assert.deepEqual(tips.map(dx=>!!front(.337+dx,1.177)),[true,false,true,false,true,false,true])
  assert.ok(front(.418,1.213),'Скруглённый конец ножа')
})
