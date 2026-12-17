import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { finalAssembly } from '../src/shaft/layers/finalAssembly.ts'

function scene(){
  const stone=new Batch(), metal=new Batch(), root=new Group()
  finalAssembly({stone,metal})
  const material=new MeshBasicMaterial()
  stone.attach(root,material)
  metal.attach(root,material)
  root.updateMatrixWorld(true)
  return root
}
const root=scene()
function hits(origin,direction){
  const caster=new Raycaster(new Vector3(...origin),new Vector3(...direction).normalize())
  return caster.intersectObjects(root.children).map(h=>h.point)
}

const hit=(origin,direction)=>hits(origin,direction)[0]

test('assembly keeps the route and its sun axis clear, with all detail in a single stone batch',()=>{
  let count=0,ymax=-Infinity
  assert.equal(root.children.length,1)
  for(const {geometry} of root.children){
    const p=geometry.getAttribute('position'), uv=geometry.getAttribute('uv')
    assert.equal(p.count,uv.count)
    count+=geometry.index.count/3
    for(let i=0;i<p.count;i++){
      const x=p.getX(i), y=p.getY(i), s=-p.getZ(i)
      assert.ok(x>=24 && x<=102 && s>=925 && s<=993)
      assert.ok(Number.isFinite(uv.getX(i)) && Number.isFinite(uv.getY(i)))
      ymax=Math.max(ymax,y)
    }
  }
  assert.ok(ymax>46 && ymax<49)
  assert.ok(count<3100,'stable mobile silhouette budget: '+count)
})

test('portico has real sheltered depth and alternating piers; roof is not a flat box',()=>{
  const pier=hit([0,-19,-934],[1,0,0]), gap=hit([0,-19,-938],[1,0,0])
  assert.ok(pier && gap && gap.x-pier.x>10)
  const lip=hit([36.3,20,-941],[0,-1,0]), trough=hit([46.4,20,-941],[0,-1,0])
  assert.ok(lip && trough && lip.y-trough.y>4.5)
})

test('oblique hyperbolic chamber has a hollow mouth; angular council roof is a distinct landmark',()=>{
  const bore=hit([70,58,-954],[0,-1,0])
  assert.ok(bore && bore.y<0,'no disk fills the top')
  const lower=hit([110,-4,-954],[-1,0,0]), throat=hit([110,16,-954],[-1,0,0])
  const lip=hit([110,39,-954],[-1,0,0])
  assert.ok(lower && throat && lip && lower.x-throat.x>2 && lip.x-throat.x>2)
  const lantern=hit([86.25,56,-977],[0,-1,0]), shoulder=hit([72,56,-970],[0,-1,0])
  assert.ok(lantern && shoulder && lantern.y>14 && shoulder.y<0)
})

test('plaza has one exposed stone skin and a recessed dry basin, not overlays',()=>{
  const slab=hits([28.03,4,-933.13],[0,-1,0])
  assert.equal(slab.filter(p=>Math.abs(p.y+38)<.05).length,1,'plaza skin has no twin face')
  const basin=hits([30.72,4,-942.81],[0,-1,0])
  assert.ok(basin[0]?.y<slab[0].y-.4,'basin floor is a carved recess')
  assert.equal(basin.filter(p=>Math.abs(p.y-basin[0].y)<.12).length,1,'no painted reflection directly above floor')
})

test('cross pieces of the square facade do not share overlapping near-coplanar fronts',()=>{
  const front=hits([57.47,-36.01,-922],[0,0,-1])
  assert.ok(front.length>0)
  assert.equal(front.filter(p=>Math.abs(p.z-front[0].z)<.12).length,1)
})
