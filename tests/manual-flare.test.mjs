import test from 'node:test'
import assert from 'node:assert/strict'
import {createDarkGear,flareBag,igniteAt,stepDarkGear} from '../src/shaft/darkGear.ts'
import {routeAt} from '../src/shaft/route.ts'
const bag={x:flareBag.x,y:routeAt(flareBag.s).y,z:-flareBag.s,liftProgress:1}
function tick(g,seconds,p=bag,input={}){
  for(let i=0;i<Math.round(seconds*60);i++)stepDarkGear(g,1/60,p,input)
}
test('bag and every subsequent flare are visibly held unlit until a separate ignition',()=>{
  const g=createDarkGear()
  stepDarkGear(g,.016,bag,{take:true})
  tick(g,1)
  assert.ok(g.hasFlare&&!g.lit&&!g.igniting&&!g.struck&&!g.ignited)
  tick(g,1,bag,{holding:true})
  stepDarkGear(g,.016,bag,{release:true})
  assert.equal(g.charge,0)
  assert.equal(g.lights.length,0)
  stepDarkGear(g,.016,bag,{ignite:true})
  assert.ok(g.igniting&&!g.lit)
  let strikes=0,ignitions=0
  for(let i=0;i<60;i++){
    stepDarkGear(g,1/60,bag,{ignite:i===7,holding:true,release:i===9})
    if(g.struck)strikes++
    if(g.ignited)ignitions++
    if(g.lit)break
  }
  assert.deepEqual([strikes,ignitions,g.igniting,g.lit,g.charge,g.lights.length],[1,1,false,true,0,0])
  stepDarkGear(g,.016,bag,{release:true})
  tick(g,.8)
  assert.ok(g.hasFlare&&!g.lit&&!g.igniting&&g.remaining===Infinity&&g.lights.length===1)
  tick(g,4)
  assert.ok(!g.lit)
  stepDarkGear(g,.016,bag,{ignite:true})
  tick(g,igniteAt+.1)
  assert.ok(g.lit)
})
test('input edges on an oversized ignite frame never toss the same flare',()=>{
  const g=createDarkGear()
  stepDarkGear(g,.016,bag,{take:true})
  stepDarkGear(g,igniteAt+.01,bag,{ignite:true,release:true})
  assert.ok(g.lit && !g.swing && g.lights.length===0)
})
test('recovering a lit flare replaces the unlit one in hand and never replays ignition',()=>{
  const g=createDarkGear()
  stepDarkGear(g,.016,bag,{take:true})
  g.lights.push({x:bag.x,y:bag.y+.035,z:bag.z-.85,vx:0,vy:0,vz:0,age:1,rest:true,roll:0,yaw:0,spin:0})
  stepDarkGear(g,.016,bag,{take:true})
  assert.ok(g.lit && g.recovered && !g.ignited && g.remaining===Infinity && g.lights.length===0)
  tick(g,.5)
  assert.ok(g.lit && !g.struck && !g.ignited)
})

