import test from 'node:test'
import assert from 'node:assert/strict'
import { practicalStrength, yardWorkLight, garageTaskLights, garageWorktops, tableBlocksPractical, yardBackWall } from '../src/shaft/layers/taskLights.ts'
import { yardProps } from '../src/shaft/repairYard.ts'

test('the rear practical follows the pump and drill, without sending light behind its mounting plane',()=>{
  const [x,z]=yardProps.compressor,[u,v]=yardProps.auger
  assert.ok(practicalStrength(yardWorkLight,x,.95,z)>.24)
  assert.ok(practicalStrength(yardWorkLight,u,1.45,v)>.18)
  assert.ok(practicalStrength(yardWorkLight,25.4,0,5.25)>.20)
  for(const p of [[25.39,1.4,yardBackWall], [25.39,1.6,yardBackWall-.3], [25.39,2.52,5.1], [29.5,0,7.6]]){
    assert.equal(practicalStrength(yardWorkLight,...p),0)
  }
})

test('workshop light is concentrated on the worktop and the drill, not the ceiling or far wall',()=>{
  const [bench,press]=garageTaskLights
  assert.ok(practicalStrength(bench,.04,.96,1.58)>.43)
  assert.ok(practicalStrength(press,-1.62,1.38,-1.12)>.32)
  assert.ok(practicalStrength(bench,-1.7,.96,-1)===0)
  assert.ok(practicalStrength(press,.4,1.1,-.8)===0)
  assert.ok(practicalStrength(bench,0,2.65,1.35)===0)
  const [worktop,drillTop]=garageWorktops
  assert.equal(tableBlocksPractical(bench,worktop,-.21,.55,1.56),true)
  assert.equal(tableBlocksPractical(bench,worktop,-.21,.98,1.56),false)
  assert.equal(tableBlocksPractical(press,drillTop,-1.69,.55,-1.02),true)
})
