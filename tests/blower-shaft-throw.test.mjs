import test from 'node:test'
import assert from 'node:assert/strict'
import {BoxGeometry,MeshBasicMaterial,PerspectiveCamera} from 'three'
import {createFlareCollision} from '../src/shaft/flareCollision.ts'
import {createBroom,stepBroom,throwShaftBlower,nearShaftBlower,takeShaftBlower} from '../src/shaft/yardSweeping.ts'
import {spawn,reset,neutral} from '../src/shaft/motion.ts'
import {yardBroomRuntime} from '../src/shaft/layers/yardBroomRuntime.ts'
const floor=-25, start={x:0,y:floor,z:-132}
const support=new BoxGeometry(10,.2,16).translate(0,floor-.1,-132)
const wall=new BoxGeometry(10,4,.2).translate(0,floor+2,-134)
test('shaft release follows aim and lands before the real wall, with a single recoverable blower',()=>{
  const b=Object.assign(createBroom(),{rack:1,held:true,blowing:true})
  const cast=createFlareCollision([support,wall])
  assert.equal(throwShaftBlower(b,start,0,.2,0),false)
  assert.ok(throwShaftBlower(b,start,0,.2,.85))
  assert.equal(b.held,false);assert.equal(b.blowing,false)
  for(let i=0;i<500&&(b.shaftLaunch||b.flight);i++) stepBroom(b,1/120,undefined,cast)
  assert.ok(b.drop)
  assert.ok(b.drop.z>=-133.9)
  const near={...b.drop,z:b.drop.z+.7}
  assert.equal(nearShaftBlower(b,near,Math.PI),false,'not interactable behind the player')
  assert.ok(takeShaftBlower(b,near,0))
  assert.equal(b.drop,null)
  assert.equal(b.held,true)
})
test('falling into the shaft abyss loses only the blower and checkpoint does not respawn it',()=>{
  const p=spawn(1); Object.assign(p.broom,{rack:1,held:true})
  assert.ok(throwShaftBlower(p.broom,start,0,-.45,.7))
  const cast=createFlareCollision([])
  for(let i=0;i<900&&(p.broom.shaftLaunch||p.broom.flight);i++) stepBroom(p.broom,1/120,undefined,cast)
  assert.equal(p.broom.drop,null)
  assert.deepEqual(p.broom.lost,[false,true])
  reset(p,neutral(),1)
  assert.deepEqual(p.broom.lost,[false,true])
  reset(p,neutral(),0)
  assert.deepEqual(p.broom.lost,[false,false])
})
test('shaft model has no lamp and keeps the left hand free for the flare',()=>{
  const rig=yardBroomRuntime(new MeshBasicMaterial(),1)
  const camera=new PerspectiveCamera()
  camera.position.set(0,floor+1.7,-132)
  const tool=Object.assign(createBroom(),{rack:1,held:true})
  rig.frame(tool,camera,0,false,true,spawn(),neutral(),true,createFlareCollision([]))
  assert.equal(rig.spare.children[0].geometry.getAttribute('blowerLens'),undefined)
  assert.equal(rig.hand.getObjectByName('BroomGripLeft').visible,false)
  assert.equal(rig.hand.getObjectByName('BroomGripRight').visible,true)
})
