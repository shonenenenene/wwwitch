import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { repairShedSite as shed, shedFront, yardProps } from '../src/shaft/repairYard.ts'
import { repairShed } from '../src/shaft/layers/repairShed.ts'
import { workshop } from '../src/shaft/layers/workshop.ts'
import { serviceCourt } from '../src/shaft/layers/serviceCourt.ts'

const space = new Group()
const stone = new Batch(), metal = new Batch()
repairShed({ stone, metal })
for (const batch of [stone, metal]) batch.attach(space, new MeshBasicMaterial())
const cast = (from, dir) => new Raycaster(new Vector3(...from), new Vector3(...dir))
  .intersectObject(space)[0]?.point

test('open bay is walkable all the way to the repair bench', () => {
  const [x,z,width,depth] = shed.bench
  for (const dx of [0, -.48*shed.opening, .48*shed.opening]) {
    for (const y of [.08, .9, 1.7, 2.25]) {
      const first = cast([shed.x+dx,y,shedFront-1], [0,0,1])
      assert.ok(first && first.z >= z-depth/2-.001)
    }
  }
  for (const dx of [0, -.48*width, .48*width]) {
    const top = cast([x+dx,.9,shed.z],[0,0,1])
    assert.ok(top && Math.abs(top.z-(z-depth/2)) < .001)
  }
})

test('repair shed encloses the bench on three sides and under a pitched tin roof', () => {
  const { x,z,width,wall } = shed
  for (const sign of [-1,1]) {
    const side = cast([x,1.7,z],[sign,0,0])
    assert.ok(side && Math.abs(Math.abs(side.x-x)-width/2) <= wall)
    const jamb = cast([x+sign*(shed.opening+.2)/2,1.7,z],[0,0,-1])
    assert.ok(jamb && Math.abs(jamb.z-shedFront) <= wall)
  }
  const front = cast([x,4,shedFront],[0,-1,0])
  const rear = cast([x,4,shed.bench[1]],[0,-1,0])
  assert.ok(front && rear && front.y > rear.y && rear.y > 2.35)
  assert.ok(cast([x,1.7,z],[0,1,0]), 'ceiling must be visible from inside')
})

function details(draw) {
  const group=new Group()
  const kit={metal:new Batch(),photos:new Batch(),posters:new Batch()}
  draw(kit)
  for(const batch of Object.values(kit))batch.attach(group,new MeshBasicMaterial())
  return group
}

test('Гирлянды выше камеры в прыжке, рабочие столы по сторонам от прохода',()=>{
  const bulbs=[]
  const garage=details(kit=>workshop(kit,bulbs))
  assert.ok(bulbs.length>=20 && bulbs.every(([,y])=>y>2.25))
  for (const dx of [-.97,0,.97]) {
    for(const y of [.23,.89,1.66,2.2]){
      const ray=new Raycaster(new Vector3(shed.x+dx,y,shedFront-.24),new Vector3(0,0,1),0,3.54)
      assert.equal(ray.intersectObject(garage).length,0)
    }
  }
  for(const s of [-1,1]){
    const ray=new Raycaster(new Vector3(shed.x,1.5,shed.z-.63),new Vector3(s,0,0))
    const hit=ray.intersectObject(garage)[0]
    assert.ok(hit && hit.distance>1.2 && hit.distance<2)
  }
})

test('У доски объявлений читаемая сторона обращена во двор, сверху открыто',()=>{
  const yard=details(serviceCourt)
  const [x,z]=yardProps.board
  const side=new Raycaster(new Vector3(x+1.6,2.15,z),new Vector3(-1,0,0),0,2)
  const hit=side.intersectObject(yard)[0]
  assert.ok(hit && hit.object===yard.children[2] && hit.point.x>x)
  const top=new Raycaster(new Vector3(x,10,z),new Vector3(0,-1,0))
  assert.ok(top.intersectObject(yard)[0].point.y<2.6)
})
