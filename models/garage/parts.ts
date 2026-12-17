import { repairShedSite as shed } from '../../src/shaft/repairYard.ts'

export type XYZ=[number,number,number]
// Подвижные детали выгружаются в общий металл с идентификатором привода.
type Surface='stone'|'metal'|'photos'|'posters'|'arm'|'woofer'
type Face={ corners:XYZ[], rect?:readonly number[] }
type Disc={ centre:XYZ, radius:number, rect:readonly number[], normal:'up'|'-x' }
type Part={surface:Surface, tint:number, tile?:number, cap?:number, axis?:number, face?:Face, disc?:Disc}
export const steel=0x9b9b8b, iron=0x3e4543, dark=0x242928, wood=0x995f35, red=0xb34a30
export const yellow=0xda932e, green=0x576e60, cream=0xe6d6aa

// Draw in the same metres and axes as the collision layout. Sculta is Z-up,
// its GLB writer converts back to Y-up. Model origin is the centre of the bay.
export const local=([x,y,z]:XYZ):XYZ=>[x-shed.x,y,z-shed.z]
const fmt=(n:number)=>Number(n.toFixed(6))
const vector=([x,y,z]:XYZ)=>[x,-z,y].map(fmt).join(',')
const point=(p:XYZ)=>'('+vector(local(p))+')'
const move=(p:XYZ)=>' | move'+point(p)
const profile=(points:number[][])=>'['+points.map(p=>'('+p.map(fmt).join(',')+')').join(',')+']'

export class Assembly {
  parts=new Map<string,Part>()
  lines:string[]=[]
  station='shell'
  metal=new Parts(this,'metal')
  stone=new Parts(this,'stone')
  photos=new Parts(this,'photos')
  posters=new Parts(this,'posters')
  lights:XYZ[]=[]
  add(code:string,part:Part){
    const id=this.station+'_'+this.lines.length
    this.parts.set(id,part)
    this.lines.push(id+' = '+code)
  }
}

export class Parts {
  bay:Assembly
  surface:Surface
  constructor(bay:Assembly,surface:Surface){
    this.bay=bay
    this.surface=surface
  }
  solid(at:XYZ,code:string,tint:number,tile=2){
    this.bay.add(code+move(at),{surface:this.surface,tint,tile})
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,tile=2){
    this.bay.add('box('+[w,d,h].map(fmt)+')'+move([x,y,z]),{surface:this.surface,tint,tile})
  }
  cast(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,r:number){
    this.solid([x,y,z],'box('+[w,d,h].map(fmt)+') | bevel(all,'+r+')',tint)
  }
  // Section in front elevation, with real through-holes for handles and spanners.
  plate(x:number,y:number,z:number,d:number,tint:number,outline:number[][],hole?:number[][]){
    const voids=hole?',holes=['+profile(hole)+']':''
    this.solid([x,y,z],'extrude2d('+profile(outline)+','+[-d/2,d/2].map(fmt)+voids+') | rot(90,0,0)',tint)
  }
  lathe(at:XYZ,section:number[][],tint:number,segs=12,rot='0,90,0'){
    this.solid(at,'revolve('+profile(section)+',segs='+segs+') | rot('+rot+')',tint)
  }
  cable(points:XYZ[],r:number,tint:number){
    const path=points.map(point).join(',')
    this.bay.add('tube(['+path+'],r='+r+',segs=4)',{surface:this.surface,tint})
  }
  beam(a:XYZ,b:XYZ,r:number,tint:number){
    const delta=b.map((n,i)=>n-a[i]) as XYZ
    const length=Math.hypot(...delta)
    const polar=Math.acos(delta[1]/length)*180/Math.PI
    const azimuth=Math.atan2(-delta[2],delta[0])*180/Math.PI
    const centre=a.map((n,i)=>n+delta[i]*.5) as XYZ
    this.solid(centre,'cyl('+[r,length].map(fmt)+',segs=4) | rot(0,'+fmt(polar)+','+fmt(azimuth)+')',tint)
  }
  quad(a:XYZ,b:XYZ,c:XYZ,d:XYZ,tint:number){
    this.patchCorners(a,b,c,d,undefined,tint)
  }
  patchCorners(a:XYZ,b:XYZ,c:XYZ,d:XYZ,rect:readonly number[]|undefined,tint:number){
    const corners=[a,b,c,d].map(local)
    this.bay.add('sheet([['+point(a)+','+point(b)+'],['+point(d)+','+point(c)+']],t=0.001)',
      {surface:this.surface,tint,face:{corners,rect}})
  }
  // На пластинке видим торец +Y, у фоточасов — торец −X.
  disc(at:XYZ,radius:number,rect:readonly number[],normal:Disc['normal']='up'){
    const top=normal==='up'
    const center:XYZ=top ? [at[0],at[1]-.001,at[2]] : [at[0]+.001,at[1],at[2]]
    this.bay.add('cyl('+radius+',.002,segs=48,axis='+(top?'z':'x')+')'+move(center),
      {surface:this.surface,tint:0xffffff,disc:{centre:local(at),radius,rect,normal}})
  }
  patch(center:XYZ,across:XYZ,up:XYZ,rect:readonly number[],tint=0xffffff){
    const p=(u:number,v:number)=>center.map((n,i)=>n+across[i]*u+up[i]*v) as XYZ
    this.patchCorners(p(-.5,-.5),p(.5,-.5),p(.5,.5),p(-.5,.5),rect,tint)
  }
}

export function drum(m:Parts,axis:0|1|2,x:number,y:number,z:number,r:number,h:number,tint:number,cap=tint,segs=r<.05?8:12){
  const code='cyl('+[r,h].map(fmt)+',segs='+segs+',axis='+'xzy'[axis]+')'
  m.bay.add(code+move([x,y,z]),{surface:m.surface,tint,cap,axis})
}
export function wire(m:Parts,points:XYZ[],r=.015,tint=dark){
  for(let i=1;i<points.length;i++)m.beam(points[i-1],points[i],r,tint)
}
export function paintTin(m:Parts,x:number,y:number,z:number,tint:number,r=.09){
  drum(m,1,x,y+r*1.35,z,r,2.7*r,tint,steel)
  drum(m,1,x,y+r*1.45,z,r+.0015,r*.79,cream)
  m.solid([x,y+r*2.7,z],'pipe('+[r+.004,r-.007].map(fmt)+',.015,segs=12)',steel)
  drum(m,1,x,y+r*2.7,z,r-.005,.005,iron)
}
