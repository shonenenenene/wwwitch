import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, MeshBasicMaterial } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { dollRadioSite, servicePanelPoint, serviceFloorHeight } from '../src/shaft/serviceWalk.ts'
import { apronCord, addRadioFeed } from '../src/shaft/layers/relayRadioFeed.ts'

test('the radio cable begins on top of the panel between the feeder fittings and plugs into the radio shell',()=>{
  const cable=apronCord()
  assert.deepEqual(cable[0],servicePanelPoint(-.32,1.814,-.258))
  const [,y2]=cable[1]
  assert.ok(y2>cable[0][1])
  const [x,y,z]=cable.at(-1),r=dollRadioSite,c=Math.cos(r.yaw),s=Math.sin(r.yaw)
  assert.ok(Math.abs((x-r.x)*c-(z-r.z)*s-.313)<1e-5)
  assert.ok(Math.abs((x-r.x)*s+(z-r.z)*c+.15)<1e-5)
  assert.ok(Math.abs(y-r.y-.02)<1e-5)
})

test('the cable loosely trails along the deck between the two connected ends',()=>{
  const cable=apronCord(),floor=dollRadioSite.y-.55
  const rest=cable.filter(p=>Math.abs(p[1]-floor-.017)<.00001)
  assert.ok(rest.length>15)
  assert.ok(cable.every(p=>p[1]>=floor+.016),'no under-deck bypass')
  assert.ok(rest.every(([x,,z])=>serviceFloorHeight(x,z)===floor),'slack remains on the deck itself')
  const a=rest[0],b=rest.at(-1),dx=b[0]-a[0],dz=b[2]-a[2]
  const deviations=rest.map(p=>((p[0]-a[0])*dz-(p[2]-a[2])*dx)/Math.hypot(dx,dz))
  assert.ok(Math.max(...deviations)-Math.min(...deviations)>.42,'loosely curved and visibly away from railing')
})

test('the grounded cable uses the existing static batch rather than another mesh',()=>{
  const m=new Batch(),g=new Group(),material=new MeshBasicMaterial()
  addRadioFeed(m);m.attach(g,material)
  assert.equal(g.children.length,1)
  const geom=g.children[0].geometry
  assert.ok(geom.index.count/3<1400);geom.dispose();material.dispose()
})
