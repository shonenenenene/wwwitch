import { cycleEquipment, activeEquipment } from '../src/shaft/equipment.ts'
import { broomRacks, useBroom } from '../src/shaft/yardSweeping.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { step, neutral, spawn } from '../src/shaft/motion.ts'
import { lift, routeAt, drain, exit, end } from '../src/shaft/route.ts'
import { createDarkGear, flareBag, bagHintEnd, stepDarkGear } from '../src/shaft/darkGear.ts'

test('Playable route: ride, open landing, three pursuing shadows, glass disposal tunnel and exit', () => {
  const p={...spawn(),x:0,y:0,z:-lift.center}
  const keys=neutral(), gear=createDarkGear()
  assert.ok(useBroom(p.broom,'takeBroom',29.65,5.1,0))
  assert.ok(useBroom(p.broom,'takeBroom',broomRacks[1][0]+.6,broomRacks[1][1]+.6,0))
  let time=0, hits=0, underwater=false
  const frame=(action={})=>{
    const fell=step(p,keys,1/120)
    stepDarkGear(gear,1/120,p,{...action,yaw:keys.yaw,pitch:keys.pitch},fell)
    assert.equal(fell,false)
    if(gear.hit)hits++
    if(-p.z>=535 && -p.z<exit && !p.grounded)underwater=true
    time+=1/120
  }
  const go=(s,targetX=undefined)=>{
    let count=0
    while(-p.z<s-.07 && count++<19000){
      if(-p.z>=drain && -p.z<535) { frame();continue }
      const next=Math.min(s,-p.z+1.8)
      const dx=(targetX ?? routeAt(next).x)-p.x
      keys.yaw=Math.atan2(-dx,Math.max(.7,next+p.z))
      keys.forward=-p.z>s-.7 ? .38 : 1
      keys.run=true
      frame()
    }
    assert.ok(-p.z>=s-.07,'stuck at '+JSON.stringify({want:s,x:p.x,y:p.y,s:-p.z}))
    keys.forward=0
  }
  while(p.liftProgress<1)frame()
  assert.ok(Math.abs(time-lift.seconds)<.016)
  assert.equal(p.y,lift.bottom)
  // You may inspect the landing but not bypass the lamp.
  keys.forward=1
  for(let i=0;i<630;i++)frame()
  assert.ok(-p.z>bagHintEnd && !gear.equipped)
  keys.forward=-1
  while(-p.z>flareBag.s)frame()
  keys.forward=0
  const bagDX=flareBag.x-p.x,bagDZ=-flareBag.s-p.z
  keys.yaw=Math.atan2(-bagDX,-bagDZ)
  keys.pitch=Math.atan2(lift.bottom+flareBag.height+.15-p.y-1.7,Math.hypot(bagDX,bagDZ))
  frame({take:true})
  assert.ok(gear.equipped && gear.hasFlare && !gear.lit)
  frame({ignite:true})
  keys.pitch=0
  go(92)
  frame({release:true})
  for(let i=0;i<25;i++)frame()
  assert.ok(gear.lights.length===1 && gear.remaining===Infinity)
  for(const a of gear.shades){
    go(a.spawn-10)
    keys.yaw=Math.atan2(p.x-a.x,p.z-a.z)
    frame({ignite:true})
    for(let i=0;i<100;i++)frame()
    for(let i=0;i<125;i++)frame({holding:true})
    frame({release:true})
    for(let i=0;i<155;i++)frame()
    assert.ok(a.burn,'shade '+a.spawn)
  }
  frame({ignite:true})
  for(let i=0;i<60;i++)frame()
  assert.ok(gear.lit)
  go(457)
  assert.ok(gear.equipped && gear.hasFlare && gear.remaining===Infinity)
  go(567.5)
  go(596)
  assert.equal(hits,3)
  assert.ok(underwater && !p.grounded)
  go(631)
  const y=p.y
  keys.vertical=1
  for(let i=0;i<88;i++)frame()
  assert.ok(p.y>y+.6)
  keys.vertical=0
  go(725)
  go(791)
  go(exit+2)
  assert.ok(p.grounded && p.y> -39.7)
  go(end+.2)
  assert.ok(gear.equipped && gear.hasFlare && gear.remaining===Infinity)
  assert.ok(-p.z>=end && p.grounded)
  assert.ok(gear.lit)
  assert.equal(activeEquipment(p.broom,gear),'flare')
  cycleEquipment(p.broom,gear,-1)
  assert.equal(activeEquipment(p.broom,gear),'blower')
  cycleEquipment(p.broom,gear,-1)
  assert.equal(activeEquipment(p.broom,gear),'broom')
  assert.ok(gear.lit && gear.stowed)
})
