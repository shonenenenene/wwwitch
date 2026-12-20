import assert from 'node:assert/strict'
import test from 'node:test'
import { weather } from '../src/shaft/journey.ts'
import { end, routeAt } from '../src/shaft/route.ts'

test('Дождь гаснет при погружении, после всплытия день, на суше туман не скачет', () => {
  const view = s => weather(s, routeAt(s).y + 1.7, 9.2, false)
  assert.equal(view(0).garden, 1)
  assert.equal(view(100).rain, 0)
  assert.ok(view(260).rain>0 && view(260).rain<1)
  assert.equal(view(440).rain, 1)
  assert.ok(weather(514,-37,9.2,false).rain > .7)
  assert.ok(view(514).spray > .7)
  assert.equal(view(590).water, 1)
  assert.equal(view(590).rain, 0)
  assert.equal(view(940).dawn, 1)
  assert.equal(weather(440, -15, 9.2, true).flash, 0)
  for (let s = 0; s <= end; s++) {
    const { garden, night, dawn, water } = view(s)
    assert.ok(Math.abs(garden + night + dawn + water - 1) < .001)
  }
})

test('Молния на миг освещает всю Чёрную шахту, но не вагончик или Глубину', () => {
  const peak = 13.32
  const at = (s,time,reduced=false) => weather(s,routeAt(s).y+1.7,time,reduced).flash
  for(const s of [56, 121, 262, 420, 487]) {
    assert.ok(at(s,peak)>.72, 'Вспышка видна на участке '+s)
    assert.equal(at(s,peak+1.1),0)
    assert.equal(at(s,peak,true),0)
  }
  for(const s of [0, 27, 512, 650, 742, 844, 940]) assert.equal(at(s,peak),0)
  assert.equal(weather(487,-100,peak,false).flash,0)
})

test('Гроза идёт с разными интервалами и оставляет время на темноту',()=>{
  const times=[]
  let last=-2
  for(let i=0;i<1200;i++){
    const t=i*.05
    if(weather(121,-27,t,false).flash>.5){
      if(t-last>1)times.push(t)
      last=t
    }
  }
  assert.ok(times.length>=14 && times.length<=16)
  assert.ok(Math.abs(times[2]-2*times[1]+times[0])>.4)
})

test('Дальнюю молнию иногда видно отдельно от рассеянной вспышки; сильные удары разделены',()=>{
  const samples=Array.from({length:1600},(_,i)=>weather(121,-27,i*.01,false))
  assert.ok(samples.some(w=>w.bolt>.5))
  assert.ok(samples.some(w=>w.flash>.7 && w.bolt===0),'не каждая вспышка рисует разряд')
  const ids=new Map()
  for(const [i,w] of samples.entries())if(w.storm && !ids.has(w.storm.id))ids.set(w.storm.id,i*.01)
  assert.equal(ids.size,4)
  assert.ok([...ids.values()].every((t,i,all)=>!i || t-all[i-1]>3.1))
  assert.equal(weather(0,1.7,13.32,false).storm,null)
  assert.equal(weather(121,-27,13.32,true).bolt,0)
})

test('The lance reveal fires once per approach and honours reduced motion',async()=>{
  const {createLanceCue}=await import('../src/shaft/journey.ts')
  const cue=createLanceCue()
  const at=(s,reduced=false)=>{
    const w=weather(s,routeAt(s).y+1.7,1,reduced)
    cue(w,.1,reduced)
    return w.flash
  }
  assert.equal(at(315,true),0)
  at(315)
  for(let i=0;i<6;i++)assert.ok(at(316)>1)
  for(let i=0;i<15;i++)at(317)
  assert.equal(at(318),0)
  at(120);at(315)
  assert.ok(at(316)>1)
})
