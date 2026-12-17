import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { islandDeck } from '../src/shaft/layers/islandDeck.ts'
import { starterFloor } from '../src/shaft/starter.ts'

const feet=[], rails=[], stone=new Batch(), deck=new Group()
islandDeck({stone,metal:{
  box(x,y,z,w,h,d){
    if(w===.148 && d===w)feet.push({x,y:y-h/2,z,r:w/2})
  },
  beam(a,b,r){rails.push({a,b,r})},
}})
stone.attach(deck,new MeshBasicMaterial())
const down=new Vector3(0,-1,0)
const ground=(x,z)=>new Raycaster(new Vector3(x,1,z),down).intersectObject(deck)[0]?.point.y

test('У каждой опоры все четыре угла башмака стоят на одной плите, включая лестницы',()=>{
  assert.ok(feet.length>60)
  for(const {x,y,z,r} of feet){
    for(const dx of [-r,r])for(const dz of [-r,r]){
      const u=x+dx,v=z+dz
      assert.ok(Math.abs(ground(u,v)-y)<.005,'Башмак за кромкой плиты: '+[x,y,z])
      assert.ok(!starterFloor(u,v),'Основание попало в проход: '+[u,v])
    }
  }
})

test('Оба края ригелей остаются над бетоном и не выступают на пешеходный путь',()=>{
  assert.ok(rails.length>120)
  for(const {a,b,r} of rails){
    const dx=b[0]-a[0],dz=b[2]-a[2],span=Math.hypot(dx,dz)
    assert.ok(span>.24,'Сдвоенные стойки: '+[a,b])
    for(const t of [0,.25,.5,.75,1])for(const edge of [-r,r]){
      const x=a[0]+dx*t-dz*edge/span,z=a[2]+dz*t+dx*edge/span
      assert.ok(ground(x,z)!=null,'Ригель за краем: '+[x,z])
      assert.ok(!starterFloor(x,z),'Ригель попал в проход: '+[x,z])
    }
  }
})
