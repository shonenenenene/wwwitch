import assert from 'node:assert/strict'
import { waterActionLabel } from '../src/shaft/waterAccess.ts'

// Same control inputs as a player: line up with the opening, cycle the lock, use the dry
// console, then flood the same lock to return. No coordinate or access-state injection.
export function visitPumpBypass(p,keys,frame,dt=1/120){
  const frames=seconds=>{ for(let i=0;i<Math.round(seconds/dt);i++)frame() }
  const cap=v=>Math.max(-1,Math.min(1,v))
  const steer=(x,s,y=p.y)=>{
    keys.yaw=0
    keys.pitch=0
    let i=0
    while(Math.hypot(x-p.x,s+p.z,y-p.y)>.24 && i++<Math.round(20/dt)){
      keys.side=cap((x-p.x)*.58)
      keys.forward=cap((s+p.z)*.58)
      keys.vertical=cap((y-p.y)*.58)
      frame()
    }
    assert.ok(i<Math.round(20/dt),'Can reach pump waypoint '+JSON.stringify({want:[x,s,y],at:[p.x,-p.z,p.y]}))
    keys.side=keys.forward=keys.vertical=0
    frames(.35)
  }
  const press=(label,wait)=>{
    assert.match(waterActionLabel(p),label,'Reach the action panel using normal movement')
    keys.waterAction=true
    frames(wait)
  }
  steer(22,761,-73.3)
  steer(31.75,761,-73.3)
  press(/осушить/i,5)
  steer(38,761)
  steer(38,755.1)
  assert.ok(p.grounded)
  press(/затвор/i,2.2)
  assert.equal(p.access.outlet,1)
  steer(38,761)
  steer(31.75,761)
  press(/затопить/i,5)
  steer(22,761,-73.3)
}
