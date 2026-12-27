import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, InstancedMesh, Mesh, MeshBasicMaterial, BoxGeometry } from 'three'
import { createShaderWarmup } from '../src/shaft/shaderWarmup.ts'

test('Prepare hidden sections a material at a time without moving objects or changing visibility',()=>{
  const tasks=new Set(),done=[]
  const warm=createShaderWarmup(run=>{tasks.add(run);return ()=>tasks.delete(run)})
  const flush=()=>{const [job]=tasks;tasks.delete(job);job()}
  const zone=new Group(),tile=new BoxGeometry(),stone=new MeshBasicMaterial()
  zone.visible=false
  zone.add(new Mesh(tile,stone),new Mesh(tile,stone),new InstancedMesh(tile,stone,2))
  warm.add(zone)
  assert.equal(tasks.size,0)
  const stop=warm.start(o=>done.push(o))
  assert.equal(done.length,0)
  flush()
  assert.equal(done.length,1)
  stop()
  assert.equal(tasks.size,0)
  warm.start(o=>done.push(o))
  flush()
  assert.equal(tasks.size,0)
  assert.equal(done[1].isInstancedMesh,true)
  assert.ok(zone.children.every(o=>o.parent===zone))
  assert.equal(zone.visible,false)
  warm.add(zone)
  assert.equal(tasks.size,0)
  const extra=new Mesh(tile,new MeshBasicMaterial())
  warm.add(extra)
  flush()
  assert.equal(done.at(-1),extra)
  warm.reset()
  assert.equal(tasks.size,1)
  warm.dispose()
  assert.equal(tasks.size,0)
})
