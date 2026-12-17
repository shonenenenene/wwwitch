import test from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Vector3 } from 'three'
import { garage } from './garage-fixture.mjs'
import { regions } from '../src/shaft/cabin/regions.ts'
import { sideBenches, repairShedSite as shed } from '../src/shaft/repairYard.ts'

test('На месте календаря и трёх бумажек с красными метками в гараже видна обшивка',()=>{
  const [,z]=sideBenches.tea
  const samples=[[1.99,.18],[1.68,.46]]
  for(let i=0;i<3;i++)for(const y of [1.32,1.49])samples.push([y,.07+i*.167])
  const [l,t,r,b]=regions.birch
  for(const [y,dz] of samples){
    const hit=new Raycaster(new Vector3(shed.x,y,z+dz),new Vector3(1,0,0)).intersectObject(garage)[0]
    assert.equal(hit.object.name,'photos')
    const u=hit.uv.x*1024,v=(1-hit.uv.y)*1024
    assert.ok(u>l && u<r && v>t && v<b,'В точке '+[y,dz]+' должен быть виден лист обшивки')
  }
})
