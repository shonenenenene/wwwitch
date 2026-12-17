import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, DoubleSide, Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { yardProps } from '../src/shaft/repairYard.ts'

test('стальная крышка контейнера несёт инструмент, бочка остаётся в пределах прежней коллизии',async()=>{
  const {salvagedCase,serviceBarrel}=await import('../src/shaft/layers/yardSupplies.ts')
  const [x,z,w,d]=yardProps.boxes, [bx,bz,bw,bd]=yardProps.barrel
  const mesh=fn=>{
    const group=new Group(), batch=new Batch()
    fn(batch)
    batch.attach(group,new MeshBasicMaterial({side:DoubleSide}))
    return group
  }
  const cap=mesh(salvagedCase), drum=mesh(serviceBarrel)
  const bounds=new Box3().setFromObject(cap)
  assert.ok(bounds.min.x>=x-w/2-.001 && bounds.max.x<=x+w/2+.001)
  assert.ok(bounds.min.z>=z-d/2-.001 && bounds.max.z<=z+d/2+.001)
  const [top]=new Raycaster(new Vector3(x,1,z),new Vector3(0,-1,0)).intersectObject(cap)
  assert.ok(Math.abs(top.point.y-.524)<.001)
  const bar=new Box3().setFromObject(drum)
  assert.ok(bar.min.x>=bx-bw/2-.001 && bar.max.x<=bx+bw/2+.001)
  assert.ok(bar.max.z<=bz+bd/2+.001)
  const pos=drum.children[0].geometry.attributes.position
  for(let i=0;i<pos.count;i++) if(pos.getY(i)<1.07) assert.ok(pos.getZ(i)>=bz-bd/2-.001)
  const center=point=>new Raycaster(new Vector3(...point),new Vector3(0,-1,0)).intersectObject(drum)[0]
  assert.ok(center([bx+.176,2,bz-.104]).point.y>1.085,'Крышка с пробкой не детализирована')
})
