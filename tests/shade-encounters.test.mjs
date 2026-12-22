import test from 'node:test'
import assert from 'node:assert/strict'
import {createDarkGear,resetDarkGear,stepDarkGear} from '../src/shaft/darkGear.ts'
import {routeAt} from '../src/shaft/route.ts'

const player=(s)=>({...routeAt(s),z:-s,liftProgress:1})
test('three widely spaced shades stay asleep off-screen, wake nearby and track along their own deck',()=>{
  const g=createDarkGear()
  assert.equal(g.shades?.length,3)
  const [a,b,c]=g.shades
  assert.ok(a.spawn-b.spawn< -75 && b.spawn-c.spawn< -75)
  stepDarkGear(g,.25,player(a.spawn-30),{})
  assert.deepEqual(g.shades.map(h=>h.activation),[0,0,0])
  for(let i=0;i<30;i++)stepDarkGear(g,1/60,player(b.spawn-9),{})
  assert.ok(b.activation>.55 && -b.z<b.spawn)
  assert.ok(Math.abs(routeAt(-b.z).x-b.x)<routeAt(-b.z).width/2)
  assert.equal(a.activation+c.activation,0)
})
test('a brief jet distorts but cannot disperse a shadow; a sustained unobstructed jet disperses only its target',()=>{
  const g=createDarkGear(),[,b]=g.shades??[]
  assert.ok(b)
  const p=player(b.spawn-7), jet={origin:{x:b.x,y:b.y,z:p.z-.45},direction:{x:0,y:0,z:-1}}
  for(let i=0;i<12;i++)stepDarkGear(g,1/60,p,{},false,undefined,0,jet)
  assert.ok(b.air>0 && !b.dispersed && !b.burn)
  for(let i=0;i<120;i++)stepDarkGear(g,1/60,p,{})
  assert.ok(b.air<.03 && !b.dispersed)
  for(let i=0;i<210;i++){
    const dx=b.x-jet.origin.x,dz=b.z-jet.origin.z,len=Math.hypot(dx,dz)
    jet.direction.x=dx/len;jet.direction.z=dz/len
    stepDarkGear(g,1/60,p,{},false,undefined,0,jet)
  }
  assert.ok(b.dispersed && !b.burn)
  assert.deepEqual(g.shades.map(h=>h.dispersed),[false,true,false])
  stepDarkGear(g,.05,player(b.spawn),{})
  assert.equal(g.engulf,0)
})
test('geometry occludes the jet and a plume behind the nozzle is unaffected',()=>{
  const g=createDarkGear(),[a]=g.shades??[]
  assert.ok(a)
  const p=player(a.spawn-8), ray={origin:{x:a.x,y:a.y,z:p.z-.45},direction:{x:0,y:0,z:-1}}
  const hit=()=>({t:.3,nx:0,ny:0,nz:1,push:0})
  for(let i=0;i<60;i++)stepDarkGear(g,1/60,p,{},false,hit,0,ray)
  assert.ok(!a.air && !a.dispersed)
  ray.direction.z=1
  for(let i=0;i<60;i++)stepDarkGear(g,1/60,p,{},false,undefined,0,ray)
  assert.ok(!a.air && !a.dispersed)
})
test('the flare separately burns a second shade and resetting clears every encounter',()=>{
  const g=createDarkGear(),[,a]=g.shades??[];assert.ok(a)
  const p=player(a.spawn-10)
  g.lights.push({x:a.x,y:routeAt(a.spawn).y+.035,z:a.z,vx:0,vy:0,vz:0,age:1,rest:true,roll:0,yaw:0,spin:0})
  stepDarkGear(g,.05,p,{})
  assert.ok(a.burn && g.burn && g.hit)
  assert.equal(g.shades[0].burn,null)
  resetDarkGear(g)
  assert.ok(g.shades.every(h=>!h.dispersed && !h.burn && !h.activation))
})


test('the blower bypasses the required-flare hold, but the optional illuminated bag remains selectable',async()=>{
  const {flareBag,bagHintEnd}=await import('../src/shaft/darkGear.ts')
  const g=createDarkGear()
  stepDarkGear(g,.016,player(bagHintEnd-1),{},false,undefined,0,null,true)
  assert.ok(!g.showBagHint&&!g.equipped&&g.hasBlower)
  const p={...player(flareBag.s),x:flareBag.x}
  stepDarkGear(g,.016,p,{},false,undefined,0,null,true)
  assert.match(g.prompt,/^E /)
  stepDarkGear(g,.016,p,{take:true},false,undefined,0,null,true)
  assert.ok(g.equipped && g.remaining>0 && g.hasBlower)
})

test('air reaches a visible shade at eight metres from the nozzle, but not around a wall',()=>{
  const g=createDarkGear(),a=g.shades[0],p=player(a.spawn-10)
  const jet={origin:{x:a.x,y:a.y-.56,z:a.z+8.35},direction:{x:0,y:0,z:-1}}
  const wall=()=>({t:.51,nx:0,ny:0,nz:1,push:0})
  for(let i=0;i<60;i++)stepDarkGear(g,1/60,p,{},false,wall,0,jet)
  assert.equal(a.air,0)
  let notifications=0
  for(let i=0;i<330;i++){
    stepDarkGear(g,1/60,p,{},false,undefined,0,jet)
    if(g.dispersedShade){assert.equal(g.dispersedShade,a);notifications++}
  }
  assert.equal(a.dispersed,true)
  assert.equal(notifications,1)
  assert.ok(g.shades.slice(1).every(shadow=>!shadow.air&&!shadow.dispersed))
})
test('the soot body contracts before dispersal and the last trail disappears entirely',async()=>{
  const [{createShadowVisual},{lightingUniforms},{PerspectiveCamera}]=await Promise.all([
    import('../src/shaft/shadowFx.ts'),import('../src/components/Scene/ps1.ts'),import('three'),
  ])
  const g=createDarkGear(),a=g.shades[0],view=createShadowVisual(),light=lightingUniforms(),cam=new PerspectiveCamera()
  g.active=true;a.activation=1;cam.position.set(a.x,a.y,a.z+7)
  const u=view.root.material.uniforms
  view.update(cam,.016,g,false,light)
  assert.equal(u.bodyScale?.value,1)
  a.air=.52
  view.update(cam,.016,g,false,light)
  assert.ok(u.bodyScale.value>.50&&u.bodyScale.value<.85)
  a.air=.94
  view.update(cam,.016,g,false,light)
  assert.ok(u.bodyScale.value<.48&&view.root.visible)
  a.dispersed=true;a.air=1;a.airAge=.3
  view.update(cam,.016,g,false,light)
  assert.ok(u.bodyScale.value<.38&&view.root.visible)
  a.airAge=2
  view.update(cam,.016,g,false,light)
  assert.ok(!view.root.visible&&u.visibility.value===0)
  view.dispose();light.overcast.value.dispose()
})

test('An awakened shade chases along the deck beyond its old patrol and resets on a fall',()=>{
  const g=createDarkGear(),[a]=g.shades
  for(let i=0;i<420;i++){
    const p=player(a.spawn+10+Math.max(0,i-30)*8/60)
    const previous=a.z
    stepDarkGear(g,1/60,p,{})
    assert.ok(previous-a.z<.101 && Math.abs(a.x-routeAt(-a.z).x)<routeAt(-a.z).width/2)
  }
  assert.ok(-a.z>a.spawn+21 && a.pursuit>6 && !g.engulf)
  for(let i=0;i<900 && !g.engulf;i++)stepDarkGear(g,1/60,player(a.spawn+62),{})
  assert.ok(g.engulf)
  g.shades[1].dispersed=true
  stepDarkGear(g,.016,player(40),{},true)
  assert.ok(g.shades.every(a=>!a.dispersed && !a.burn && a.pursuit===0 && -a.z===a.spawn))
})
