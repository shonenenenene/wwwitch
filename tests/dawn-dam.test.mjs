import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, DoubleSide, Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { dawnDam, dawnDamSpills } from '../src/shaft/layers/dawnDam.ts'
import { routeAt, waterfall, waterLevel } from '../src/shaft/route.ts'

const scene = new Group(), stone = new Batch(), metal = new Batch()
dawnDam({stone,metal})
stone.attach(scene,new MeshBasicMaterial())
metal.attach(scene,new MeshBasicMaterial())
scene.updateMatrixWorld(true)
const ray = (xyz,dir,n=500)=> new Raycaster(new Vector3(...xyz),new Vector3(...dir).normalize(),0,n).intersectObjects(scene.children)
const bore=(s,dx=0,dy=0)=>{const r=routeAt(s);return [r.x+dx,r.y+1.7+dy,-s]}
const lip=waterfall.lip
const centres = [-216,-108,0,108,216]
const face=(x,y,n=80)=>ray([x,y,-lip-10],[0,0,1],n)[0]

test('the shoulders and crest reach beyond the camera far plane instead of ending in empty sky',()=>{
  const b=new Box3().setFromObject(scene)
  assert.ok(b.max.y>740 && b.max.x>900 && b.min.x< -900)
  assert.ok(b.min.y<waterLevel-140)
  assert.ok(b.min.z>= -lip-.65)
  assert.ok(scene.children.length<=2)
  assert.ok(scene.children.reduce((sum,m)=>sum+m.geometry.index.count/3,0)<10000)
})
test('five widely spaced metal mouths share the same clear bore and rim, and the removed bays are solid',()=>{
  for(const centre of centres)for(let i=0;i<24;i++){
    const a=2*Math.PI*i/24+.009
    const [ex,ey]=bore(lip,centre+6.65*Math.cos(a),6.65*Math.sin(a))
    assert.equal(face(ex,ey,16),undefined,'unblocked circular throat at '+centre)
    const [x,y]=bore(lip,centre+8.07*Math.cos(a),8.07*Math.sin(a))
    const hit=face(x,y)
    assert.ok(hit && hit.object===scene.children[1],'steel ring at '+centre)
    assert.ok(-hit.point.z>lip+.45,'projecting metal lip at '+centre)
    const [wx,wy]=bore(lip,centre+11.5*Math.cos(a),11.5*Math.sin(a))
    const wall=face(wx,wy)
    assert.ok(wall && wall.point.z-hit.point.z>6,'outlet extends from the facade, not a flat hole')
  }
  for(const x of centres.filter(x=>x))assert.ok(face(x,bore(lip)[1]).distance>24,'deep wet auxiliary shaft')
  for(const x of [-72,-36,36,72]){
    const hit=face(x,bore(lip)[1])
    assert.equal(hit?.object,scene.children[0],'former mouth no longer leaves an opening')
    assert.ok(-hit.point.z<lip-6)
  }
})
test('every mouth uses identical flow geometry, trajectory and spray, starting inside the steel bore',()=>{
  assert.equal(dawnDamSpills.length,35)
  const at=centre=>dawnDamSpills.filter(f=>Math.abs(f.x-centre)<10).map(f=>({...f,x:f.x-centre}))
  const reference=at(0)
  assert.equal(reference.length,7)
  const axisY=routeAt(lip).y+1.7
  for(const c of centres){
    const flows=at(c)
    assert.equal(flows.length,reference.length)
    for(const [i,f] of flows.entries()){
      assert.deepEqual({...f,x:Math.round(f.x*100)/100},reference[i])
      assert.ok(-f.z>lip-2 && -f.z<lip+.62)
      assert.ok(Math.hypot(Math.abs(f.x)+f.width*.5,f.y-axisY)<7.23)
      assert.ok(f.bottom<waterLevel && f.reach>28 && f.dz<0)
      assert.ok(f.sprayCount>0)
    }
  }
})
test('dam clears the entire playable tube and central waterfall trajectory',()=>{
  const old=scene.children.map(m=>m.material.side)
  scene.children.forEach(m=>{m.material.side=DoubleSide})
  try{
    for(let s=796;s<waterfall.impact;s+=.5){
      for(const [x,y] of [[0,0],[-7,0],[7,0],[0,-7],[0,7]]){
        const p=bore(s,x,y),q=bore(s+.5,x,y),d=q.map((v,k)=>v-p[k])
        assert.equal(ray(p,d,Math.hypot(...d)).length,0,'occluded tube at '+s)
      }
    }
  }finally{scene.children.forEach((m,i)=>{m.material.side=old[i]})}
})
