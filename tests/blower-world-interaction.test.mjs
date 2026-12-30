import test from 'node:test'
import assert from 'node:assert/strict'
import {createIntroQuest} from '../src/shaft/introQuest.ts'
import {spawn} from '../src/shaft/motion.ts'
import {aimedQuestYardAction,blowerWorldAction} from '../src/shaft/robotScanner.ts'
import {dollSite,servicePanelPoint} from '../src/shaft/serviceWalk.ts'
import {deckHeight,homeX,homeZ} from '../src/shaft/starter.ts'
import {computerX} from '../src/shaft/cabin/electronics.ts'
function setup(x,y,z,look){
  const p=Object.assign(spawn(),{x,y,z,grounded:true});Object.assign(p.broom,{held:true,rack:1})
  const dx=look[0]-x,dy=look[1]-y-1.7,dz=look[2]-z
  return [p,{yaw:Math.atan2(-dx,-dz),pitch:Math.atan2(dy,Math.hypot(dx,dz))}]
}
test('live relay takes priority over throwing the blower, but not through its back',()=>{
  const q=createIntroQuest(),[x,y,z]=servicePanelPoint(0,0,1.3)
  const [p,aim]=setup(x,y,z,servicePanelPoint(0,1.12,.19));
  assert.equal(blowerWorldAction(q,p,aim,'touch'),null)
  q.reset('fault')
  assert.equal(aimedQuestYardAction(q,p,aim,'touch'),'pylonPanel');
  assert.equal(blowerWorldAction(q,p,aim,'touch'),'pylonPanel');
  const away={...aim,yaw:aim.yaw+Math.PI}
  assert.equal(blowerWorldAction(q,p,away,'touch'),null);
  assert.equal(aimedQuestYardAction(q,p,away,'touch'),'dropBroom');
  assert.equal(p.broom.held,true);
})
test('a dark computer stays unavailable even while holding the blower; power enables it',()=>{
  const q=createIntroQuest();const [p,aim]=setup(homeX+.73,deckHeight,homeZ-1.69,[homeX+computerX,deckHeight+1.28,homeZ-1.79]);
  assert.equal(blowerWorldAction(q,p,aim,'keys'),'desk')
  q.reset('fault')
  assert.equal(blowerWorldAction(q,p,aim,'keys'),null);q.reset('powered');
  assert.equal(blowerWorldAction(q,p,aim,'keys'),'desk');
  p.broom.rack=0;assert.equal(blowerWorldAction(q,p,aim,'keys'),null);
})
test('the powered doll is interactable with the blower still in hand',()=>{
  const q=createIntroQuest();q.reset('powered');
  const [p,aim]=setup(dollSite.x-1.3,dollSite.y,dollSite.z,[dollSite.x,dollSite.y+1,dollSite.z]);
  assert.equal(blowerWorldAction(q,p,aim,'keys'),'doll');
  assert.ok(p.broom.held);
})
