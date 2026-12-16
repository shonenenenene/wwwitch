import type { Player } from './motion.ts'
import { nearby } from './home.ts'
import { covers, repairShedSite, yardTree } from './repairYard.ts'
import { courtyardWalls } from './route.ts'
import { homeX, islandRadius } from './starter.ts'

export const wheelRadius=.118
export function parkedCart(){
  return {x:yardTree.x,z:yardTree.z,held:false,roll:0,heading:yardTree.yaw}
}
export type TreeCart=ReturnType<typeof parkedCart>

// Пока модель не следует за тележкой, доступен только осмотр бонсая.
export const cartMovementEnabled = false

export function toggleCart(p:Player, enabled=cartMovementEnabled){
  if(p.cart.held || (enabled && p.grounded && nearby(p.x,p.z,p.cart)==='tree')){
    p.cart.held=!p.cart.held
    p.vx=p.vz=0
  }
  return p.cart.held
}

const {yaw,width,depth}=yardTree
const c=Math.cos(yaw),s=Math.sin(yaw)
const corners=[-1,1].flatMap(a=>[-1,1].map(b=>[
  a*c*width/2+b*s*depth/2,-a*s*width/2+b*c*depth/2,
]))

// Ориентация рамы неизменна. Проекции обеих коробок на четыре разделяющие
// оси можно посчитать один раз. Под низкими навесами робот проходит один.
const shop=repairShedSite
const obstacles=[
  ...courtyardWalls,
  [shop.x,shop.z,shop.width+.36,shop.depth+.48,shop.yaw],
  [homeX,-.68,2.13,1.81],
  ...covers.map(({x,z,dx,dz,reach,width})=>[
    x+dx*reach/2,z+dz*reach/2,dx ? reach : width,dx ? width : reach,
  ]),
].map(([x,z,w,d,a=0],i)=>{
  const u=Math.cos(a),v=Math.sin(a)
  const cos=Math.abs(c*u+s*v),sin=Math.abs(c*v-s*u)
  return {x,z,u,v,solid:i<courtyardWalls.length,px:w/2+.22,pz:d/2+.22,
    along:(w+cos*width+sin*depth)/2+.05,across:(d+sin*width+cos*depth)/2+.05,
    long:(width+cos*w+sin*d)/2+.05,short:(depth+sin*w+cos*d)/2+.05}
})

export function cartFits(x:number,z:number){
  for(const [u,v] of corners){
    if((x+u-homeX)**2+(z+v)**2>(islandRadius-.27)**2)return false
  }
  for(const o of obstacles){
    const dx=x-o.x,dz=z-o.z
    if(Math.abs(dx*o.u-dz*o.v)<o.along && Math.abs(dx*o.v+dz*o.u)<o.across &&
       Math.abs(dx*c-dz*s)<o.long && Math.abs(dx*s+dz*c)<o.short)return false
  }
  return true
}

function clearForPlayer(x:number,z:number){
  if(Math.hypot(x-homeX,z)>islandRadius-.22)return false
  for(const o of obstacles){
    if(!o.solid)break
    const dx=x-o.x,dz=z-o.z
    if(Math.abs(dx*o.u-dz*o.v)<o.px && Math.abs(dx*o.v+dz*o.u)<o.pz)return false
  }
  return true
}

// При захвате сохраняем расстояние до ручки. Если упёрлись в стену,
// разрешаем движение вдоль неё, не сдвигая игрока отдельно от тележки.
export function rollCart(p:Player,dt:number){
  const cart=p.cart
  let dx=p.vx*dt,dz=p.vz*dt
  const clear=(u:number,v:number)=>cartFits(cart.x+u,cart.z+v) && clearForPlayer(p.x+u,p.z+v)
  if(!clear(dx,dz)){
    if(dx && clear(dx,0))dz=0
    else if(dz && clear(0,dz))dx=0
    else return
  }
  const distance=Math.hypot(dx,dz)
  if(distance<1e-6)return
  cart.x+=dx
  cart.z+=dz
  p.x+=dx
  p.z+=dz
  p.travel+=distance
  const reverse=dx*Math.sin(cart.heading)+dz*Math.cos(cart.heading)<0 ? -1 : 1
  cart.heading=Math.atan2(dx*reverse,dz*reverse)
  cart.roll+=reverse*distance/wheelRadius
}
