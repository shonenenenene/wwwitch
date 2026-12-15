import type { XYZ } from './batch.ts'

// Пульсация листвы, натяжение проводов и шум кроны следуют одному ветру.
export function breeze(t:number) {
  const pulse=.5+.33*Math.sin(.71*t+.4)+.17*Math.sin(1.37*t-1)
  return .16+.84*pulse*pulse
}

export function hangingLine(a:XYZ,b:XYZ,sag:number,t:number,sway:number,out:XYZ=[0,0,0]):XYZ {
  const bend=4*t*(1-t)
  const dx=b[0]-a[0],dz=b[2]-a[2]
  const across=bend*sway*.17/Math.hypot(dx,dz)
  out[0]=a[0]+t*dx-dz*across
  out[1]=a[1]+(b[1]-a[1])*t-bend*(sag-.054*sway*sway)
  out[2]=a[2]+t*dz+dx*across
  return out
}

// Камера смотрит вдоль −Z, угол yaw положителен при повороте влево.
export function sourceMix(x:number,z:number,yaw:number,sx:number,sz:number) {
  const dx=sx-x,dz=sz-z,r=Math.hypot(dx,dz)
  const gain=Math.max(0,1-r/12)/(1+.1*r*r)
  const pan=.86*(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(r,1)
  return {gain,pan}
}
