import type { Player } from './motion.ts'
import { nearby } from './home.ts'
import { covers, repairShedSite, yardTree } from './repairYard.ts'
import { courtyardWalls } from './route.ts'
import { homeX, islandRadius } from './starter.ts'

export const wheelRadius=.118
export const axleX=1.12, axleZ=.55
export function parkedCart(){
  const wheels=[-axleX,axleX].flatMap(x=>[-axleZ,axleZ].map(z=>({
    x,z,roll:0,heading:yardTree.yaw,
  })))
  return {x:yardTree.x,z:yardTree.z,yaw:yardTree.yaw,held:false,wheels}
}
export type TreeCart=ReturnType<typeof parkedCart>

// В сборке доступно сенсорное управление. Клавиша F остаётся только в dev.
export function cartMovementEnabled(touch=false){
  return touch || import.meta.env?.DEV === true
}

// Проверка у подсказки и у самого действия должна совпадать, в том числе у лестницы.
export function reachableItem(p:Player){
  const item=nearby(p.x,p.z,p.cart)
  if(item==='tree' && (!p.grounded || !onDeck(p.x,p.z)))return null
  return item
}

export function toggleCart(p:Player, enabled=cartMovementEnabled()){
  if(p.cart.held || (enabled && reachableItem(p)==='tree')){
    p.cart.held=!p.cart.held
    p.vx=p.vz=0
  }
  return p.cart.held
}

const {width,depth}=yardTree
const halfWidth=width/2, halfDepth=depth/2
const onDeck=(x:number,z:number)=>Math.hypot(x-homeX,z)<=islandRadius-.22

// Под низкими навесами робот проходит один.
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
  return {x,z,u,v,solid:i<courtyardWalls.length,w:w/2,d:d/2}
})

// Проверяем углы у перил, затем проекции на две оси рамы и две оси препятствия.
export function cartFits(x:number,z:number,yaw=yardTree.yaw){
  const c=Math.cos(yaw),s=Math.sin(yaw)
  const dx=x-homeX
  const corner=dx*dx+z*z+halfWidth**2+halfDepth**2
    +width*Math.abs(dx*c-z*s)+depth*Math.abs(dx*s+z*c)
  if(corner>(islandRadius-.27)**2)return false
  for(const o of obstacles){
    const u=x-o.x,v=z-o.z
    const cos=Math.abs(c*o.u+s*o.v),sin=Math.abs(c*o.v-s*o.u)
    if(Math.abs(u*o.u-v*o.v)<o.w+cos*halfWidth+sin*halfDepth+.05 &&
       Math.abs(u*o.v+v*o.u)<o.d+sin*halfWidth+cos*halfDepth+.05 &&
       Math.abs(u*c-v*s)<halfWidth+cos*o.w+sin*o.d+.05 &&
       Math.abs(u*s+v*c)<halfDepth+sin*o.w+cos*o.d+.05)return false
  }
  return true
}

function clearForPlayer(x:number,z:number){
  if(!onDeck(x,z))return false
  for(const o of obstacles){
    if(!o.solid)break
    const dx=x-o.x,dz=z-o.z
    if(Math.abs(dx*o.u-dz*o.v)<o.w+.22 && Math.abs(dx*o.v+dz*o.u)<o.d+.22)return false
  }
  return true
}

function moveFrame(cart:TreeCart,x:number,z:number,yaw:number){
  // В повороте внешняя пара колёс проходит большее расстояние.
  const dc=Math.cos(yaw)-Math.cos(cart.yaw),ds=Math.sin(yaw)-Math.sin(cart.yaw)
  for(const wheel of cart.wheels){
    const dx=x-cart.x+dc*wheel.x+ds*wheel.z
    const dz=z-cart.z-ds*wheel.x+dc*wheel.z
    const distance=Math.hypot(dx,dz)
    if(distance<1e-7)continue
    const sign=dx*Math.sin(wheel.heading)+dz*Math.cos(wheel.heading)<0 ? -1 : 1
    wheel.heading=Math.atan2(dx*sign,dz*sign)
    wheel.roll+=sign*distance/wheelRadius
  }
  cart.x=x
  cart.z=z
  cart.yaw=yaw
}

// Ведём за ближайшую сторону. Поперечный шаг поворачивает раму вокруг центра,
// продольный — тянет или толкает. При сдаче назад уменьшаем чувствительность.
function tow(p:Player,dx:number,dz:number){
  const x=p.x+dx,z=p.z+dz
  if(!clearForPlayer(x,z))return false
  const cart=p.cart
  const rx=p.x-cart.x,rz=p.z-cart.z
  const pull=dx*rx+dz*rz
  const angle=Math.atan2(dx*rz-dz*rx,rx*rx+rz*rz+pull)*(pull<0 ? .43 : .96)
  // У стены поворачиваем на меньший угол либо катим вдоль неё без разворота.
  for(let i=0;i<3;i++){
    const turn=i===0 ? angle : i===1 ? angle*.5 : 0
    const c=Math.cos(turn),s=Math.sin(turn)
    const cx=x-c*rx-s*rz,cz=z+s*rx-c*rz
    if(!cartFits(cx,cz,cart.yaw+turn))continue
    moveFrame(cart,cx,cz,cart.yaw+turn)
    p.x=x
    p.z=z
    p.travel+=Math.hypot(dx,dz)
    return true
  }
  return false
}

export function rollCart(p:Player,dt:number){
  const dx=p.vx*dt,dz=p.vz*dt
  if(Math.hypot(dx,dz)<1e-6 || tow(p,dx,dz))return
  if(dx && dz && !tow(p,dx,0))tow(p,0,dz)
}
