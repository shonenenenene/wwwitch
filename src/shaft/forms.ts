import { Vector3 } from 'three'
import type { Batch, XYZ } from './batch.ts'

export const tau=Math.PI*2
export function shade(rgb:number,light:number){
  const c=(n:number)=>Math.min(255,Math.round((n&255)*light))
  return c(rgb>>16)<<16 | c(rgb>>8)<<8 | c(rgb)
}

// Elliptical sections along a local axis. The first transverse axis is the
// projection of X onto the section, so plates have a predictable orientation.
export type Section=[distance:number,width:number,depth?:number]
export function turned(m:Batch,from:XYZ,to:XYZ,profile:Section[],tint:number,sides=10,start=0,end=tau){
  const forward=new Vector3(...to).sub(new Vector3(...from))
  const length=forward.length()
  forward.normalize()
  const across=Math.abs(forward.x)>.96 ? new Vector3(0,0,1) : new Vector3(1,0,0)
  across.addScaledVector(forward,-across.dot(forward)).normalize()
  const normal=across.clone().cross(forward)
  const p=new Vector3()
  const rim=(i:number,j:number):XYZ=>{
    const a=start+(end-start)*i/sides
    const [t,w,d=w]=profile[j]
    return p.set(...from).addScaledVector(forward,t*length)
      .addScaledVector(across,w*Math.sin(a)).addScaledVector(normal,d*Math.cos(a)).toArray()
  }
  for(let i=0;i<sides;i++){
    const a=start+(end-start)*(i+.5)/sides
    const light=.82+.17*Math.cos(a-.43)+.08*Math.sin(3*a+.45)
    let l=rim(i,0),r=rim(i+1,0)
    for(let j=1;j<profile.length;j++){
      const u=rim(i,j),v=rim(i+1,j)
      const slope=Math.atan2(profile[j-1][1]-profile[j][1],length*(profile[j][0]-profile[j-1][0]))
      m.quad(l,r,v,u,shade(tint,light+.16*Math.sin(slope)))
      l=u;r=v
    }
  }
}

export function tube(m:Batch,a:XYZ,b:XYZ,r:number,tint:number,r2=r,sides=7){
  turned(m,a,b,[[0,0],[0,r],[1,r2],[1,0]],tint,sides)
}

export function cord(m:Batch,points:XYZ[],r:number,tint:number){
  for(let i=1;i<points.length;i++)m.beam(points[i-1],points[i],r,tint)
}
