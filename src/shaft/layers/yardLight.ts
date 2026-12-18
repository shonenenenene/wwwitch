import { CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three'
import { cabin } from '../home.ts'
import { homeX, homeZ } from '../starter.ts'
import { randomSequence } from '../random.ts'
import { yardWorkLight } from './taskLights.ts'
import { covers, pivotPoint, propWalls, repairShedSite as shed, shedFront, seatArmOffset, seatPivot, yardProps } from '../repairYard.ts'

// Статичные пятна света и контактные тени на настиле. Одна плоскость только на верхнем ярусе.
export function yardLight() {
  const size=512, span=24
  const surface=()=>{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=size
    const ctx=canvas.getContext('2d')!
    ctx.translate(size/2,size/2);ctx.scale(size/span,size/span);ctx.translate(-homeX,0)
    return {canvas,ctx}
  }
  const shadowMap=surface(),spillMap=surface()
  const ctx=shadowMap.ctx,lit=spillMap.ctx
  const shadow=(x:number,z:number,w:number,d:number,yaw=0,alpha=.092) => {
    ctx.save()
    ctx.translate(x,z)
    ctx.rotate(-yaw)
    for (let i=0;i<11;i++) {
      const r=.038*i
      ctx.fillStyle='rgba(6,12,10,'+alpha+')'
      ctx.fillRect(-w/2-r,-d/2-r,w+2*r,d+2*r)
    }
    ctx.restore()
  }
  shadow(homeX,homeZ+(cabin.front+cabin.back)/2,2*cabin.half,cabin.back-cabin.front)
  shadow(homeX,homeZ+cabin.front-.8,1.79,1.46)
  shadow(shed.x,shed.z,shed.width,shed.depth,shed.yaw)
  for(const [x,z,w,d,yaw=0] of propWalls) shadow(x,z,w,d,yaw)
  for (const {x,z,dx,dz,width,reach} of covers){
    shadow(x+dx*reach/2,z+dz*reach/2,(dx ? reach : width)*.80,(dx ? width : reach)*.77,0,.026)
  }
  // Две затёртые полосы у ворот и следы масла возле компрессора.
  const rand=randomSequence(94)
  ctx.save()
  ctx.translate(shed.x,shed.z)
  ctx.rotate(-shed.yaw)
  for(const s of [-1,1]) {
    for(let i=0;i<32;i++){
      const progress=i/32
      ctx.fillStyle='rgba(16,12,8,'+(.34*(1-progress))+')'
      ctx.fillRect(.622*s-.09+.57*progress**2,-2.16-i*.091,.188,.064)
    }
  }
  ctx.restore()
  const [pumpX,pumpZ]=yardProps.compressor
  const [cartX,cartZ]=yardProps.diagnostics
  for(const [x,z] of [[pumpX-.3,pumpZ+.44],[cartX-.37,cartZ-.48]]) {
    for(let i=0;i<28;i++){
      const r=.024+rand()**3*.17
      ctx.fillStyle='rgba(32,20,11,.33)'
      ctx.beginPath()
      ctx.ellipse(x+rand()-.5,z+.548*rand(),r,r*.71,rand()*3,0,Math.PI*2)
      ctx.fill()
    }
  }
  const glow=(x:number,z:number,w:number,d:number,alpha:number) => {
    lit.save()
    lit.translate(x,z)
    lit.scale(w,d)
    const gradient=lit.createRadialGradient(0,0,0,0,0,1)
    gradient.addColorStop(0,`rgba(255,186,98,${alpha})`)
    gradient.addColorStop(.6,`rgba(215,145,67,${alpha*.34})`)
    gradient.addColorStop(1,'rgba(215,145,67,0)')
    lit.fillStyle=gradient
    lit.fillRect(-1,-1,2,2)
    lit.restore()
  }
  const front=homeZ+cabin.front
  glow(homeX,front-1.6,1.68,2.1,.24)
  const task=yardWorkLight, h=task.at[1];
  glow(task.at[0]+task.aim[0]*h,task.at[2]+task.aim[1]*h,
    task.aperture[0]+task.spread[0]*h,task.aperture[1]+task.spread[1]*h,.22)
  glow(17.65,4.44,2.35,1.41,.12)
  const [u,v]=pivotPoint(seatPivot,seatPivot.x-seatArmOffset,seatPivot.z+.56)
  glow(u,v,1.47,1.34,.42)
  glow(yardProps.board[0]+.47,yardProps.board[1],1.45,2.32,.19)
  for(const sign of [-1,1]) {
    glow(homeX+sign*3.99,front-.64,1.56,1.94,.37)
    const [x,z]=pivotPoint(shed,shed.x+sign*1.57,shedFront-.49)
    glow(x,z,1.65,1.90,.34)
  }
  const ground=new Group()
  const layer=(canvas:HTMLCanvasElement,name:string,order:number)=>{
    const map=new CanvasTexture(canvas);map.colorSpace=SRGBColorSpace
    const plane=new Mesh(new PlaneGeometry(span,span),
      new MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}))
    plane.rotation.x=-Math.PI/2;plane.position.set(homeX,.016+order*.001,0)
    plane.name=name;plane.renderOrder=order;ground.add(plane)
    return plane
  }
  layer(shadowMap.canvas,'Yard contact shadows',0)
  const spill=layer(spillMap.canvas,'Yard lamp spill',1)
  // Bake both once; fade only the warm light as each load starts to draw power.
  return {mesh:ground,setPower(voltage:number){
    spill.visible=voltage>.002;spill.material.opacity=voltage
  }}
}
