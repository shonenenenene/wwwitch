import test from 'node:test'
import assert from 'node:assert/strict'
import { createMissionNotice,firstMissionDelay } from '../src/missionNotice.ts'
import { createIntroQuest, treeInspectionSeconds, diagnosisSeconds, restoreTravelSeconds, restoreHoldSeconds } from '../src/shaft/introQuest.ts'

test('HUD announces each actual sub-mission once per visible change, including the short restored beat',()=>{
  const mission=createMissionNotice(),q=createIntroQuest()
  const check=(id)=>{
    assert.equal(q.goalId,id)
    assert.equal(mission.present(q.goalId),true)
    assert.equal(mission.present(q.goalId),false,'pause/resume or language switching must not show it again')
  }
  check('life')
  q.inspectTree()
  assert.equal(mission.present(q.goalId),false)
  q.frame({x:31,y:.54,z:-4.14},treeInspectionSeconds)
  check('search')
  q.frame({x:25,y:.54,z:2.35},.09)
  assert.ok(q.readComputer())
  q.frame({x:25,y:.54,z:2.35},3)
  check('fault')
  q.frame({x:0,y:0,z:0},14) // camera waits while earlier lines finish
  q.inspectFeeder()
  assert.equal(mission.present(q.goalId),false,'the diagnostic cut is still the same objective')
  q.frame({x:31.82,y:.54,z:.615},diagnosisSeconds)
  check('relay')
  q.usePanel()
  check('restoring')
  q.frame({x:31.82,y:.54,z:.615},restoreTravelSeconds)
  check('restored')
  q.frame({x:31.82,y:.54,z:.615},restoreHoldSeconds)
  check('read')
})

test('the first announcement waits one simulation second and does not replay after a pause',()=>{
  const mission=createMissionNotice(firstMissionDelay)
  assert.equal(firstMissionDelay,1)
  assert.equal(mission.ready,false)
  assert.equal(mission.present('life'),false)
  for(let i=0;i<54;i++)assert.equal(mission.advance(1/60),false)
  assert.equal(mission.ready,false)
  // Focus loss leaves the clock untouched, even if the UI consults the mission again.
  assert.equal(mission.present('life'),false)
  assert.equal(mission.advance(0),false)
  for(let i=0;i<5;i++)assert.equal(mission.advance(1/60),false)
  assert.equal(mission.advance(1/60),true)
  assert.equal(mission.ready,true)
  assert.equal(mission.present('life'),true)
  assert.equal(mission.advance(.75),false)
  assert.equal(mission.present('life'),false)
  assert.equal(mission.present('search'),true)
  mission.clear(firstMissionDelay)
  assert.equal(mission.present('life'),false)
  assert.equal(mission.advance(1),true)
  assert.equal(mission.present('life'),true)
})

test('only an explicit fresh run clears the shown sub-mission',()=>{
  const mission=createMissionNotice()
  assert.equal(mission.present('life'),true)
  assert.equal(mission.present('life'),false)
  mission.clear()
  assert.equal(mission.present('life'),true)
  assert.equal(mission.present('life'),false)
})
