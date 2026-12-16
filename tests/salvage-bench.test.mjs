import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { yardProps } from '../src/shaft/repairYard.ts'
import { salvageBench } from '../src/shaft/layers/salvageBench.ts'

const [x,z,width,depth] = yardProps.seat
const kit = { stone:new Batch(), metal:new Batch(), photos:new Batch() }
salvageBench(kit)
const bench = new Group()
for (const batch of Object.values(kit)) batch.attach(bench,new MeshBasicMaterial())

test('Лавка стоит на плите, подлокотники и спинка не выступают за коллизию', () => {
  const { min,max } = new Box3().setFromObject(bench)
  assert.ok(Math.abs(min.y)<.001 && max.y>.9 && max.y<1.1)
  assert.ok(min.x>=x-width/2-.001 && max.x<=x+width/2+.001)
  assert.ok(min.z>=z-depth/2-.001 && max.z<=z+depth/2+.001)
  assert.ok(max.x-min.x>=width-.12 && max.z-min.z>=depth-.16)
})

test('Со стороны бонсая открыт настил, спинка на противоположном краю', () => {
  for (const offset of [-.6,0,.6]) {
    const seat = new Raycaster(new Vector3(x+offset,1,z),new Vector3(0,-1,0))
    const [top] = seat.intersectObject(bench)
    assert.ok(top && top.point.y>.43 && top.point.y<.53)
    const back = new Raycaster(new Vector3(x+offset,.93,z+1),new Vector3(0,0,-1))
    const [rail] = back.intersectObject(bench)
    assert.ok(rail && rail.point.z<z-depth*.25)
  }
})

test('Деревянные подлокотники по обе стороны не загромождают место для сидения',()=>{
  for(const side of [-1,1]){
    const [top]=new Raycaster(new Vector3(x+side*1.12,1.3,z),new Vector3(0,-1,0)).intersectObject(bench)
    assert.ok(top && top.point.y>.64 && top.point.y<.81)
  }
})
