import test from 'node:test'
import assert from 'node:assert/strict'
import { nearby } from '../src/shaft/home.ts'
import { pivotPoint, repairShedSite as shop, receiver, yardTree } from '../src/shaft/repairYard.ts'
import { breeze, sourceMix, hangingLine } from '../src/shaft/yardLife.ts'

test('У приёмника своё действие, через стену и у верстака оно не срабатывает',()=>{
  const at=(u,v)=>nearby(...pivotPoint(shop,shop.x+u,shop.z+v))
  assert.equal(at(1,.4),'radio')
  assert.equal(at(.55,-.39),'radio') // кнопка появляется уже на подходе внутри гаража
  assert.equal(at(.40,.35),'radio') // у прохода, а не только вплотную к правой тумбе
  assert.equal(at(1.2,-2.22),null) // снаружи перед порогом
  assert.equal(at(0,.4),null)
  assert.equal(at(1,.97),null)
  assert.equal(at(2.36,.41),null)
  assert.equal(at(.23,-.88),null)
})

test('Уровень и стереопанорама зависят от положения и взгляда',()=>{
  const [x,z]=receiver.world
  const front=sourceMix(x,z,0,x+1,z)
  assert.ok(front.gain>.5 && front.pan>0)
  assert.ok(sourceMix(x,z,Math.PI,x+1,z).pan<0)
  assert.ok(sourceMix(x,z,0,x-6,z).gain<front.gain)
  assert.equal(sourceMix(x,z,0,yardTree.x+5,yardTree.z).gain,0)
  assert.deepEqual(sourceMix(x,z,0,x,z),{gain:1,pan:0})
})

test('Порывы ограничены, концы кабеля закреплены при любом ветре',()=>{
  const a=[20,4,0],b=[22,5,-11]
  const samples=Array.from({length:400},(_,i)=>breeze(i*.1))
  assert.ok(Math.max(...samples)>.75 && Math.min(...samples)<.35)
  for(const wind of samples){
    assert.ok(wind>=0 && wind<=1)
    assert.deepEqual(hangingLine(a,b,.8,0,wind),a)
    assert.deepEqual(hangingLine(a,b,.8,1,wind),b)
    const p=hangingLine(a,b,.8,.5,wind)
    assert.ok(p[1]>3.5 && p[1]<3.9)
  }
})
