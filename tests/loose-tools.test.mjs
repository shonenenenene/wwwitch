import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { garage } from './garage-fixture.mjs'
import { Batch } from '../src/shaft/batch.ts'
import { cartTools, looseTools } from '../src/shaft/layers/looseTools.ts'
import { toolCase, yardProps } from '../src/shaft/repairYard.ts'

test('Инструменты лежат на ящиках и тележке, проходы свободны', () => {
  const mesh = new Group(), metal = new Batch()
  looseTools({metal})
  cartTools({metal})
  metal.attach(mesh, new MeshBasicMaterial())
  const p = mesh.children[0].geometry.attributes.position
  const surfaces = [
    [...yardProps.boxes,.524],
    [...yardProps.diagnostics,1.001],
  ]
  const base = surfaces.map(()=>Infinity)
  for(let i=0; i<p.count; i++) {
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i)
    const j=surfaces.findIndex(([cx,cz,w,d])=> Math.abs(x-cx)<=w/2+.01 && Math.abs(z-cz)<=d/2+.01)
    assert.ok(j>=0,'Без опоры '+[x,y,z])
    base[j]=Math.min(base[j],y)
  }
  surfaces.forEach((s,i)=>assert.ok(Math.abs(base[i]-s[4])<.001))
})

test('В гараже отвёртка и обе головки лежат на крышке ящика',()=>{
  const [x,z]=toolCase
  for(const [dx,dz] of [[-.12,.118],[-.138,-.106],[-.017,-.138]]){
    const ray=new Raycaster(new Vector3(x+dx,.65,z+dz),new Vector3(0,-1,0),0,.21)
    const hits=ray.intersectObject(garage)
    assert.ok(hits[0].point.y>.53 && hits[0].point.y<.58)
    assert.ok(hits.some(hit=>Math.abs(hit.point.y-.495)<.001))
  }
})
