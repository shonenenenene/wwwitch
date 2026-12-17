import test from 'node:test'
import assert from 'node:assert/strict'
import { cabinClock } from '../src/shaft/cabin/clock.ts'

test('Циферблат центрирован и перерисовывается только при смене минуты',()=>{
  const rects=[], glyphs=[], blur=[]
  const noop=()=>{}
  const canvas={getContext:()=>({
    set shadowBlur(value){blur.push(value)},
    fillRect:(...args)=>rects.push(args),
    translate:(...args)=>glyphs.push(args),
    save:noop,restore:noop,scale:noop,beginPath:noop,moveTo:noop,lineTo:noop,stroke:noop,
  })}
  const original=globalThis.document
  globalThis.document={createElement:()=>canvas}
  try {
    const {mesh,update}=cabinClock()
    const midnight=new Date(2026,11,17,0,0,0)
    update(.4,false,midnight)
    const centers=glyphs.slice(-4).map(([x])=>x+25)
    assert.equal((centers[0]+centers[3])/2,canvas.width/2)
    assert.equal((centers[1]+centers[2])/2,canvas.width/2)
    assert.ok(rects.slice(-2).every(([x,y,w])=>x+w/2===canvas.width/2))
    const {map,color}=mesh.material
    const version=map.version, brightness=color.r
    update(.7,false,new Date(2026,11,17,0,0,12))
    assert.equal(map.version,version)
    assert.notEqual(color.r,brightness)
    const levels=Array.from({length:120},(_,i)=>{ update(i/60,false,midnight); return color.r })
    assert.ok(Math.max(...levels)-Math.min(...levels)>.18 && Math.min(...levels)>.60)
    assert.ok(Math.max(...blur)>12,'Вокруг сегментов появился мягкий ореол')
    assert.equal(map.version,version)
    update(.8,true,new Date(2026,11,17,0,1,1))
    assert.equal(color.r,1)
    assert.equal(map.version,version+1)
    mesh.geometry.dispose()
    map.dispose()
    mesh.material.dispose()
  } finally {
    if(original===undefined)delete globalThis.document
    else globalThis.document=original
  }
})
