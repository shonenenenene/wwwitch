// Offline asset bake. See SOURCES.md. Only the two compact meshes ship.
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { Document, NodeIO } from '@gltf-transform/core'
import { EXTMeshoptCompression } from '@gltf-transform/extensions'
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import { Matrix4, Vector3, Quaternion, Box3 } from 'three'

await Promise.all([MeshoptEncoder.ready,MeshoptSimplifier.ready])
const io=new NodeIO().registerExtensions([EXTMeshoptCompression]).registerDependencies({'meshopt.encoder':MeshoptEncoder})
const doc=new Document(),scene=doc.createScene(),buf=doc.createBuffer()
doc.createExtension(EXTMeshoptCompression).setRequired(true)
function add(name,vertices,indices,brightness){
  const accessor=(type,a)=>doc.createAccessor().setType(type).setBuffer(buf).setArray(a)
  const points=[],colors=[],remap=new Map()
  const ids=Array.from(indices,id=>{
    if(!remap.has(id)){
      remap.set(id,remap.size)
      for(let i=0;i<3;i++)points.push(Math.round(vertices[id*3+i]*4096)/4096)
      if(brightness)colors.push(brightness[id],brightness[id],brightness[id],255)
    }
    return remap.get(id)
  })
  if(remap.size>65535)throw Error(name)
  const p=doc.createPrimitive().setIndices(accessor('SCALAR',new Uint16Array(ids)))
    .setAttribute('POSITION',accessor('VEC3',new Float32Array(points)))
  if(colors.length)p.setAttribute('COLOR_0',accessor('VEC4',new Uint8Array(colors)).setNormalized(true))
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(p)))
  console.log(name,remap.size,'vertices',indices.length/3,'triangles')
}

async function sculpture(file){
  // Decode the museum GLB once at build time using the decoder shipped with Three.
  const code=readFileSync(new URL('../../node_modules/three/examples/jsm/libs/draco/draco_decoder.js',import.meta.url),'utf8')
  const draco=await runInNewContext(code+'\nDracoDecoderModule({})',{console,setTimeout,clearTimeout,TextDecoder,performance})
  const binary=readFileSync(file),size=binary.readUInt32LE(12)
  const src=JSON.parse(binary.toString('utf8',20,20+size))
  const transform=new Matrix4()
  for(const node of src.nodes)transform.multiply(new Matrix4().compose(
    new Vector3(...node.translation),new Quaternion(...node.rotation),new Vector3(...node.scale)))
  const vertices=[],indices=[],weld=new Map(),box=new Box3(),v=new Vector3()
  for(const p of src.meshes[0].primitives){
    const ext=p.extensions.KHR_draco_mesh_compression,view=src.bufferViews[ext.bufferView]
    const data=new Int8Array(binary.buffer,binary.byteOffset+28+size+(view.byteOffset||0),view.byteLength)
    const decoder=new draco.Decoder(),input=new draco.DecoderBuffer(),m=new draco.Mesh()
    input.Init(data,data.length)
    const status=decoder.DecodeBufferToMesh(input,m)
    if(!status.ok())throw Error(status.error_msg())
    const pos=decoder.GetAttributeByUniqueId(m,ext.attributes.POSITION)
    const coords=new draco.DracoFloat32Array(),face=new draco.DracoInt32Array(),ids=[]
    decoder.GetAttributeFloatForAllPoints(m,pos,coords)
    for(let i=0;i<m.num_points();i++){
      v.set(coords.GetValue(i*3),coords.GetValue(i*3+1),coords.GetValue(i*3+2)).applyMatrix4(transform)
      const key=v.toArray().map(x=>Math.round(x*1500)).join(',')
      if(!weld.has(key)){weld.set(key,weld.size);vertices.push(...v.toArray());box.expandByPoint(v)}
      ids.push(weld.get(key))
    }
    for(let i=0;i<m.num_faces();i++){
      decoder.GetFaceFromMesh(m,i,face)
      const a=ids[face.GetValue(0)],b=ids[face.GetValue(1)],c=ids[face.GetValue(2)]
      if(a!==b&&b!==c&&a!==c)indices.push(a,b,c)
    }
    for(const o of [face,coords,m,input,decoder])draco.destroy(o)
  }
  const centre=box.getCenter(new Vector3()),h=box.max.y-box.min.y
  for(let i=0;i<vertices.length;i+=3)v.fromArray(vertices,i).sub(centre).divideScalar(h).toArray(vertices,i)
  const [faces]=MeshoptSimplifier.simplify(new Uint32Array(indices),new Float32Array(vertices),3,28000*3,.004,['Prune'])
  add('Cyprus',vertices,faces)
}

function memorial(file){
  // Sample the sky boundary and the folds of the actual monument. Each horizontal
  // strip has a rounded cross section with additional relief from the lit stone.
  const bgr=readFileSync(file),vertices=[],indices=[],brightness=[]
  if(bgr.length!==4800*3600*3)throw Error('Expected the 4800 x 3600 BGR24 source')
  const size=4,cols=160,rows=382,grid=new Int32Array(cols*rows).fill(-1)
  for(let j=0;j<rows;j++){
    const y=724+size*j
    for(let i=0;i<cols;i++){
      const x=2040+i*size,k=3*(4800*y+x)
      if(bgr[k]-bgr[k+2]>Math.max(15,Math.min(42,(2400-y)*.052)))continue
      const l=bgr[k+1]
      const z=16*Math.exp(-(((x-2360)/124)**2))+(l-120)*.011
      grid[j*cols+i]=brightness.length
      brightness.push(l)
      vertices.push((x-2360)/1520,(2248-y)/1520,z/1520)
    }
  }
  for(let j=0;j<rows-1;j++)for(let i=0;i<cols-1;i++){
    const k=j*cols+i,a=grid[k],b=grid[k+1],c=grid[k+cols],d=grid[k+cols+1]
    if(a>=0&&d>=0){
      if(c>=0)indices.push(a,c,d)
      if(b>=0)indices.push(a,d,b)
    }else if(b>=0&&c>=0){
      if(a>=0)indices.push(a,c,b)
      if(d>=0)indices.push(b,c,d)
    }
  }
  add('Volgograd',vertices,indices,brightness)
}
await sculpture(process.argv[2])
memorial(process.argv[3])
await io.write('src/shaft/layers/colossi.glb',doc)
