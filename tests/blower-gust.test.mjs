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

test('a distant gust nudges wrappers and fades across the footprint without pushing behind it',()=>{
  const rig=blowing(),litter=sweptLitter(3)
  let centre,edge,behind
  for(let n=1;n<=36;n++){
    litter.advance(n/90)
    centre=litter.sample(0,0,25.15,-8,true,false,rig,0,0)
    edge=litter.sample(1,0,26.55,-8,true,false,rig,0,0)
    behind=litter.sample(2,0,25.15,-3,true,false,rig,0,0)
  }
  assert.ok(centre.z<-.15 && centre.z>-.55 && centre.lift<.05, 'central piece travelled '+(-centre.z)+'m in 0.4s')
  assert.ok(Math.abs(edge.z)<Math.abs(centre.z)*.18, 'off-axis piece travelled '+(-edge.z)+'m in 0.4s')
  assert.equal(behind.z,0)
})

test('flow loses pressure over distance and stops at the cabin wall',()=>{
  const rig=blowing()
  const middle=blowerStrength(rig,25.15,-8),far=blowerStrength(rig,25.15,-10)
  const close=blowerStrength(blowing({airPitch:-.86}),25,-5.5)
  assert.ok(close>.87 && middle<close*.37 && far<middle*.65 && far>0)
  assert.ok(blowerStrength(rig,25.15,-12)>0)
  assert.equal(blowerStrength(rig,25.15,-15),0)
  const wall=homeX+cabin.half
  const side=blowing({x:wall+1.6,z:homeZ,yaw:Math.PI/2,airPitch:-.55})
  assert.equal(blowerStrength(side,wall-.32,homeZ-.15),0)
  rig.blowing=false
  assert.equal(blowerStrength(rig,25.15,-8),0)
})

test('short pulses keep litter grounded; holding close lifts it across frame rates',()=>{
  for(const fps of [30,60,120]){
    function move(seconds,distance){
      const b=blowing({airPitch:-Math.atan2(1.7,distance)}),pool=sweptLitter(1)
      let r,max=0
      for(let i=1;i<=fps;i++){
        b.blowing=i<=Math.round(seconds*fps)
        pool.advance(i/fps)
        r=pool.sample(0,0,25,-4-distance,true,false,b,0,0)
        max=Math.max(max,r.lift)
      }
      return {travel:-r.z,max}
    }
    const short=move(.1,1.5),long=move(.4,1.5),far=move(.4,5)
    assert.ok(short.travel>.15 && short.travel<.58 && short.max<.06,JSON.stringify(short))
    assert.ok(long.max>1 && long.travel>3)
    assert.ok(far.max<.06 && far.travel<long.travel*.16)
  }
})

test('successive nudges gather scattered wrappers into layers instead of launching the group',()=>{
  for(const fps of [30,60,120]){
    const b=blowing({x:32,z:7.25,airPitch:-.83})
    const pool=sweptLitter(8)
    let heap
    for(let n=1;n<=fps*6;n++){
      pool.advance(n/fps)
      b.blowing=(n-1)%fps<fps*.1 && n<=fps*5
      heap=Array.from({length:8},(_,i)=>{
        const x=32+(i%2-.5)*.126,z=6.01-Math.floor(i/2)*.19
        const p=pool.sample(i,0,x,z,true,false,b,0,0)
        return {x:x+p.x,z:z+p.z,height:p.lift}
      })
    }
    const span=key=>Math.max(...heap.map(p=>p[key]))-Math.min(...heap.map(p=>p[key]))
    assert.ok(span('x')<.10 && span('z')<.26)
    assert.ok(span('height')>.07 && heap.every(p=>p.z>4 && p.height<.2))
  }
})
