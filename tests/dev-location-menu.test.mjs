import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { createDarkGear } from '../src/shaft/darkGear.ts'
import { neutral, spawn, step } from '../src/shaft/motion.ts'
import { layerAt, lift } from '../src/shaft/route.ts'

test('DEV locations start at four real checkpoints, skip faulty flight state and clear held controls/gear',async()=>{
  const entry=new URL('../src/shaft/devLocations.ts',import.meta.url)
  assert.ok(existsSync(entry),'Dev menu needs a playable checkpoint selector')
  const {devLocations,placeAtDevLocation}=await import(entry)
  assert.deepEqual(devLocations.map(({label})=>label),['Вагончик','Чёрная шахта','Утилизация','После грозы'])
  for(const [i,destination] of devLocations.entries()){
    const p=spawn(13),keys={...neutral(),run:true,jump:true,forward:1,side:-1,vertical:1,waterBoost:true,liftPanel:true}
    const gear=createDarkGear()
    gear.engulf=true
    gear.equipped=gear.hasFlare=gear.lit=true
    placeAtDevLocation(p,keys,gear,destination)
    assert.equal(layerAt(-p.z,p.y+1.7,p.x),i)
    assert.equal(p.liftProgress,Number(i!==0))
    assert.ok(!gear.equipped && !gear.lit && !gear.engulf)
    assert.equal(keys.liftPanel,true)
    assert.deepEqual([keys.forward,keys.side,keys.vertical,keys.waterBoost,keys.run,keys.jump],[0,0,0,false,false,false])
    if(i===1)assert.equal(-p.z,lift.center)
    if(i===2)assert.ok(-p.z>574 && -p.z<812 && !p.grounded)
    if(i===3)assert.ok(p.grounded)
    const s=-p.z
    assert.equal(step(p,keys,1/120),false)
    if(i===2)assert.ok(-p.z>s,"the current carries the player")
    else assert.equal(-p.z,s,'No stuck movement survives a location change')
  }
})
