import { writeFile } from 'node:fs/promises'
import { Document, NodeIO } from '@gltf-transform/core'
import { EXTMeshoptCompression } from '@gltf-transform/extensions'
import { MeshoptEncoder } from 'meshoptimizer'
import { loadSculta } from 'sculta-3d'
import { BufferGeometry, Float32BufferAttribute, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'

await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions([EXTMeshoptCompression])
  .registerDependencies({'meshopt.encoder':MeshoptEncoder})

export async function compile(model, addPart) {
  const sculta = await loadSculta()
  // Export in independent groups so each strict evaluation stays small, even for
  // heavily repeated parts. The original component names link back to the recipe.
  let imported=0
  for(let start=0;start<model.lines.length;start+=75){
    const session=sculta.createSession()
    let src
    try{
      const result=session.eval(model.lines.slice(start,start+75).join('\n'),{strict:true})
      if(!result.ok || result.boolean_approximate)throw Error(result.text)
      src=await io.readBinary(session.exportSceneBytes('glb'))
    } catch(error) {
      const offset=Number(error.message.match(/line (\d+)/)?.[1])-1
      throw new Error(model.lines[start+offset] ?? 'Sculta batch at part '+start,{cause:error})
    } finally {
      session.free()
    }
    for(const node of src.getRoot().listNodes()){
      addPart(node)
      imported++
    }
  }
  if(imported!==model.parts.size)throw Error('Sculta dropped parts')
}

// Trace local contact shadows during export. No BVH or lights in the browser.
export function ambientOcclusion(groups) {
  const occluders=new BufferGeometry()
  const triangles=[]
  for(const geo of groups.values()){
    for(const i of geo.indices)triangles.push(geo.positions[i*3],geo.positions[i*3+1],geo.positions[i*3+2])
  }
  occluders.setAttribute('position',new Float32BufferAttribute(triangles,3))
  const tree=new MeshBVH(occluders)
  const sample=new Ray()
  const up=new Vector3(0,1,0),right=new Vector3(1,0,0)
  const u=new Vector3(),v=new Vector3()
  const rays=Array.from({length:12},(_,i)=>{
    const radius=Math.sqrt((i+.5)/12),a=i*2.399963
    return [Math.cos(a)*radius,Math.sin(a)*radius,Math.sqrt(1-radius*radius)]
  })
  return (positions,j,n) => {
    sample.origin.fromArray(positions,j).addScaledVector(n,.003)
    u.crossVectors(Math.abs(n.y)>.92?right:up,n).normalize()
    v.crossVectors(n,u)
    let occlusion=0
    for(const [a,b,c] of rays){
      sample.direction.copy(n).multiplyScalar(c).addScaledVector(u,a).addScaledVector(v,b)
      const hit=tree.raycastFirst(sample,0,.001,.34)
      if(hit)occlusion+=1-hit.distance/.34
    }
    return occlusion/rays.length
  }
}

export async function writeModel(url,name,extras,groups,bake) {
  const doc=new Document(), buffer=doc.createBuffer()
  const scene=doc.createScene(name).setExtras(extras)
  doc.getRoot().setDefaultScene(scene)
  const accessor=(type,array)=>doc.createAccessor().setType(type).setArray(array).setBuffer(buffer)
  for(const [surface,data] of groups){
    const {positions,indices,uv}=data
    if(surface!=='metal' && uv.length!==positions.length/3*2)throw Error('Missing UV: '+surface)
    const Index=positions.length/3>=65535 ? Uint32Array : Uint16Array
    const p=doc.createPrimitive()
      .setIndices(accessor('SCALAR',new Index(indices)))
      .setAttribute('POSITION',accessor('VEC3',new Float32Array(positions)))
      .setAttribute('COLOR_0',accessor('VEC4',bake(data,surface)).setNormalized(true))
    if(data.actuator?.length)p.setAttribute('_ACTUATOR',accessor('SCALAR',new Uint8Array(data.actuator)))
    if(uv.length)p.setAttribute('TEXCOORD_0',accessor('VEC2',new Float32Array(uv)))
    scene.addChild(doc.createNode(surface).setMesh(doc.createMesh(surface).addPrimitive(p)))
  }
  doc.createExtension(EXTMeshoptCompression).setRequired(true)
  const bytes=await io.writeBinary(doc)
  await writeFile(url,bytes)
  const triangles=Array.from(groups.values()).reduce((sum,g)=>sum+g.indices.length/3,0)
  console.log(extras.parts,'Sculta parts,',triangles,'triangles,',groups.size,'materials,',bytes.length,'bytes')
}
