import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector2} from 'three'
import {buildPlatformDoll} from '../src/shaft/layers/platformDoll.ts'

test('pylon wind bends free hair tips, never porcelain, clothing or the secured crown',()=>{
  const doll=buildPlatformDoll(), mesh=doll.children[0]
  assert.equal(doll.children.length,1)
  const {hairFlex:weights,position,uv}=mesh.geometry.attributes
  assert.ok(weights,'the original sculpture has per-vertex hair attachment weights')
  assert.equal(weights.count,position.count)
  assert.ok(weights.array instanceof Uint8Array && weights.normalized)
  let fixed=0,moving=0,pinnedScalp=0,looseEnds=0,tipLeft=0,tipRight=0
  for(let i=0;i<weights.count;i++){
    const w=weights.getX(i),x=position.getX(i),y=position.getY(i)
    const hairTile=uv.getX(i)>.75 && uv.getY(i)<.5
    if(!hairTile || y<.6)assert.equal(w,0)
    if(!w){fixed++;if(hairTile && y>1.02)pinnedScalp++;continue}
    moving++
    if(w>.85){looseEnds++;if(x>0)tipRight++;else tipLeft++}
  }
  assert.ok(moving>150 && fixed>moving*5 && pinnedScalp>150)
  assert.ok(looseEnds>20 && tipLeft>5 && tipRight>5)
  mesh.geometry.dispose();mesh.material.dispose()
})

test('hair gust changes phase gently, stays within centimetres, and switches off for reduced motion',async()=>{
  const {sampleDollBreeze}=await import('../src/shaft/layers/dollBreeze.ts')
  const out=new Vector2();let min=Infinity,max=-Infinity,previous
  for(let i=0;i<900;i++){
    sampleDollBreeze(out,i/60,false)
    min=Math.min(min,out.x,out.y);max=Math.max(max,out.x,out.y)
    assert.ok(Math.max(Math.abs(out.x),Math.abs(out.y))<.035)
    if(previous)assert.ok(out.distanceTo(previous)<.0015,'no jumps between animation frames')
    previous=out.clone()
  }
  assert.ok(max-min>.026)
  sampleDollBreeze(out,55,true);assert.deepEqual(out.toArray(),[0,0])
})

