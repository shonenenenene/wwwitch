import { Box3, Group, MeshBasicMaterial, Vector3 } from 'three'
import { mountCart } from '../src/shaft/layers/treeWheels.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn,step,neutral,reset } from '../src/shaft/motion.ts'
import { nearby } from '../src/shaft/home.ts'
import { homeX,islandRadius, deckHeight } from '../src/shaft/starter.ts'
import { pivotPoint,seatPivot,yardTree } from '../src/shaft/repairYard.ts'
import { cartFits, reachableItem, toggleCart } from '../src/shaft/treeCart.ts'

const controls=neutral()
function byTree(dx=0,dz=1.14,cartX=yardTree.x){
  const p=spawn()
  p.cart.x=cartX
  const [x,z]=pivotPoint(p.cart,cartX+dx,p.cart.z+dz)
  return {...p,x,z}
}
function walk(p,dx,dz,seconds){
  const input={...controls,forward:1,yaw:Math.atan2(-dx,-dz),run:true,jump:true}
  for(let i=0;i<seconds*120;i++)step(p,input,1/120)
}
test('Обычная ходьба без захвата не сдвигает тележку',()=>{
  const p=byTree()
  const parked={...p.cart}
  assert.equal(nearby(p.x,p.z,p.cart),'tree')
  for(let i=0;i<60;i++)step(p,{...controls,forward:1,yaw:yardTree.yaw},1/120)
  const [,z]=pivotPoint(yardTree,p.x,p.z,true)
  assert.ok(z>yardTree.z+yardTree.depth/2+.21)
  assert.deepEqual(p.cart,parked)
  assert.equal(nearby(p.x,p.z,p.cart),'tree')
})

test('На ПК и телефоне рядом доступны осмотр, перемещение и отпускание',()=>{
  const p=byTree()
  assert.equal(toggleCart({...p,grounded:false}),false)
  assert.notEqual(reachableItem(spawn()),'tree')
  assert.equal(reachableItem({...p,grounded:false}),null)
  assert.equal(reachableItem(p),'tree')
  assert.equal(toggleCart(p),true)
  assert.equal(reachableItem(p),'rolling')
  const z=p.cart.z
  walk(p,0,-1,.6)
  assert.ok(p.cart.z<z-.1)
  assert.equal(toggleCart(p),false)
  assert.equal(reachableItem(p),'tree')
})

test('Тянуть можно только рядом, осмотр и граница перемещаются вместе с лотком',()=>{
  const p=byTree()
  assert.equal(toggleCart(spawn()),false)
  assert.ok(cartFits(p.cart.x,p.cart.z,p.cart.yaw))
  const oldX=p.x,oldZ=p.z
  const radius=Math.hypot(p.x-p.cart.x,p.z-p.cart.z)
  assert.equal(nearby(p.x,p.z,p.cart),'tree')
  assert.equal(toggleCart(p),true)
  walk(p,0,-1,2.4)
  assert.ok(p.cart.z<yardTree.z-2.5 && p.cart.wheels.every(w=>Math.abs(w.roll)>0))
  assert.equal(p.y,deckHeight)
  assert.ok(Math.abs(Math.hypot(p.x-p.cart.x,p.z-p.cart.z)-radius)<1e-6)
  assert.ok(Math.abs(p.cart.yaw-yardTree.yaw)>.6)
  assert.ok(p.cart.z>p.z && Math.abs(p.cart.x-p.x)<.35)
  assert.equal(toggleCart(p),false)
  assert.equal(nearby(oldX,oldZ,p.cart),null)
  assert.equal(nearby(p.x,p.z,p.cart),'tree')
  const parked=p.cart.z
  for(let i=0;i<40;i++)step(p,{...controls,forward:1,yaw:p.cart.yaw},1/120)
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
  toggleCart(p)
  walk(p,0,-1,9)
  assert.ok(p.cart.z < yardTree.z-4)
  assert.equal(cartFits(p.cart.x,p.cart.z-.03,p.cart.yaw),false,'Раму остановили перила')
  for(const s of [-1,1]) for(const t of [-1,1]){
    const [x,z]=pivotPoint({...yardTree,...p.cart},p.cart.x+s*yardTree.width/2,p.cart.z+t*yardTree.depth/2)
    assert.ok(Math.hypot(x-homeX,z)<islandRadius)
  }
  const stopped=p.cart.z
  walk(p,0,1,1)
  assert.ok(p.cart.z>stopped+1)
})

test('Лавка, дом, навесы, крыльцо и мастерская останавливают тележку',()=>{
  for(const [x,z] of [[seatPivot.x,seatPivot.z-1.6],[27,.2],[25,-1.7],[23.9,5.55],[17.24,1.43],[16,-3.9]]){
    assert.equal(cartFits(x,z),false)
  }
  // Толкаем лоток от торца: со стороны таблички сам робот упирается в лавку раньше рамы.
  const p=byTree(-yardTree.width/2-.38,0,seatPivot.x)
  assert.equal(toggleCart(p),true)
  walk(p,0,1,2)
  assert.ok(p.cart.z>yardTree.z+.25 && p.cart.z<seatPivot.z-1.5)
  assert.ok(cartFits(p.cart.x,p.cart.z,p.cart.yaw))
  assert.equal(cartFits(p.cart.x,p.cart.z+.04,p.cart.yaw),false,'Лавка останавливает раму ещё до стены')
})

test('Поворот колёс, положение рамы и касание настила соответствуют физике',()=>{
  const p=byTree(), group=new Group()
  const [u,v]=pivotPoint(yardTree,0,0)
  group.position.set(u,0,v)
  group.rotation.y=yardTree.yaw
  const update=mountCart(group,new MeshBasicMaterial())
  const wheels=group.children.filter(o=>o.isGroup)
  assert.equal(wheels.length,4)
  toggleCart(p)
  walk(p,0,-1,1.3)
  update(p.cart)
  const center=group.localToWorld(new Vector3(yardTree.x,0,yardTree.z))
  assert.ok(Math.hypot(center.x-p.cart.x,center.z-p.cart.z)<1e-6)
  assert.equal(group.rotation.y,p.cart.yaw)
  for(const [i,wheel] of wheels.entries()){
    assert.ok(Math.abs(new Box3().setFromObject(wheel,true).min.y)<.005)
    assert.equal(wheel.rotation.y,p.cart.wheels[i].heading-p.cart.yaw)
    assert.equal(wheel.children[0].rotation.x,p.cart.wheels[i].roll)
  }
  update()
  assert.ok(Math.abs(group.position.z-v)<1e-6)
})

test('При повороте робот ведёт раму по дуге, при остановке рама не вращается',()=>{
  const p=byTree()
  toggleCart(p)
  walk(p,0,-1,2.34)
  const turn=p.cart.yaw
  walk(p,-1,0,1.9)
  assert.ok(Math.abs(turn-p.cart.yaw)>1.1)
  assert.ok(p.x<p.cart.x && Math.abs(p.z-p.cart.z)<.25)
  const [u,v]=pivotPoint(p.cart,p.x,p.z,true)
  assert.ok(Math.abs(u-p.cart.x)<1e-6 && Math.abs(v-p.cart.z-1.14)<1e-6)
  assert.ok(new Set(p.cart.wheels.map(w=>w.roll.toFixed(2))).size>1)
  toggleCart(p)
  const parked=structuredClone(p.cart)
  for(let i=0;i<60;i++)step(p,{...controls,yaw:i*.06},1/120)
  assert.deepEqual(p.cart,parked)
})

test('Узкий проход проверяется в текущих осях тележки',()=>{
  assert.equal(cartFits(homeX,-10.3,0),true)
  assert.equal(cartFits(homeX,-10.3,Math.PI/2),false)
})

test('У ступенек нельзя вытолкнуть раму на дорогу, без неё можно спуститься и вернуться',()=>{
  for(const east of [false,true]){
    const p=spawn()
    const dx=east ? 1 : 0,dz=east ? 0 : -1
    Object.assign(p.cart,{x:homeX+9*dx,z:9*dz,yaw:east ? Math.PI/2 : 0})
    p.x=p.cart.x-dx*1.14
    p.z=p.cart.z-dz*1.14
    assert.ok(toggleCart(p))
    walk(p,dx,dz,3)
    const limit=east ? p.cart.x-homeX : -p.cart.z
    assert.ok(limit>10 && limit+yardTree.depth/2<islandRadius)
    assert.equal(p.y,deckHeight)
    assert.equal(toggleCart(p),false)
    // Обойти неподвижную раму по свободной половине площадки.
    const input={...controls,forward:1,yaw:Math.atan2(-dx,-dz)}
    const heights=new Set()
    if(east)p.z=-1.95
    else p.x-=1.95
    for(const dir of [1,-1]){
      heights.clear()
      for(let i=0;i<110;i++){
        step(p,{...input,forward:dir},1/120)
        assert.ok(p.grounded && !p.falling)
        heights.add(p.y)
      }
      assert.equal(heights.size,4)
      assert.equal(p.y,dir>0 ? 0 : deckHeight)
    }
  }
})


test('inspection and rolling share the earlier reach from the actual long edge',()=>{
  const p=byTree(0,1.72)
  assert.ok(p.grounded)
  assert.equal(reachableItem(p),'tree')
  assert.equal(toggleCart(p),true)
  assert.equal(toggleCart(p),false)
  assert.notEqual(reachableItem(byTree(0,2.1)),'tree')
  assert.equal(toggleCart(byTree(0,2.1)),false)
  assert.equal(toggleCart({...byTree(0,1.72),grounded:false}),false)
})
