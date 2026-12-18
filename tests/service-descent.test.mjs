import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { islandBackdrop } from '../src/shaft/layers/islandBackdrop.ts'
import { islandDeck } from '../src/shaft/layers/islandDeck.ts'
import { descent, descentPoint, serviceDescent, serviceGateEnds } from '../src/shaft/layers/serviceDescent.ts'
import { transmissionTower, towerService, towerWorld } from '../src/shaft/layers/transmissionTower.ts'
import { servicePoint, servicePanelPoint, serviceFloorHeight, nearServicePanel, panelSite, dollSite } from '../src/shaft/serviceWalk.ts'
import { deckHeight, transformer } from '../src/shaft/starter.ts'
import { neutral, spawn, step } from '../src/shaft/motion.ts'

test('непрерывный спуск: каждая ступень ниже на 20 см, проход не закрыт щитком',()=>{
  const {metal,stone}={metal:new Batch(),stone:new Batch()}
  islandDeck({metal,stone})
  islandBackdrop({metal,stone})
  serviceDescent({metal,stone})
  const m=new Group()
  metal.attach(m,new MeshBasicMaterial()); stone.attach(m,new MeshBasicMaterial())
  const {bottom,run,treads}=descent
  const down=new Vector3(0,-1,0)
  const hit=(px,y,pz)=>new Raycaster(new Vector3(px,y,pz),down).intersectObject(m)[0]
  assert.deepEqual(descentPoint(0,bottom,0),towerWorld([towerService.x+1.23,towerService.y,towerService.z]))
  const [landing,,landingZ]=descentPoint(-.33,bottom,0)
  assert.ok(Math.abs(hit(landing,bottom+.4,landingZ).point.y-bottom)<.04)
  let y=bottom
  for(let i=0;i<treads;i++){
    const [x,,z]=descentPoint(run*(i+.374)/treads,0,0)
    const expected=bottom+(deckHeight-bottom)*(i+1)/treads
    const current=hit(x,expected+.09,z).point.y
    assert.ok(current>y && current-y<.22); y=current
  }
  assert.ok(deckHeight-y<.22)
  for(const h of [.46,1.66,1.95])for(const offset of [-.54,0,.54]){
    const a=descentPoint(4.5,bottom+h+4.5/run*(deckHeight-bottom),offset)
    const b=descentPoint(-.46,bottom+h,offset)
    const vector=new Vector3(...b).sub(new Vector3(...a))
    assert.equal(new Raycaster(new Vector3(...a),vector.clone().normalize(),0,vector.length())
      .intersectObject(m).length,0,'Стойка, подкос или ограждение пересекают маршрут')
  }

})

test('открытая створка сохранилась сбоку, центр калитки свободен',()=>{
  const {x,z,axis}=descent
  const metal=new Batch(),group=new Group()
  serviceDescent({metal});metal.attach(group,new MeshBasicMaterial())
  for(const height of [.25,.52,.9])for(const offset of [-.16,0,.16]){
    const ray=new Raycaster(new Vector3(x+axis[0]*.78+offset,deckHeight+height,z+axis[1]*.78),
      new Vector3(-axis[0],0,-axis[1]),0,1.58)
    assert.equal(ray.intersectObject(group).length,0,'Открытая калитка блокирует проём')
  }
  for(const [u,v] of serviceGateEnds)assert.ok(Math.abs(Math.hypot(u-25,v)-11.6)<1e-8)
})

test('от вагончика через открытую калитку можно спуститься к кнопке и кукле и вернуться',()=>{
  const p=spawn(), {x,z,axis}=descent
  const square=([x,,z])=>[x,z]
  const lower=(v,d)=>square(servicePoint(v,0,d))
  const top=[x+axis[0]*.92,z+axis[1]*.92],foot=lower(0,.84)
  const button=square(servicePanelPoint(0,0,1.07))
  const way=[[25,-2.14],[31.23,-2.14],[31.23,7.23],[25,8.35],top,foot,
    lower(2.18,2.4),lower(3.75,7.36),lower(9.0,11.50),button,lower(13.39,12.25),
    lower(9.0,11.50),lower(3.75,7.36),lower(2.18,2.4),foot,top]
  for(const [x,z] of way){
    for(let i=0;i<1800;i++){
      const dx=x-p.x,dz=z-p.z
      if(Math.hypot(dx,dz)<.12)break
      step(p,{...neutral(),forward:1,yaw:Math.atan2(-dx,-dz)},1/120)
    }
    assert.ok(p.grounded && !p.falling)
    if(x===button[0])assert.ok(nearServicePanel(p) && Math.abs(p.y-descent.bottom)<.05)
    assert.ok(Math.hypot(x-p.x,z-p.z)<.13,'Остановился перед '+[x,z]+', текущее '+[p.x,p.z])
  }
  assert.equal(p.liftProgress,0)
})

test('несущий настил внутри фермы с четырьмя ограждениями; к щитку подход только с лица',()=>{
  const testAt=(a,b)=>{const [x,,z]=servicePoint(a,0,b);return serviceFloorHeight(x,z)}
  for(const [a,b] of [[15.7,5],[-2.8,5],[1.35,-1.7],[8,14.4],[14.03,13.07],[6.48,6.45]])assert.equal(testAt(a,b),null)
  for(const [a,b] of [[-1.59,1.10],[-1.6,6],[1.5,10],[13,13],[15,.7]])assert.equal(testAt(a,b),descent.bottom)
  assert.equal(serviceFloorHeight(panelSite.x,panelSite.z),null)
  const gap=Math.hypot(panelSite.x-dollSite.x,panelSite.z-dollSite.z)
  assert.ok(gap>2.8 && gap<4)
  const point=([x,y,z])=>({x,y,z})
  assert.ok(nearServicePanel(point(servicePanelPoint(0,0,1.05))))
  assert.equal(nearServicePanel(point(servicePanelPoint(0,0,-1.05))),false)
  assert.equal(nearServicePanel(point(servicePanelPoint(0,1.66,1.05))),false)
  assert.ok(descent.bottom < -9.1 && descent.bottom > -9.7)
})

test('по обеим сторонам расширенного марша можно пройти от настила до бетона',()=>{
  for(const v of [-.55,.55])for(let i=0;i<=descent.treads;i++){
    const [x,,z]=descentPoint(descent.run*i/descent.treads,0,v)
    const floor=serviceFloorHeight(x,z)
    assert.ok(Math.abs(floor-(descent.bottom+(deckHeight-descent.bottom)*i/descent.treads))<1e-6)
  }
})

test('на фасаде опоры нет дверной рамы и вертикальных перекладин',()=>{
  const iron=new Batch(),tower=new Group()
  transmissionTower(iron)
  iron.attach(tower,new MeshBasicMaterial())
  const across=(v,h)=>{
    const at=d=>new Vector3(...towerWorld([transformer.x+v,h,transformer.z+d]))
    const a=at(-7.93),b=at(-7.42)
    return new Raycaster(a,b.clone().sub(a).normalize(),0,a.distanceTo(b)).intersectObject(tower)
  }
  for(const x of [-7.27,-5.19])assert.equal(across(x,-8.25).length,0)
  assert.equal(across(-6.23,-4.99).length,0)
  for(const h of [-4.5,.12,2.22])assert.equal(across(-3.35,h).length,0)
})
