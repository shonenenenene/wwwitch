import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { yardTarp, tarpPin } from '../src/shaft/layers/yardTarps.ts'

function sample(dx,dz,index) {
  const cover={x:22,z:3,width:3.26,reach:2.17,height:2.54,dx,dz}
  const batch=new Batch(), group=new Group()
  yardTarp(batch,cover,index)
  batch.attach(group,new MeshBasicMaterial())
  const hit=(u,v,fromTop=true) => {
    const x=cover.x+dz*u+dx*v, z=cover.z-dx*u+dz*v
    const ray=new Raycaster(new Vector3(x,fromTop?4:1,z),new Vector3(0,fromTop?-1:1,0))
    return ray.intersectObject(group)[0]?.point.y
  }
  return {cover,group,hit}
}

test('Середина брезента провисает между креплениями, обе стороны видимы без DoubleSide',()=>{
  for(const [dx,dz,index] of [[0,1,2],[0,1,3],[0,-1,4],[1,0,1]]) {
    const {cover,hit}=sample(dx,dz,index)
    const v=cover.reach*.5, mid=hit(0,v)
    assert.ok(mid>2.33 && mid<cover.height-.065)
    assert.ok(Math.abs(mid-hit(0,v,false))<.025)
    assert.ok(mid+.035<(hit(-1.39,v)+hit(1.39,v))/2)
    assert.ok(hit(0,.14)>hit(0,cover.reach-.21))
  }
})

test('Нет стоек в проходе; шнуры доходят до угловых опор во всех ориентациях',()=>{
  for(const [dx,dz,index] of [[0,1,2],[0,1,3],[0,-1,4],[1,0,1]]) {
    const {group,cover,hit}=sample(dx,dz,index)
    const {x,z,width,reach,height}=cover
    const pos=group.children[0].geometry.attributes.position
    const pins=[]
    for(const side of [-1,1]) for(const edge of [0,1]) {
      const pin=tarpPin(cover,index,side,edge)
      assert.ok(Math.abs(pin[0]-x-dz*side*width/2-dx*edge*reach)<.001)
      assert.ok(Math.abs(pin[2]-z+dx*side*width/2-dz*edge*reach)<.001)
      pins.push(new Vector3(...pin))
    }
    const p=new Vector3()
    for(let i=0;i<pos.count;i++) {
      p.fromBufferAttribute(pos,i)
      assert.ok(p.y>=2.33 && p.y<=height+.045)
      assert.ok(Math.abs((p.x-x)*dz-(p.z-z)*dx)<=width/2+.033)
      const depth=(p.x-x)*dx+(p.z-z)*dz
      assert.ok(depth>=-.033 && depth<=reach+.033)
      for(let j=pins.length-1;j>=0;j--) if(p.distanceTo(pins[j])<.025) pins.splice(j,1)
    }
    assert.equal(pins.length,0)
    assert.equal(hit(0,reach-.015),undefined,'Кромка натянута дугой, а не прямоугольным листом')
  }
})
