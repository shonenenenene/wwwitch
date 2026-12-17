import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, DoubleSide, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { createPoolOutletGate, poolOutlet } from '../src/shaft/layers/poolOutlet.ts'
import { routeAt } from '../src/shaft/poolRoute.ts'
import { exit } from '../src/shaft/route.ts'

test('Из бассейна можно проплыть к рассвету, у галереи есть непрерывные стены и пол',()=>{
  const parts={stone:new Batch(),metal:new Batch(),white:[]}
  const group=new Group(), mat=new MeshBasicMaterial({side:DoubleSide})
  poolOutlet(parts)
  parts.stone.attach(group,mat)
  group.updateMatrixWorld(true)
  const eye=s=>{const r=routeAt(s);return new Vector3(r.x,r.y+1.7,-s)}
  for(let s=812;s<exit-2;s+=2){
    const from=eye(s+.01),delta=eye(s+1.99).sub(from)
    assert.equal(new Raycaster(from,delta.clone().normalize(),0,delta.length()).intersectObject(group).length,0)
    for(const direction of [new Vector3(-1,0,0),new Vector3(1,0,0),new Vector3(0,-1,0)]){
      const hit=new Raycaster(from,direction,0,25).intersectObject(group)[0]
      assert.ok(hit && hit.distance>1.3, 'Нет места для прохода или нет стены у s='+s)
    }
  }
  assert.ok(parts.white.length>=8)
})

test('Два щита перекрывают выход, пока насосная не подняла давление в байпасе',()=>{
  const gate=createPoolOutletGate()
  const at=routeAt(812)
  const ray=new Raycaster(new Vector3(at.x,at.y+1.7,-808),new Vector3(0,0,-1),0,8)
  const struck=(opening)=>{
    gate.update(0,opening,806)
    gate.root.updateMatrixWorld(true)
    return ray.intersectObject(gate.root).filter(hit=>hit.object.name==='outlet-shutter')
  }
  assert.ok(struck(0).length>0)
  assert.equal(struck(1).length,0)
  for(const name of ['outlet-pocket-left','outlet-pocket-right','outlet-status']) {
    assert.ok(gate.root.getObjectByName(name))
  }
  gate.dispose()
})
