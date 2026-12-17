import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { islandBackdrop } from '../src/shaft/layers/islandBackdrop.ts'
import { islandDeck } from '../src/shaft/layers/islandDeck.ts'
import { descent, descentPoint, serviceDescent, serviceGateEnds } from '../src/shaft/layers/serviceDescent.ts'
import { towerService, towerWorld } from '../src/shaft/layers/transmissionTower.ts'
import { deckHeight, starterFloor } from '../src/shaft/starter.ts'
import { neutral, spawn, step } from '../src/shaft/motion.ts'

test('прямой марш приходит на левую половину площадки и не упирается в шкаф',()=>{
  const {metal,stone}={metal:new Batch(),stone:new Batch()}
  islandDeck({metal,stone})
  islandBackdrop({metal,stone})
  serviceDescent({metal})
  const m=new Group()
  metal.attach(m,new MeshBasicMaterial()); stone.attach(m,new MeshBasicMaterial())
  const {bottom,run,treads,axis}=descent
  const down=new Vector3(0,-1,0)
  const hit=(px,y,pz)=>new Raycaster(new Vector3(px,y,pz),down).intersectObject(m)[0]
  assert.deepEqual(descentPoint(0,bottom,0),towerWorld([towerService.x+1.23,towerService.y,towerService.z]))
  const [landing,,landingZ]=descentPoint(-.33,bottom,0)
  assert.ok(Math.abs(hit(landing,bottom+.4,landingZ).point.y-bottom)<.04)
  let y=bottom
  for(let i=0;i<treads;i++){
    const [x,,z]=descentPoint(run*(i+.374)/treads,0,0)
    const current=hit(x,2,z).point.y
    assert.ok(current>y && current-y<.22); y=current
  }
  assert.ok(deckHeight-y<.22)
  const [u,,v]=descentPoint(-.08,bottom+.58,0)
  assert.equal(new Raycaster(new Vector3(u,bottom+.58,v),new Vector3(-axis[0],0,-axis[1]),0,.76)
    .intersectObject(m).length,0,'Щиток или стойка попали на выход с марша')
})

test('на калитке остались вертикальные прутья, закрытая створка и безопасная граница',()=>{
  const {x,z,axis}=descent
  assert.ok(Math.hypot(x-18.14,z-9.29)<.12,'Калитка сместилась вдоль перил')
  const metal=new Batch(), group=new Group(), beams=[]
  const original=metal.beam.bind(metal)
  metal.beam=(a,b,r,t)=>{beams.push([a,b]);original(a,b,r,t)}
  serviceDescent({metal})
  metal.attach(group,new MeshBasicMaterial())
  const gateOnly=[...beams].filter(([a,b])=>[a,b].every(([px,y,pz])=>y>deckHeight+.05 && Math.hypot(px-x,pz-z)<1.17))
  assert.ok(gateOnly.length>=8)
  for(const [a,b] of gateOnly)assert.ok(Math.abs(a[1]-b[1])<.001 || Math.hypot(a[0]-b[0],a[2]-b[2])<.002)
  const lock=new Raycaster(new Vector3(x+axis[0],deckHeight+.54,z+axis[1]),
    new Vector3(-axis[0],0,-axis[1]),0,1.3).intersectObject(group)
  assert.ok(lock.length,'Створка не занимает просвет')
  const [lx,,lz]=towerWorld([towerService.doorX,0,towerService.doorZ])
  assert.ok(new Raycaster(new Vector3(lx+axis[0]*.49,descent.bottom+.71,lz+axis[1]*.49),
    new Vector3(-axis[0],0,-axis[1]),0,.54).intersectObject(group).length,'Нет закрытой двери')
  for(const [u,v] of serviceGateEnds)assert.ok(Math.abs(Math.hypot(u-25,v)-11.6)<1e-8)
  const p={...spawn(),x:x+axis[0]*1.12,z:z+axis[1]*1.12,y:deckHeight}
  const keys={...neutral(),forward:1,yaw:Math.atan2(axis[0],axis[1]),run:true,jump:true}
  for(let i=0;i<420;i++) step(p,keys,1/120)
  assert.ok(starterFloor(p.x,p.z) && p.grounded)
  assert.equal(p.liftProgress,0)
})

test('из вагончика можно обойти двор и подойти к закрытой калитке',()=>{
  const p=spawn(), {x,z,axis}=descent
  const way=[[25,-2.14],[31.23,-2.14],[31.23,7.23],[25,8.35],[x+axis[0]*.92,z+axis[1]*.92]]
  for(const [x,z] of way){
    for(let i=0;i<1800;i++){
      const dx=x-p.x,dz=z-p.z
      if(Math.hypot(dx,dz)<.12)break
      step(p,{...neutral(),forward:1,yaw:Math.atan2(-dx,-dz)},1/120)
    }
    assert.ok(Math.hypot(x-p.x,z-p.z)<.13,'Остановился перед '+[x,z]+', текущее '+[p.x,p.z])
  }
  assert.equal(p.liftProgress,0)
})
