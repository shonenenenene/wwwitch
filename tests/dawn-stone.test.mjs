import assert from 'node:assert/strict'
import test from 'node:test'
import { dawnLandmarkLayout, dawnLandmarks } from '../src/shaft/layers/dawnLandmarks.ts'
import { Batch } from '../src/shaft/batch.ts'
import { Group,MeshBasicMaterial,Box3,Vector3,Raycaster,DoubleSide } from 'three'
import { exit,end,routeAt } from '../src/shaft/route.ts'

test('Каменные здания крупнее и разнесены; маршруту остаётся просвет',()=>{
  const results=[]
  for(const layout of dawnLandmarkLayout){
    assert.ok(layout.scale>=6.5)
    const b=new Batch(),g=new Group(),mat=new MeshBasicMaterial({side:DoubleSide})
    dawnLandmarks(b,layout.name)
    b.attach(g,mat);g.updateMatrixWorld(true)
    const box=new Box3().setFromObject(g)
    assert.ok(box.getSize(new Vector3()).y>350)
    results.push(box)
    const look=(s,k)=>{const a=routeAt(s);return new Vector3(a.x+k*a.width/2,a.y+1.6,-s)}
    for(let s=exit;s<end;s+=2)for(const k of [-.8,0,.8]){
      const a=look(s,k),d=look(s+2,k).sub(a)
      assert.equal(new Raycaster(a,d.clone().normalize(),0,d.length()).intersectObject(g).length,0)
    }
    const colors=g.children[0].geometry.getAttribute('color')
    for(let i=0;i<colors.count;i++)assert.ok(Math.abs(colors.getX(i)-colors.getZ(i))<.08)
    g.children[0].geometry.dispose();mat.dispose()
  }
  for(const [i,a] of results.entries())for(const b of results.slice(i+1)){
    assert.equal(a.intersectsBox(b),false,'здания не должны врастать друг в друга')
  }
})

test('the dawn puddle shader is separated from rain, masked to the deck and band-limited', async () => {
  const { applyPS1Material, lightingUniforms } = await import('../src/components/Scene/ps1.ts')
  const material = new MeshBasicMaterial()
  try {
    applyPS1Material(material, {shaft:true,lighting:lightingUniforms()})
    const shader = {vertexShader:'#include <project_vertex>',fragmentShader:'#include <colorspace_fragment>',uniforms:{}}
    material.onBeforeCompile(shader)
    const source=shader.fragmentShader
    assert.match(source,/cross\(dFdx\(p\),dFdy\(p\)\)/)
    assert.match(source,/day\s*\*\s*dawnDeckSlick\([^)]+\)/)
    assert.match(source,/dawnPuddles[\s\S]+fwidth\(phase\)/)
    assert.match(source,/rain\s*\*\s*\(\.07\+\.15\*puddles\+\.42\*flash\)/)
  } finally {
    material.dispose()
  }
})
