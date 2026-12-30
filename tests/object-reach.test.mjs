import test from 'node:test'
import assert from 'node:assert/strict'
import { createIntroQuest,questYardAction } from '../src/shaft/introQuest.ts'
import { spawn } from '../src/shaft/motion.ts'
import { finalLantern,nearFinalLantern } from '../src/shaft/returnLantern.ts'
import { nearServicePanel,servicePanelPoint } from '../src/shaft/serviceWalk.ts'
import { nearUpperPanel,yardAction } from '../src/shaft/yardActions.ts'
import { pivotPoint,receiver,repairShedSite,yardProps,yardTree } from '../src/shaft/repairYard.ts'
import { deckHeight as floor,homeX,homeZ } from '../src/shaft/starter.ts'

function place(x,z,y=floor){return Object.assign(spawn(),{x,y,z,grounded:true})}
test('yard object actions give modest extra approach distance without leaking through the garage or trailer',()=>{
  const [x,z]=yardProps.sweeper
  assert.equal(yardAction(place(x+1.5,z)),'takeBroom')
  assert.notEqual(yardAction(place(x,z-1.46)),'takeBroom','inside the trailer cannot grab the broom')
  assert.notEqual(yardAction(place(x+.34,z-1.36)),'takeBroom','edge reach cannot cross the trailer corner')
  const shop=repairShedSite
  assert.equal(yardAction(place(...pivotPoint(shop,shop.x+.9,shop.z-.91))),'radio')
  assert.notEqual(yardAction(place(...pivotPoint(shop,shop.x+2.25,receiver.z))),'radio','garage wall wins')
  assert.equal(yardAction(place(homeX+.73,homeZ-1.69)),'desk')
  const fringe=pivotPoint(yardTree,yardTree.x,yardTree.z+1.96)
  assert.equal(yardAction(place(...fringe)),'tree')
})
test('touch extends reach for grounded objects without letting players use them through a barrier',()=>{
  const q=createIntroQuest()
  const atTree=place(...pivotPoint(yardTree,yardTree.x,yardTree.z+2.42))
  assert.notEqual(questYardAction(q,atTree,'keys'),'tree')
  assert.equal(questYardAction(q,atTree,'touch'),'tree')
  assert.notEqual(questYardAction(q,{...atTree,grounded:false},'touch'),'tree')
  const relay=(d)=>{const [x,y,z]=servicePanelPoint(0,0,d);return place(x,z,y)}
  q.reset('fault')
  assert.notEqual(questYardAction(q,relay(2.26),'keys'),'pylonPanel')
  assert.equal(questYardAction(q,relay(2.26),'touch'),'pylonPanel')
  assert.notEqual(questYardAction(q,relay(-1),'touch'),'pylonPanel')
  q.reset('powered')
  assert.notEqual(questYardAction(q,relay(2.26),'touch'),'pylonPanel')
})
test('top electrical cabinet can only be checked from the real door side while enabled',()=>{
  const [x,z]=yardProps.cabinet
  assert.equal(nearUpperPanel(place(x+1.72,z)),true)
  assert.equal(yardAction(place(x+1.72,z),true),'upperPanel')
  assert.notEqual(yardAction(place(x+1.72,z)),'upperPanel')
  for(const p of [place(x-1.08,z),place(x+1.72,z,floor-1.1),place(x+2.4,z),{...place(x+1.72,z),grounded:false}]){
    assert.notEqual(yardAction(p,true),'upperPanel')
  }
})
test('relay and return lantern can be reached from slightly farther away on their own floor only',()=>{
  const [x,y,z]=servicePanelPoint(0,0,1.74)
  assert.equal(nearServicePanel({x,y,z}),true)
  assert.equal(nearServicePanel({x,y:y+3,z}),false)
  const p=Object.assign(spawn(15),{x:finalLantern.x,y:finalLantern.y,z:finalLantern.z+2.56,grounded:true})
  assert.equal(nearFinalLantern(p),true)
  assert.equal(nearFinalLantern({...p,grounded:false}),false)
})
