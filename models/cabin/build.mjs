import { Box3, Color, Matrix4, Vector3 } from 'three'
import { ambientOcclusion, compile, writeModel } from '../sculta.mjs'
import { cabin } from '../../src/shaft/home.ts'
import { regions } from '../../src/shaft/cabin/regions.ts'
import { prints } from '../../src/shaft/cabin/prints.ts'
import { CabinMesh } from './model.ts'
import { light } from './light.ts'
import { shell } from './shell.ts'
import { kitchen } from './kitchen.ts'
import { quarters } from './quarters.ts'

const model = new CabinMesh()
shell(model)
model.area='kitchen'
kitchen(model)
quarters(model)
model.area='prints'
for (const {x,y,z,width,height} of prints) {
  const dir=z<0?1:-1
  model.box(x,y,z-dir*.021,width+.04,height+.04,.036,0x514d40)
  model.box(x,y,z-dir*.008,width+.016,height+.018,.012,0xbfb899)
  for(const side of [-1,1]){
    const u=x+side*(width/2-.014),v=y+height/2-.015
    model.rod([u,v,z],[u,v,z+dir*.007],.008,0x65594c,6)
  }
}

const positions=[], colors=[], uv=[], indices=[], normals=[], lamps=[]
const groups = new Map([['interior',{positions,colors,uv,indices,normals}]])
const {half,front,back,height}=cabin
const round=x=>Math.round(x*16384)/16384
const clamp=x=>Math.max(0,Math.min(x,1))

// Sculta can instance parts. Use each node's world transform, including reflections.
// Photo panels keep the winding and UV orientation of the four supplied corners.
function addPart(node){
  const {finish,shade,corners}=model.parts.get(node.getName())
  const tint=new Color(typeof finish==='number'?finish:0xffffff)
  const lit=finish===0xfff9df || finish===0xff4924
  const [l,t,r,b]=regions[typeof finish==='number'?'white':finish]
  const matrix=new Matrix4().fromArray(node.getWorldMatrix())
  const mirrored=matrix.determinant()<0
  const controls=corners?.map(p=>new Vector3(...p))
  const outward=controls && controls[1].clone().sub(controls[0]).cross(controls[3].clone().sub(controls[0])).normalize()
  let faces=0
  for(const primitive of node.getMesh().listPrimitives()){
    const src=primitive.getAttribute('POSITION')
    const points=Array.from({length:src.getCount()},(_,i)=>new Vector3().fromArray(src.getArray(),3*i).applyMatrix4(matrix))
    const bounds=new Box3().setFromPoints(points)
    const size=bounds.getSize(new Vector3())
    const index=primitive.getIndices().getArray()
    const seen=new Map()
    for(let i=0;i<index.length;i+=3){
      const ids=index.slice(i,i+3)
      if(mirrored)ids.reverse()
      const [a,c,d]=Array.from(ids,k=>points[k])
      const ac=c.clone().sub(a),ad=d.clone().sub(a)
      const normal=ac.clone().cross(ad)
      const area=normal.length()
      if(area<1e-12)continue
      normal.normalize()
      if(outward && normal.dot(outward)<.8)continue
      faces++
      const {x:nx,y:ny,z:nz}=normal
      const axis=Math.max(Math.abs(nx),Math.abs(ny),Math.abs(nz))
      const coords=[a,c,d].map(p=>{
        if(controls){
          const distances=controls.map(q=>q.distanceToSquared(p))
          const k=distances.indexOf(Math.min(...distances))
          return [+(k===1||k===2),+(k>1)]
        }
        const {x,y,z}=p.clone().sub(bounds.min).divide(size)
        if(axis===Math.abs(ny))return [x,1-z]
        if(axis===Math.abs(nx))return [nx>0?1-z:z,y]
        return [nz>0?x:1-x,y]
      })
      // Extra samples only where the pool of light or a contact shadow changes.
      const table=ny>.99 && a.y>.74 && a.y<.98 && size.x>.7 && size.z>.44
      const step=table ? .05 : ny>.99 && a.y<.04 ? .12 : .31
      const count=Math.ceil(Math.sqrt(area)/step)
      const row=[]
      for(let j=0;j<=count;j++) {
        const prev=row.slice()
        for(let k=0;k<=count-j;k++){
          const u=k/count,v=j/count
          const p=a.clone().addScaledVector(ac,u).addScaledVector(ad,v)
          const interp=n=>coords[0][n]*(1-u-v)+coords[1][n]*u+coords[2][n]*v
          const fx=clamp(interp(0)),fy=clamp(finish==='siding'?(p.y-.41)/(height-.41):interp(1))
          const {x,y,z}=p
          const id=[x,y,z,nx,ny,nz,fx,fy].map(round).join(',')
          if(!seen.has(id)){
            const level=lit?1:light(x,y,z,normal,table)*shade
            const indoor=Math.abs(x)<half && z>front && z<back
            seen.set(id,normals.length)
            positions.push(round(x),round(y),round(z))
            normals.push(normal)
            lamps.push(lit)
            colors.push(tint.r*level,tint.g*level,tint.b*level*(indoor ? .9 : 1.08))
            uv.push(round((l+(r-l)*fx)/1024),round(1-(b+(t-b)*fy)/1024))
          }
          row[k]=seen.get(id)
          if(j)indices.push(prev[k],prev[k+1],row[k])
          if(j && k)indices.push(row[k-1],prev[k],row[k])
        }
      }
    }
  }
  if(outward && faces!==2)throw Error('Missing panel: '+node.getName())
}

await compile(model,addPart)
const occlusion=ambientOcclusion(groups)
function bake(){
  const data=new Uint8Array(normals.length*4)
  for(const [i,n] of normals.entries()){
    const gain=lamps[i]?1:1-.73*occlusion(positions,i*3,n)
    // Square root encoding keeps dark metals distinct with 8-bit vertex colours.
    for(let k=0;k<3;k++)data[i*4+k]=Math.round(255*Math.sqrt(clamp(colors[3*i+k]*gain/2)))
    data[i*4+3]=255
  }
  return data
}
await writeModel(new URL('../../src/shaft/cabin/cabin.glb',import.meta.url),'Cabin',{
  generator:'sculta-3d', parts:model.parts.size,
},groups,bake)
