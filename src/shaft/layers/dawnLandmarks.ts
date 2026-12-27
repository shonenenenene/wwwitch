import type { Kit } from '../architecture'
import { Batch, type XYZ } from '../batch.ts'
import { finalSaucer } from './finalSaucer.ts'
import { ronchamp } from './ronchamp.ts'
import { finalAssembly } from './finalAssembly.ts'
import { finalRoadMinistry } from './finalRoadMinistry.ts'

type Builder=(kit:Pick<Kit,'stone'|'metal'>)=>void
type Landmark={name:string,scale:number,from:XYZ,to:XYZ,build:Builder}
export const dawnLandmarkLayout:readonly Landmark[]=[
  {name:'Ronchamp',scale:7.8,from:[-45,-40,-954],to:[-225,-46,-1038],build:ronchamp},
  {name:'Assembly',scale:6.85,from:[63,-38,-959],to:[368,-49,-1034],build:finalAssembly},
  {name:'Road Ministry',scale:8.46,from:[-67,-31,-1017],to:[-752,-58,-1533],build:finalRoadMinistry},
  {name:'Kyiv auditorium',scale:8.2,from:[66,-32,-1037],to:[504,-46,-1503],build:finalSaucer},
]

// The same warm grey stone on outward faces, rebates and trim. Keep authored
// luminance so tips, bright planes and cut-outs still separate without glass colors.
function stoneTint(colour:number){
  const light=(colour>>16)*.2126+((colour>>8)&255)*.7152+(colour&255)*.0722
  const tone=Math.round(40+light*.61)
  return (tone+2)*65536+tone*256+tone-2
}

class LandmarkBatch extends Batch {
  private readonly target:Batch
  private readonly layout:Landmark
  constructor(target:Batch,layout:Landmark){
    super()
    this.target=target
    this.layout=layout
  }
  private point([x,y,z]:XYZ):XYZ{
    const {from,to,scale}=this.layout
    return [to[0]+(x-from[0])*scale,to[1]+(y-from[1])*scale,to[2]+(z-from[2])*scale]
  }
  override box(x:number,y:number,z:number,w:number,h:number,d:number,c:number,tile=8){
    const scale=this.layout.scale
    this.target.box(...this.point([x,y,z]),w*scale,h*scale,d*scale,stoneTint(c),tile*Math.sqrt(scale))
  }
  override beam(a:XYZ,b:XYZ,r:number,c:number){
    this.target.beam(this.point(a),this.point(b),r*this.layout.scale,stoneTint(c))
  }
  override quad(a:XYZ,b:XYZ,c:XYZ,d:XYZ,tint:Parameters<Batch['quad']>[4],u=1,v=1){
    const mapped=typeof tint==='number'?stoneTint(tint) :
      [stoneTint(tint[0]),stoneTint(tint[1]),stoneTint(tint[2]),stoneTint(tint[3])] as const
    this.target.quad(this.point(a),this.point(b),this.point(c),this.point(d),mapped,u,v)
  }
  override planarTriangle(a:XYZ,b:XYZ,c:XYZ,tint:number,tile:number){
    this.target.planarTriangle(this.point(a),this.point(b),this.point(c),stoneTint(tint),tile*this.layout.scale)
  }
  override patchPolygon(vertices:[XYZ,number,number][],rect:readonly number[],tint=0xffffff){
    this.target.patchPolygon(vertices.map(([p,u,v])=>[this.point(p),u,v]),rect,stoneTint(tint))
  }
}

export function dawnLandmarks(stone:Batch,only?:string){
  for(const layout of dawnLandmarkLayout){
    if(only && only!==layout.name)continue
    const shared=new LandmarkBatch(stone,layout)
    layout.build({stone:shared,metal:shared})
  }
}
