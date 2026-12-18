import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, MeshBasicMaterial } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { cabin } from '../src/shaft/home.ts'
import { neutral, spawn, step } from '../src/shaft/motion.ts'
import { pivotPoint, repairShedSite as shed, yardProps } from '../src/shaft/repairYard.ts'
import { homeX, homeZ } from '../src/shaft/starter.ts'
import { toggleCart } from '../src/shaft/treeCart.ts'
import { frameHeight } from '../src/shaft/layers/treeWheels.ts'
import { leadPath, treeInlet } from '../src/shaft/layers/treeLead.ts'
import { yardWind } from '../src/shaft/layers/yardWind.ts'
import { mountCableReel } from '../src/shaft/layers/treeShelter.ts'

const [cx,cz,,depth]=yardProps.cabinet
const start=[cx+.12,cz-depth/2-.31]

test('Барабан отдаёт провод, замирает при остановке и наматывает его обратно',()=>{
  const mat=()=>new MeshBasicMaterial()
  const wind=yardWind(new Batch(),mat(),mat(),mat())
  const tree=new Group(), turn=mountCableReel(tree,mat())
  const reel=tree.children[0], axis=reel.position.clone()
  const {cart}=spawn(), parked=cart.z
  function angle(z,t,reduced=false){
    cart.z=z
    turn(wind.update(t,reduced,cart))
    assert.deepEqual(reel.position,axis)
    return reel.rotation.z
  }
  assert.equal(angle(parked,0),0)
  const away=angle(parked-1,1)
  assert.ok(away>4 && away<6)
  assert.equal(angle(parked-1,3),away)
  assert.equal(angle(parked-1,4,true),away)
  assert.ok(angle(parked-.4,5,true)<away)
  assert.ok(angle(parked+.4,6)<0)
  assert.equal(angle(parked,7),0)
})

test('От шпиля до ввода на раме шнур огибает вагончик и распрямляется на обратном пути',()=>{
  const mat=()=>new MeshBasicMaterial()
  const wind=yardWind(new Batch(),mat(),mat(),mat())
  const cable=wind.wires.children[0].geometry
  const pos=cable.attributes.position
  const p=spawn(), cart=p.cart
  const [x,z]=pivotPoint(cart,cart.x+1.79,cart.z)
  Object.assign(p,{x,z})
  assert.ok(toggleCart(p))
  const direct=cable.drawRange.count
  let time=0
  function check(reduced){
    wind.update(time,reduced,cart)
    const last=cable.index.getX(cable.drawRange.count-1)+3
    const [u,h,v]=treeInlet
    const [tx,tz]=pivotPoint(cart,cart.x+u,cart.z+v)
    for(const [i,x,y,z] of [[0,start[0],4.24,start[1]],[last-3,tx,h+frameHeight,tz]]){
      assert.ok(Math.hypot(pos.getX(i)-x,(pos.getY(i)+pos.getY(i+2))/2-y,pos.getZ(i)-z)<1e-5)
    }
    for(let i=0;i<=last;i++){
      const x=pos.getX(i),z=pos.getZ(i)
      assert.ok(Math.abs(x-homeX)>cabin.half+.15 || z<homeZ+cabin.front-.18 || z>homeZ+cabin.back+.18)
      const [a,b]=pivotPoint(cart,x,z,true)
      if(Math.abs(a-cart.x)<1.36 && Math.abs(b-cart.z)<.7)
        assert.ok(pos.getY(i)>frameHeight+3.37,'Провод не входит в брезент или перекладины')
    }
  }
  function tow(dx,dz,seconds){
    const input={...neutral(),forward:1,yaw:Math.atan2(-dx,-dz)}
    for(let i=0;i<seconds*120;i++){
      step(p,input,1/120)
      time+=1/120
      if(i%6===5)check(false)
    }
  }
  check(false)
  tow(1,0,1.3)
  tow(0,1,6)
  tow(-1,0,4.4)
  assert.ok(cart.z>7 && cart.x<27)
  assert.ok(cable.drawRange.count>direct)
  check(true)
  tow(1,0,5)
  assert.equal(cable.drawRange.count,direct)
})

test('Провод держится за два угла повёрнутого гаража и снимается с них по очереди',()=>{
  const bends=[]
  const route=to=>leadPath(start,to,bends)
  assert.equal(route([14,-3]).length,2)
  assert.equal(route([14,2]).length,3)
  const path=route([18,6])
  assert.equal(path.length,4)
  for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[u,v]=path[i]
    for(let k=0;k<=100;k++){
      const [a,b]=pivotPoint(shed,x+(u-x)*k/100,z+(v-z)*k/100,true)
      assert.ok(Math.abs(a-shed.x)>shed.width/2+.24 || b<shed.z-shed.depth/2-.42 || b>shed.z+shed.depth/2+.24)
    }
  }
  assert.equal(route([14,2]).length,3)
  assert.equal(route([14,-3]).length,2)
})
