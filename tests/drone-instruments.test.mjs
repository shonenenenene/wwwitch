import test from 'node:test'
import assert from 'node:assert/strict'
import { droneView, landingDuration, placeAtDeployment, flightDuration, lifeTarget } from '../src/intro/flight.ts'
import { droneReadings, sightClosure, readDeployed, rememberDeployment, clearDeployment, aimCorrection } from '../src/intro/instruments.ts'
import { deckHeight } from '../src/shaft/starter.ts'
import { neutral, spawn } from '../src/shaft/motion.ts'

test('instruments report the altitude over the deck and the actual ground track, not viewing yaw',()=>{
  for (const t of [.1,2.1,13,28,47]) {
    const v=droneView(t,false),next=droneView(t+.001,false)
    const display=droneReadings(t,v)
    assert.equal(display.altitude,(v.y-deckHeight).toFixed(1))
    const degrees=Math.atan2(next.x-v.x,v.z-next.z)*180/Math.PI
    assert.ok(Math.abs(((Number(display.heading)-degrees+540)%360)-180)<.51)
  }
  const v=droneView(3,false)
  assert.ok(Number(droneReadings(3,v).signal)>Number(droneReadings(.05,{...v,found:false}).signal))
  assert.ok(Number(droneReadings(3,{...v,x:lifeTarget.x+60}).signal)<Number(droneReadings(3,v).signal))
  assert.equal(droneReadings(3,{...v,blackout:1}).signal,'0')
  assert.deepEqual(droneReadings(3,v),droneReadings(3,v))
})

test('camera acquires the subject; the tracker closes before link blackout and stays out of the robot view',()=>{
  assert.ok(aimCorrection(0,false,0)>0)
  assert.equal(aimCorrection(flightDuration,false,0),0)
  assert.equal(aimCorrection(0,true,0),0)
  assert.equal(aimCorrection(0,false,.59),0)
  assert.equal(sightClosure(0),1)
  assert.ok(sightClosure(.14)<.75)
  assert.ok(sightClosure(.22)<=.18)
  assert.equal(sightClosure(landingDuration),0)
})

test('the camera switch is covered and landing ends at the deployment pose',()=>{
  const cut=droneView(0,false,false,.59)
  assert.equal(cut.blackout,1)
  const p=spawn(),input=neutral();placeAtDeployment(p,input)
  for(const start of [0,.59]){
    let t=start;while(t<landingDuration)t=Math.min(landingDuration,t+.05)
    const v=droneView(2,false,false,t)
    for(const [actual,expected] of [[v.x,p.x],[v.y,p.y+1.7],[v.z,p.z],[v.yaw,input.yaw],[v.pitch,input.pitch]])
      assert.ok(Math.abs(actual-expected)<1e-8)
  }
})

test('only a completed deployment stores the one repeat flag; blocked storage is harmless',()=>{
  const db=new Map([['wwwitch-language','en'],['save','keep']])
  const storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)}
  assert.equal(readDeployed(storage),false)
  rememberDeployment(storage)
  assert.equal(readDeployed(storage),true)
  assert.deepEqual([...db],[['wwwitch-language','en'],['save','keep'],['wwwitch-deployed','1']])
  const blocked={getItem(){throw Error()},setItem(){throw Error()}}
  assert.equal(readDeployed(blocked),false)
  assert.doesNotThrow(()=>rememberDeployment(blocked))
})

test('resetting the only progress marker never wipes preferences or unrelated storage',()=>{
  const db=new Map([['wwwitch-language','en'],['wwwitch-hud','off'],['other','keep'],['wwwitch-deployed','1']])
  const storage={getItem:k=>db.get(k)??null,removeItem:k=>db.delete(k)}
  clearDeployment(storage)
  assert.equal(readDeployed(storage),false)
  assert.deepEqual([...db],[['wwwitch-language','en'],['wwwitch-hud','off'],['other','keep']])
  assert.doesNotThrow(()=>clearDeployment({removeItem(){throw Error()}}))
})
