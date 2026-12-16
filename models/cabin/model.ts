import type { XYZ } from '../../src/shaft/batch.ts'
import type { regions } from '../../src/shaft/cabin/regions.ts'

type Finish = keyof typeof regions | number
type Part = { finish: Finish, shade: number, corners?: XYZ[] }
const fmt=(n:number)=>Number(n.toFixed(6))
// In game metres relative to the cabin. The Sculta exporter maps Z-up to Y-up.
const point=([x,y,z]:XYZ)=>'('+[x,-z,y].map(fmt)+')'
const section=(points:number[][])=>'['+points.map(p=>'('+p.map(fmt)+')').join(',')+']'

export class CabinMesh {
  parts=new Map<string,Part>()
  lines:string[]=[]
  area='shell'

  private add(code:string,part:Part){
    const id=this.area+'_'+this.lines.length
    this.parts.set(id,part)
    this.lines.push(id+' = '+code)
  }
  solid(at:XYZ,code:string,finish:Finish,shade=1){
    this.add(code+' | move'+point(at),{finish,shade})
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,f:Finish,shade=1) {
    this.solid([x,y,z],'box('+[w,d,h].map(fmt)+')',f,shade)
  }
  cast(x:number,y:number,z:number,w:number,h:number,d:number,f:Finish,r:number,shade=1,yaw=0) {
    const turn=yaw?' | rot(0,0,'+fmt(yaw*180/Math.PI)+')':''
    this.solid([x,y,z],'box('+[w,d,h].map(fmt)+') | bevel(all,'+r+')'+turn,f,shade)
  }
  plate(at:XYZ,outline:number[][],d:number,f:Finish) {
    this.solid(at,'extrude2d('+section(outline)+','+[-d/2,d/2].map(fmt)+') | rot(90,0,0)',f)
  }
  lathe(at:XYZ,profile:number[][],f:Finish,segs=12,rot='0,0,0'){
    this.solid(at,'revolve('+section(profile)+',segs='+segs+') | rot('+rot+')',f)
  }
  cable(points:XYZ[],r:number,f:Finish){
    this.add('tube(['+points.map(point).join(',')+'],r='+r+',segs=5)',{finish:f,shade:1})
  }
  rod(a:XYZ,b:XYZ,r:number,f:Finish,segments=5,topRadius=r){
    const delta=b.map((n,i)=>n-a[i]) as XYZ
    const length=Math.hypot(...delta)
    const polar=Math.acos(delta[1]/length)*180/Math.PI
    const azimuth=Math.atan2(-delta[2],delta[0])*180/Math.PI
    const centre=a.map((n,i)=>n+delta[i]*.5) as XYZ
    const code=r===topRadius ? 'cyl('+[r,length].map(fmt) : 'cone('+[r,topRadius,length].map(fmt)
    this.solid(centre,code+',segs='+segments+') | rot(0,'+fmt(polar)+','+fmt(azimuth)+')',f)
  }
  face(a: XYZ, b: XYZ, c: XYZ, d: XYZ, finish: Finish, shade = 1) {
    this.add('sheet([['+point(a)+','+point(b)+'],['+point(d)+','+point(c)+']],t=0.001)',
      {finish,shade,corners:[a,b,c,d]})
  }
  // Знак ширины задаёт сторону, с которой читается рисунок.
  panel(x:number,y:number,z:number,w:number,h:number,finish:Finish,shade=1) {
    this.face([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],finish,shade)
  }
  end(x:number,y:number,z:number,d:number,h:number,finish:Finish,shade=1) {
    this.face([x,y-h/2,z+d/2],[x,y-h/2,z-d/2],[x,y+h/2,z-d/2],[x,y+h/2,z+d/2],finish,shade)
  }
  top(x:number,y:number,z:number,w:number,d:number,finish:Finish,shade=1) {
    this.face([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],finish,shade)
  }
}
