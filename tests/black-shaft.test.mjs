import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { lift, drain, routeAt, sections, streamStart } from '../src/shaft/route.ts'
import { neutral, spawn, step } from '../src/shaft/motion.ts'
import { blackDeck, canyon } from '../src/shaft/layers/blackShaft.ts'

function build() {
  const kit={stone:new Batch(),metal:new Batch(),white:[],red:[]}
  const group=new Group()
  const mat=new MeshBasicMaterial()
  blackDeck(kit)
  canyon(kit)
  kit.stone.attach(group,mat)
  kit.metal.attach(group,mat)
  return {kit,group}
}
const {kit,group}=build()

test('Чёрная шахта: посадочная площадка, створ и водосброс совпадают с физикой',()=>{
  const parts=sections.filter(a=>a.s>=lift.exit && a.s<drain)
  assert.equal(parts[0].s,lift.exit)
  assert.equal(parts.at(-1).to,drain)
  for(const s of [41.5,48]){
    const p=routeAt(s)
    assert.equal(p.x,0)
    assert.equal(p.y,lift.bottom)
    assert.equal(p.width,s===48?3.6:5)
  }
  for(const s of [streamStart,478,drain]){
    const {x,y,width}=routeAt(s)
    assert.deepEqual([x,width],[0,12])
    assert.ok(Math.abs(y+17+(s-streamStart)*21.06/(drain-streamStart))<1e-5)
  }
  for(const p of parts){
    assert.ok(p.to>p.s && Math.abs(p.tx-p.x)<p.to-p.s)
    assert.ok(Math.abs((p.ty-p.y)/(p.to-p.s))<=(p.s>=streamStart?.44:.19))
  }
  const length=parts.reduce((sum,p)=>sum+Math.hypot(p.to-p.s,p.tx-p.x,p.ty-p.y),0)
  assert.ok(length<495,'Длина от выхода из лифта до слива '+length)
  assert.ok(parts.some(p=>p.x<=-20) && parts.some(p=>p.x>=16))
  const down=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,1.3)
  for(const p of parts){
    for(const s of [p.s+.001,(p.s+p.to)/2,p.to-.001]){
      const {x,y,width}=routeAt(s)
      for(const sign of [-1,0,1]){
        down.ray.origin.set(x+sign*(width/2-.49),y+1,-s)
        const hits=down.intersectObject(group.children[0])
        assert.ok(hits.some(hit=>Math.abs(hit.point.y-y)<.001),'Разрыв настила: '+s+' / '+sign)
      }
    }
  }
})

test('Ось, разветвления и углы маршрута не перекрыты балками и перекрытиями',()=>{
  const ray=new Raycaster()
  for(let s=lift.exit+.05;s<drain-1;s+=2){
    for(const r of [-.65,0,.65]){
      const here=routeAt(s),there=routeAt(s+1)
      ray.ray.origin.set(here.x+r,here.y+1.68,-s)
      ray.ray.direction.set(there.x-here.x,there.y-here.y,-1).normalize()
      ray.far=1.8
      assert.equal(ray.intersectObject(group).length,0,'Проход на '+s)
    }
  }
})

test('От нижней кабины до кромки можно пробежать с редкими кадрами без прыжков',()=>{
  const p=spawn(1), keys={...neutral(),forward:1,run:true}
  for(let i=0;i<1680 && -p.z<drain-.4;i++){
    keys.yaw=Math.atan2(p.x-routeAt(-p.z+2).x,2)
    assert.equal(step(p,keys,1/30),false)
    if(-p.z<streamStart) assert.ok(p.grounded && p.y===routeAt(-p.z).y)
  }
  assert.ok(-p.z>=drain-.4)
})

test('В чёрной шахте нет работающих ламп или яркой разметки на настиле',()=>{
  assert.deepEqual(kit.white,[])
  assert.deepEqual(kit.red,[])
  const geo=group.children[1].geometry
  const attr=geo.getAttribute('position'), color=geo.getAttribute('color')
  const bright=[]
  for(let i=0;i<attr.count;i++){
    const s=-attr.getZ(i),p=routeAt(s),height=attr.getY(i)-p.y
    if(s<lift.exit || s>=drain || Math.abs(attr.getX(i)-p.x)>=p.width/2)continue
    if(height>.004 && height<.075 && color.getX(i)>.58 && color.getX(i)-color.getZ(i)>.24)bright.push(s)
  }
  assert.equal(bright.length,0,'Яркая разметка на '+bright.slice(0,6).join(', '))
})

test('Осколки, кабели и опоры входят в два статических меша',()=>{
  assert.equal(group.children.length,2)
  const faces=group.children.reduce((sum,m)=>sum+m.geometry.index.count/3,0)
  assert.ok(faces<42000,'Слишком много треугольников: '+faces)
})
