import { Color, Matrix3, Matrix4, Vector3 } from 'three'
import { ambientOcclusion, compile, writeModel } from '../sculta.mjs'
import { indicator } from './turntable.ts'
import { Assembly, local } from './parts.ts'
import { workshop } from './workshop.ts'

const model = new Assembly()
workshop(model)

const groups = new Map()
const vertex = (attr,i) => new Vector3().fromArray(attr.getArray(),i*3)
const colour = new Color()
const round = x => Math.round(x*8192)/8192

// The two atlas textures stay in the app. Each panel keeps the orientation of its four
// control points, including angled posters and folded fabric. Discard its hidden backing.
function addPart(node) {
  const mesh=node.getMesh()
  const matrix=new Matrix4().fromArray(node.getWorldMatrix())
  const normalMatrix=new Matrix3().getNormalMatrix(matrix)
  const mirrored=matrix.determinant()<0
  const part=model.parts.get(node.getName())
  const {tint,axis,cap,face,disc,tile}=part
  const actuator=part.surface==='arm' ? 1 : part.surface==='woofer' ? 2 : 0
  const surface=actuator ? 'metal' : part.surface
  if(!groups.has(surface))groups.set(surface,{positions:[],colors:[],uv:[],indices:[],normals:[],actuator:[]})
  const dest=groups.get(surface)
  const corners=face?.corners.map(p=>new Vector3(...p))
  const outward=corners && new Vector3().crossVectors(corners[1].clone().sub(corners[0]),corners[3].clone().sub(corners[0])).normalize()
  const [l,t,r,b]=face?.rect ?? disc?.rect ?? []
  for(const primitive of mesh.listPrimitives()){
    const points=primitive.getAttribute('POSITION')
    const normals=primitive.getAttribute('NORMAL')
    const index=primitive.getIndices().getArray()
    const seen=new Map()
    const base=dest.indices.length
    for(let i=0;i<index.length;i+=3){
      if(disc) {
        const n=vertex(normals,index[i]).applyNormalMatrix(normalMatrix)
        if((disc.normal==='up' ? n.y : -n.x)<.99)continue
      }
      if(outward && vertex(normals,index[i]).applyNormalMatrix(normalMatrix).dot(outward)<.55)continue
      const triangle=index.slice(i,i+3)
      if(mirrored)triangle.reverse()
      for(const k of triangle){
        if(!seen.has(k)){
          const p=vertex(points,k).applyMatrix4(matrix),n=vertex(normals,k).applyNormalMatrix(normalMatrix)
          if(disc){
            const u=.5+(p.z-disc.centre[2])/(2*disc.radius)
            const v=.5+(disc.normal==='up' ? p.x-disc.centre[0] : p.y-disc.centre[1])/(2*disc.radius)
            dest.uv.push((l+u*(r-l))/1024,1-(b-v*(b-t))/1024)
          }
          if(face){
            const distance=corners.map(v=>v.distanceToSquared(p))
            const j=distance.indexOf(Math.min(...distance))
            if(face.rect)dest.uv.push((j===0||j===3?l:r)/1024,1-(j<2?b:t)/1024)
          }
          if(surface==='stone')dest.uv.push((Math.abs(n.x)>.7?p.z:p.x)/tile,(Math.abs(n.y)>.7?p.z:p.y)/tile)
          const baseColor=cap!==undefined && Math.abs(n.getComponent(axis))>.99 ? cap : tint
          colour.setHex(baseColor)
          seen.set(k,dest.positions.length/3)
          dest.positions.push(...p.toArray().map(round))
          dest.colors.push(colour.r,colour.g,colour.b)
          dest.normals.push(n)
          if(surface==='metal')dest.actuator.push(actuator)
        }
        dest.indices.push(seen.get(k))
      }
    }
    if(face && dest.indices.length-base!==6)throw Error('Missing panel face: '+node.getName())
  }
}

await compile(model,addPart)
const occlusion=ambientOcclusion(groups)
function bake({positions,colors,normals},surface) {
  const values=new Uint8Array(normals.length*4)
  for(const [i,n] of normals.entries()){
    const j=i*3
    const key=Math.max(0,.29*n.x+.86*n.y-.38*n.z)
    const diffuse=surface==='metal' || surface==='stone' ? .74+.65*key+.15*n.y : 1.07
    const light=diffuse*(1-.64*occlusion(positions,j,n))
    for(let k=0;k<3;k++){
      const channel=colors[j+k]
      const strength=channel>.88 ? Math.max(1,light) : light
      values[i*4+k]=Math.min(255,Math.round(channel*strength*255))
    }
    values[i*4+3]=255
  }
  return values
}

await writeModel(new URL('../../src/shaft/garage.glb',import.meta.url),'Garage04',{
  generator:'sculta-3d', parts:model.parts.size, bulbs:model.lights.map(local),
  dial:local(indicator),
},groups,bake)
