import test from 'node:test'
import assert from 'node:assert/strict'
import { MeshBasicMaterial, Matrix4, Vector3 } from 'three'
import { yardLitter } from '../src/shaft/layers/yardLitter.ts'
import { groundPieces } from '../src/shaft/layers/yardDebris.ts'
import { garageScrapSurface,clearDebrisSite } from '../src/shaft/layers/garageLitter.ts'
import { deckHeight,starterHeight } from '../src/shaft/starter.ts'

test('three recognizable printed kinds join the scatter as small instanced meshes, not billboard pictures',()=>{
  const base=new MeshBasicMaterial(),scene=yardLitter(base,{value:0})
  const names=['Candy paper | Bobs','Milk tins | condensed','Cartons | L&M']
  const result=names.map((name,i)=>{
    const mesh=scene.mesh.getObjectByName(name)
    assert.ok(mesh?.isInstancedMesh,name)
    assert.equal(mesh.count,groundPieces.filter(p=>p.kind===3+i).length)
    assert.ok(mesh.count>=6 && mesh.count<=28)
    const geo=mesh.geometry;geo.computeBoundingBox()
    const size=geo.boundingBox.getSize(new Vector3())
    assert.ok(size.x>.045 && size.y>.008 && size.z>.028,'mesh has a real folded or hollow volume')
    assert.ok(geo.index.count/3<=130,'tiny objects stay low-poly')
    const uv=geo.attributes.uv
    for(let k=0;k<uv.count;k++){assert.ok(uv.getX(k)>0 && uv.getX(k)<1 && uv.getY(k)>.5 && uv.getY(k)<1)}
    const sites=groundPieces.filter(p=>p.kind===3+i)
    const m=new Matrix4()
    sites.forEach(({x,z},index)=>{
      mesh.getMatrixAt(index,m)
      const y=starterHeight(x,z)-deckHeight+garageScrapSurface(x,z)
      assert.ok(Math.abs(m.elements[13]-y)<.0001)
      assert.ok(clearDebrisSite(x,z,.13))
    })
    return mesh.material
  })
  assert.ok(result.every(mat=>mat===result[0]&&mat!==base))
  const shader={uniforms:{},vertexShader:'',fragmentShader:'void main(){\n#include <colorspace_fragment>\n}'}
  result[0].onBeforeCompile(shader,null)
  assert.ok(shader.uniforms.litterBayVoltage)
})

test('crimped skin cream, toothpaste and glue share one volumetric instanced batch',()=>{
  const root=yardLitter(new MeshBasicMaterial()).mesh
  const mesh=root.children.find(m=>m.geometry?.getAttribute('tubePrint'))
  assert.ok(mesh?.isInstancedMesh)
  assert.match(mesh.name,/La Roche-Posay/)
  assert.equal(mesh.count,7)
  const ids=[...mesh.geometry.attributes.tubePrint.array]
  assert.deepEqual([...new Set(ids)].sort(),[0,1,2])
  const sites=groundPieces.filter(p=>p.kind===11)
  assert.ok(sites.some((p,i)=>ids[i]===0 && Math.hypot(p.x-17.5,p.z+1.6)<1))
  mesh.geometry.computeBoundingBox()
  const size=mesh.geometry.boundingBox.getSize(new Vector3())
  assert.ok(size.x>.065 && size.z>.17 && size.y>.04)
})
