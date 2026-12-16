import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn,step,neutral,reset } from '../src/shaft/motion.ts'
import { nearby } from '../src/shaft/home.ts'
import { homeX,islandRadius } from '../src/shaft/starter.ts'
import { pivotPoint,yardTree } from '../src/shaft/repairYard.ts'
import { cartFits, toggleCart } from '../src/shaft/treeCart.ts'

const controls=neutral()
function byTree(){
  const p=spawn()
  const [x,z]=pivotPoint(yardTree,yardTree.x,yardTree.z+1.14)
  return {...p,x,z}
}
function walk(p,dx,dz,seconds){
  const input={...controls,forward:1,yaw:Math.atan2(-dx,-dz),run:true,jump:true}
  for(let i=0;i<seconds*120;i++)step(p,input,1/120)
}
test('В игре бонсай можно осмотреть, но нельзя сдвинуть тележку',()=>{
  const p=byTree()
  const parked={...p.cart}
  assert.equal(nearby(p.x,p.z,p.cart),'tree')
  assert.equal(toggleCart(p),false)
  for(let i=0;i<60;i++)step(p,{...controls,forward:1,yaw:yardTree.yaw},1/120)
  const [,z]=pivotPoint(yardTree,p.x,p.z,true)
  assert.ok(z>yardTree.z+yardTree.depth/2+.21)
  assert.deepEqual(p.cart,parked)
  assert.equal(nearby(p.x,p.z,p.cart),'tree')
})

test('Тянуть можно только рядом, осмотр и граница перемещаются вместе с лотком',()=>{
  const p=byTree()
  assert.equal(toggleCart(spawn(),true),false)
  assert.ok(cartFits(p.cart.x,p.cart.z))
  const oldX=p.x,oldZ=p.z
  assert.equal(nearby(p.x,p.z,p.cart),'tree')
  assert.equal(toggleCart(p,true),true)
  walk(p,0,-1,1.8)
  assert.ok(p.cart.z<yardTree.z-2.5 && Math.abs(p.cart.roll)>0)
  assert.equal(p.y,0)
  assert.ok(Math.abs((p.z-oldZ)-(p.cart.z-yardTree.z))<1e-6)
  assert.equal(toggleCart(p,true),false)
  assert.equal(nearby(oldX,oldZ,p.cart),null)
  assert.equal(nearby(p.x,p.z,p.cart),'tree')
  const parked=p.cart.z
  for(let i=0;i<40;i++)step(p,{...controls,forward:1,yaw:yardTree.yaw},1/120)
  const [,v]=pivotPoint({...yardTree,...p.cart},p.x,p.z,true)
  assert.ok(v>parked+yardTree.depth/2+.21)
  assert.equal(p.cart.z,parked)
  assert.equal(spawn().cart.z,yardTree.z)
  reset(p,controls,0)
  assert.deepEqual(p.cart,spawn().cart)
})

test('Ограждение целиком остаётся в круге острова, в том числе у моста',()=>{
  assert.equal(cartFits(homeX,-11),false)
  assert.equal(cartFits(homeX+11,0),false)
  const p=byTree()
  toggleCart(p,true)
  walk(p,0,-1,9)
  assert.ok(p.cart.z < -8.8)
  for(const s of [-1,1]) for(const t of [-1,1]){
    const [x,z]=pivotPoint({...yardTree,...p.cart},p.cart.x+s*yardTree.width/2,p.cart.z+t*yardTree.depth/2)
    assert.ok(Math.hypot(x-homeX,z)<islandRadius)
  }
  const stopped=p.cart.z
  walk(p,0,1,1)
  assert.ok(p.cart.z>stopped+1)
})

test('Лавка, дом, навесы, крыльцо и мастерская останавливают тележку',()=>{
  for(const [x,z] of [[29.66,-2.49],[27,.2],[25,-1.7],[23.9,5.55],[17.24,1.43],[16,-3.9]]){
    assert.equal(cartFits(x,z),false)
  }
  const p=byTree()
  toggleCart(p,true)
  walk(p,1,0,2)
  assert.ok(p.cart.x>yardTree.x+.25 && p.cart.x<28.3)
  assert.ok(cartFits(p.cart.x,p.cart.z))
})
