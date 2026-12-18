import test from 'node:test'
import assert from 'node:assert/strict'
import { descent, descentPoint, landing, landZ, serviceFloorHeight } from '../src/shaft/serviceWalk.ts'
import { deckHeight, starterFloor } from '../src/shaft/starter.ts'
import { neutral, spawn, step } from '../src/shaft/motion.ts'

const {axis,bottom,run,half}=descent
const yaw=Math.atan2(-axis[0],-axis[1])
const coords=(p)=>[(p.x-landing)*axis[0]+(p.z-landZ)*axis[1],-(p.x-landing)*axis[1]+(p.z-landZ)*axis[0]]
const floorAt=(x,z)=>serviceFloorHeight(x,z)??(starterFloor(x,z)?deckHeight:null)
const onStair=(u,v)=>{
  const [x,,z]=descentPoint(u,0,v)
  const y=floorAt(x,z)
  assert.notEqual(y,null)
  return Object.assign(spawn(),{x,z,y})
}

test('sprint jump in the middle lands on the rising flight before feet enter the treads',()=>{
  const p=onStair(.37*run,0)
  p.vx=axis[0]*8.6;p.vz=axis[1]*8.6
  let airborne=false, landed=false
  for(let f=0;f<120;f++){
    step(p,{...neutral(),yaw,forward:1,run:true,jump:f===0},1/120)
    assert.ok(!p.falling && p.y>=floorAt(p.x,p.z)-1e-6,`frame ${f}: feet under the flight`)
    if(!p.grounded)airborne=true
    else if(airborne)landed=true
  }
  assert.ok(airborne && landed)
})

// The player has a radius: the rails must permit progress along their tangent,
// not turn a diagonal input into a wall or throw the feet off the ramp.
test('walk and sprint, uphill and downhill, including both rails and the joints',()=>{
  let traversals=0
  for(const direction of [1,-1])for(const offset of [-.67,0,.67])for(const steer of [-.32,0,.32]){
    for(const runFast of [false,true])for(const jumpAt of [-1,.15,.46,.76]){
      const p=onStair(direction===1?-.46:run+1.12,offset)
      const hz=120
      let jumped=false, arrived=false
      for(let f=0;f<hz*9;f++){
        const [u]=coords(p), progress=direction===1?u/run:(run-u)/run
        const jump=!jumped && jumpAt>=0 && progress>=jumpAt
        jumped||=jump
        // At the portals turn back to face the centre of the passage.
        const side=u>.65 && u<run-.65 ? steer : -coords(p)[1]*.70
        assert.equal(step(p,{...neutral(),yaw,forward:direction,side,run:runFast,jump},1/hz),false)
        const floor=floorAt(p.x,p.z)
        assert.ok(floor!==null && !p.falling && p.y>=floor-1e-6,`lost floor at ${coords(p)}, direction ${direction}`)
        if(direction===1?u>run+2.18:u<-.55){arrived=true;break}
      }
      assert.ok(arrived,`jammed at ${coords(p)}: direction ${direction}, steer ${steer}`)
      traversals++
    }
  }
  assert.equal(traversals,144)
})

test('the widened landing supports the player until the island takes over across its full width',()=>{
  assert.ok(half*2>=2.15 && half*2<=2.4)
  for(const v of [-.75,0,.75])for(let u=-.7;u<run+4.4;u+=.035){
    const [x,,z]=descentPoint(u,0,v),y=floorAt(x,z)
    assert.ok(y!==null && Math.abs(y-(bottom+(deckHeight-bottom)*Math.min(1,Math.max(0,u/run))))<1e-6)
  }
})
