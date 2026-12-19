import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import {createBroom} from '../src/shaft/yardSweeping.ts'
import * as air from '../src/shaft/blowerAir.ts'
import {cabin} from '../src/shaft/home.ts'
import {homeX,homeZ,deckHeight} from '../src/shaft/starter.ts'
import {parkedCart} from '../src/shaft/treeCart.ts'

function shot(x,y,z,dx,dy,dz){
  const b=createBroom();Object.assign(b,{rack:1,held:true,blowing:true})
  b.airJet={origin:{x,y,z},direction:{x:dx,y:dy,z:dz}}
  return b
}
test('jet follows the measured nozzle and falls off smoothly off-axis, beyond range and on release',()=>{
  assert.equal(typeof air.blowerExposure,'function')
  const b=shot(31,deckHeight+3,0,0,0,-1)
  assert.ok(air.blowerExposure(b,31,deckHeight+3,-2)>.4)
  assert.ok(air.blowerExposure(b,31,deckHeight+3,-2)>air.blowerExposure(b,31.6,deckHeight+3,-2))
  assert.equal(air.blowerExposure(b,31,deckHeight+3,-6),0)
  assert.equal(air.blowerExposure(b,31,deckHeight+3,1),0)
  assert.equal(air.blowerExposure(b,32.2,deckHeight+3,-2),0)
  b.blowing=false
  assert.equal(air.blowerExposure(b,31,deckHeight+3,-2),0)
})
test('real cabin wall stops airflow; the specimen planter stops it below the foliage',()=>{
  assert.equal(typeof air.blowerExposure,'function')
  const y=deckHeight+1.6,x=homeX+cabin.half-.02
  assert.ok(air.blowerExposure(shot(x+1.5,y,homeZ,-1,0,0),x+.7,y,homeZ)>.3)
  assert.equal(air.blowerExposure(shot(x+1.5,y,homeZ,-1,0,0),x-.30,y,homeZ),0)
  const cart=parkedCart(),s=Math.sin(cart.yaw),c=Math.cos(cart.yaw)
  const nozzle=(h)=>shot(cart.x+1.7*s,deckHeight+h,cart.z+1.7*c,-s,0,-c)
  assert.ok(air.blowerExposure(nozzle(1.7),cart.x,deckHeight+1.7,cart.z,cart,'bonsai')>.4)
  assert.equal(air.blowerExposure(nozzle(.4),cart.x,deckHeight+.4,cart.z,cart,'bonsai'),0)
})
test('fixture deflection eases in, retains momentum after release and honours reduced motion',()=>{
  assert.equal(typeof air.dampBlowerDeflection,'function')
  const v=new Vector3()
  air.dampBlowerDeflection(v,1,0,.4,1/60,false)
  assert.ok(v.x>0&&v.x<.4)
  const before=v.x
  air.dampBlowerDeflection(v,0,0,0,1/60,false)
  assert.ok(v.x>0&&v.x<before)
  for(let i=0;i<60;i++)air.dampBlowerDeflection(v,0,0,0,1/60,false)
  assert.ok(v.length()<.006)
  air.dampBlowerDeflection(v,1,0,0,1/60,true)
  assert.equal(v.length(),0)
})


import { makeYardAirflow } from '../src/shaft/blowerProps.ts'
import { seatPivot, seatArmOffset, yardTree } from '../src/shaft/repairYard.ts'
const fixturePoint=(p,u,h,v)=>({
  x:p.x+u*Math.cos(p.yaw)+v*Math.sin(p.yaw),
  y:deckHeight+h,
  z:p.z-u*Math.sin(p.yaw)+v*Math.cos(p.yaw),
})
for (const [part,p,u,v,a,h,z] of [
  ['foliage',yardTree,.05,2.4,.20,1.68,.37],
  ['tarp',yardTree,-1.62,2.8,-1.44,2.17,.37],
  ['scarf',seatPivot,-.84,2.07,-seatArmOffset+.49,.28,.445],
  ['engineer',seatPivot,.10,2.56,.30,.85,.53],
]){
  test(`aiming at ${part} bends its local mesh and leaves distant things still`,()=>{
    const origin=fixturePoint(p,u,1.4,v), end=fixturePoint(p,a,h,z)
    const direction=new Vector3(end.x-origin.x,end.y-origin.y,end.z-origin.z).normalize()
    const b=shot(origin.x,origin.y,origin.z,direction.x,direction.y,direction.z)
    b.x=origin.x-direction.x*.95;b.z=origin.z-direction.z*.95
    const props=makeYardAirflow()
    props.update(0,false,b);props.update(.075,false,b)
    assert.ok(props[part].length()>(part==='scarf'?.5:1.04))
    assert.equal(props[p===yardTree?'engineer':'foliage'].length(),0)
    const k=props[part].length()
    b.blowing=false;props.update(.15,false,b)
    assert.ok(props[part].length()>0 && props[part].length()<k)
    b.blowing=true;props.update(.17,true,b)
    assert.equal(props[part].length(),0)
  })
}
