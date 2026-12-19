import test from 'node:test'
import assert from 'node:assert/strict'
import { blowerStrength } from '../src/shaft/blowerAir.ts'
import { sweptLitter } from '../src/shaft/layers/sweptLitter.ts'
import { createBroom } from '../src/shaft/yardSweeping.ts'
import { homeX, homeZ, deckHeight } from '../src/shaft/starter.ts'
import { cabin } from '../src/shaft/home.ts'

const blowing = (overrides = {}) => Object.assign(createBroom(), {
  x:25,y:deckHeight,z:-4,yaw:0,airPitch:-.20,rack:1,held:true,blowing:true,
},overrides)

test('a brief gust pushes a broader patch of litter farther without pushing behind it',()=>{
  const rig=blowing(),litter=sweptLitter(3)
  let centre,edge,behind
  for(let n=1;n<=36;n++){
    litter.advance(n/90)
    centre=litter.sample(0,0,25.15,-8,true,false,rig,0,0)
    edge=litter.sample(1,0,26.55,-8,true,false,rig,0,0)
    behind=litter.sample(2,0,25.15,-3,true,false,rig,0,0)
  }
  assert.ok(centre.z<-1.35, 'central piece travelled '+(-centre.z)+'m in 0.4s')
  assert.ok(edge.z<-.40, 'off-axis piece travelled '+(-edge.z)+'m in 0.4s')
  assert.equal(behind.z,0)
})

test('the stronger gust reaches loose litter farther down the deck but not through the cabin wall',()=>{
  const rig=blowing()
  assert.ok(blowerStrength(rig,25.15,-10)>.22)
  assert.equal(blowerStrength(rig,25.15,-12),0)
  const wall=homeX+cabin.half
  const side=blowing({x:wall+1.6,z:homeZ,yaw:Math.PI/2,airPitch:-.55})
  assert.equal(blowerStrength(side,wall-.32,homeZ-.15),0)
  rig.blowing=false
  assert.equal(blowerStrength(rig,25.15,-8),0)
})
