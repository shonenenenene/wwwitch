import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { pivotPoint, seatPivot, yardProps, yardTree } from '../src/shaft/repairYard.ts'
import { lift } from '../src/shaft/route.ts'
import { deckHeight, homeX, homeZ } from '../src/shaft/starter.ts'
import { cabin, porch } from '../src/shaft/home.ts'
import { liftDrum } from '../src/shaft/layers/liftDrum.ts'
import { livedInYard, teaBreak } from '../src/shaft/layers/yardDetails.ts'
import { bookCover } from '../src/shaft/layers/bookCover.ts'
import { print } from '../src/shaft/layers/garagePrints.ts'
import { mountScarf, salvageBench } from '../src/shaft/layers/salvageBench.ts'

const [x,z,width,depth] = yardProps.seat
const kit = { stone:new Batch(), metal:new Batch(), photos:new Batch() }
salvageBench(kit)
const bench = new Group()
for (const batch of Object.values(kit)) batch.attach(bench,new MeshBasicMaterial())

test('Лавка стоит на плите, подлокотники и спинка не выступают за коллизию', () => {
  const { min,max } = new Box3().setFromObject(bench)
  assert.ok(Math.abs(min.y)<.001 && max.y>.9 && max.y<1.1)
  assert.ok(min.x>=x-width/2-.001 && max.x<=x+width/2+.001)
  assert.ok(min.z>=z-depth/2-.001 && max.z<=z+depth/2+.001)
  assert.ok(max.x-min.x>=width-.12 && max.z-min.z>=depth-.16)
})

test('Лавка стоит спинкой вплотную к левой части фасада, не задевая крыльцо', () => {
  const {min,max}=new Box3().setFromObject(bench)
  assert.ok(max.x-min.x>2 && max.x-min.x<2.32)
  const front=homeZ+cabin.front-.08
  for(const u of [min.x,max.x]){
    const [side,back]=pivotPoint(seatPivot,u,min.z)
    assert.ok(side>homeX+porch.half+.5 && side<homeX+cabin.half)
    assert.ok(front-back>.009 && front-back<.06, 'Между пледом и обшивкой должно оставаться несколько сантиметров')
    assert.ok(pivotPoint(seatPivot,u,max.z)[1]<back-.8)
  }
})

test('С лавки виден вход в лифт по диагонали мимо рамы бонсая', () => {
  const atLift=-1.85
  const dx=atLift-x, dz=-lift.portal-z, distance=Math.hypot(dx,dz)
  // Луч на вход проходит сквозь всю толщину переднего портала, до галереи.
  const drum=new Group(), portal={stone:new Batch(),metal:new Batch(),stencil:new Batch()}
  liftDrum({...portal,red:[]})
  for(const batch of Object.values(portal))batch.attach(drum,new MeshBasicMaterial())
  const sight=new Raycaster(new Vector3(x,deckHeight+1.23,z),new Vector3(dx,0,dz).normalize(),0,distance)
  assert.equal(sight.intersectObject(drum).length,0,'Косяк перекрывает вход')
  const tree=yardTree
  for(const i of [-1,1]) for(const j of [-1,1]){
    const corner=pivotPoint(tree,tree.x+i*tree.width/2,tree.z+j*tree.depth/2)
    const offset=((corner[1]-z)*dx-(corner[0]-x)*dz)/distance
    assert.ok(offset>.25,'Рама перекрывает вид на лифт')
    assert.ok(corner[1]<z-depth/2-.9,'За лотком нужен проход вдоль всей лавки')
  }
})

test('Со стороны двора открыт настил, спинка на противоположном краю', () => {
  for (const offset of [-.6,0,.6]) {
    const seat = new Raycaster(new Vector3(x+offset,1,z),new Vector3(0,-1,0))
    const [top] = seat.intersectObject(bench)
    assert.ok(top && top.point.y>.43 && top.point.y<.53)
    const back = new Raycaster(new Vector3(x+offset,.93,z+1),new Vector3(0,0,-1))
    const [rail] = back.intersectObject(bench)
    assert.ok(rail && rail.point.z<z-depth*.25)
  }
})

test('Лавка: обломки бетона и сквозной решётчатый настил без деревянного фотоатласа',()=>{
  const base=new Group(),wood=new Group()
  kit.stone.attach(base,new MeshBasicMaterial())
  kit.photos.attach(wood,new MeshBasicMaterial())
  assert.equal(wood.children.length,0)
  for(const side of [-1,1]){
    const block=new Raycaster(new Vector3(x+side*(width/2-.22),.18,z+1),new Vector3(0,0,-1))
    assert.ok(block.intersectObject(base).length,'Под концом настила нет опоры')
  }
  let holes=0
  for(let i=0;i<80;i++){
    const through=new Raycaster(new Vector3(x-.35+i*.01,.56,z+.039),new Vector3(0,-1,0),0,.19)
    if(!through.intersectObject(bench).length) holes++
  }
  assert.ok(holes>20 && holes<70,'У решётки должны быть и просветы, и перемычки')
})

test('Между пледом и вещами остаётся место для сидения',()=>{
  const seated=bench.clone(),metal=new Batch()
  teaBreak({metal,posters:new Batch()})
  metal.attach(seated,new MeshBasicMaterial())
  for(const dx of [-.32,-.1,.12]){
    const [top]=new Raycaster(new Vector3(x+dx,1.1,z+.1),new Vector3(0,-1,0)).intersectObject(seated)
    assert.ok(top && top.point.y>.43 && top.point.y<.5)
  }
})

test('Стальные подлокотники по обе стороны не загромождают место для сидения',()=>{
  for(const side of [-1,1]){
    const [top]=new Raycaster(new Vector3(x+side*(width/2-.14),1.3,z),new Vector3(0,-1,0)).intersectObject(bench)
    assert.ok(top && top.point.y>.64 && top.point.y<.81)
  }
})

test('На подносе осталась только книга, обложка ориентирована к проходу',()=>{
  const props=new Group(),metal=new Batch(),posters=new Batch()
  teaBreak({metal,posters})
  metal.attach(props,new MeshBasicMaterial())
  const {min,max}=new Box3().setFromObject(props)
  assert.ok(min.y>.495 && max.y<.59 && max.x-min.x<.40 && max.z-min.z<.49,'На подносе нет термоса и кружки')
  posters.attach(props,new MeshBasicMaterial())
  const corners=props.children[1].geometry.attributes.position
  const dx=corners.getX(1)-corners.getX(0),dz=corners.getZ(1)-corners.getZ(0)
  const angle=Math.abs(Math.atan2(dz,dx))
  assert.ok(angle>.20 && angle<.36,'Слегка повёрнутая книга, а не вдоль решётки')
  for(let i=0;i<corners.count;i++){
    const ray=new Raycaster(new Vector3(corners.getX(i),1,corners.getZ(i)),new Vector3(0,-1,0))
    assert.ok(Math.abs(ray.intersectObject(bench)[0].point.y-min.y)<.001,'Нет опоры под краем книги')
    assert.ok(Math.abs(ray.intersectObject(props.children[0])[0].point.y-max.y)<.001,'Портрет вышел за переплёт')
  }
  const [l,t,r,b]=print.jung
  const sample=dz=>new Raycaster(new Vector3((min.x+max.x)/2,1.1,z+.114+dz),
    new Vector3(0,-1,0)).intersectObject(props)[0]
  const middle=sample(0)
  assert.ok(middle.point.y>max.y && middle.point.y-max.y<.005)
  assert.ok(Math.abs(middle.uv.x*1024-(l+r)/2)<12 && Math.abs((1-middle.uv.y)*1024-(t+b)/2)<12)
  assert.ok(sample(-.12).uv.y>sample(.12).uv.y,'Верх портрета обращён к спинке')
})

test('На обложке отпечатан портрет, без подписи и читаемого имени',()=>{
  const photos=[],text=[],image={}
  const ctx=new Proxy({drawImage:p=>photos.push(p), fillText:s=>text.push(s),strokeText:s=>text.push(s)},
    {get:(target,key)=>target[key]??(()=>{})})
  bookCover(ctx,image)
  assert.deepEqual(photos,[image])
  assert.deepEqual(text,[])
})

test('Портрет на книге увеличен крупными пикселями и сведён к пяти тонам',()=>{
  const data=Uint8ClampedArray.from({length:14*17*4},(_,i)=>i%4===3?255:Math.floor(i/4))
  const stamp={getContext:()=>({drawImage(){},getImageData:()=>({data}),putImageData(){}})}
  const cover={canvas:{ownerDocument:{createElement:()=>stamp}},drawImage(image,...rect){
    assert.equal(image,stamp)
    assert.equal(this.imageSmoothingEnabled,false)
    assert.deepEqual(rect,[23,18,145,171])
  }}
  bookCover(new Proxy(cover,{get:(target,key)=>target[key]??(()=>{})}),{})
  assert.deepEqual([stamp.width,stamp.height],[14,17])
  assert.equal(new Set(data.filter((_,i)=>i%4===0)).size,5)
})

test('У ящика между крыльцом и лавкой стекло утоплено за решёткой, ручку можно обхватить',()=>{
  const yard=new Group(),metal=new Batch()
  livedInYard({metal,stone:new Batch()})
  metal.attach(yard,new MeshBasicMaterial())
  const lampX=homeX+1.23,lampZ=homeZ+cabin.front-.37
  const hit=(dx,h)=>new Raycaster(new Vector3(lampX+dx,h,lampZ-.3),new Vector3(0,0,1),0,.45)
    .intersectObject(yard)[0]?.point.z
  const bars=Array.from({length:31},(_,i)=>hit((i-15)*.005,.177))
  const glass=Math.max(...bars)
  assert.ok(glass<lampZ-.105 && bars.filter(z=>glass-z>.012).length>=4)
  assert.equal(hit(0,.308),undefined)
  assert.ok(hit(0,.354))
})

test('У шарфа неподвижный сгиб, на ветру колышется только нижняя кромка с бахромой',()=>{
  const tail=new Batch(),surface=new Group()
  salvageBench({metal:new Batch(),stone:new Batch()},tail)
  const update=mountScarf(surface,tail,new MeshBasicMaterial())
  const [mesh]=surface.children
  const p=mesh.geometry.attributes.position
  const before=new Vector3(), after=new Vector3()
  let moved=0, pinned=0
  update(1.7,false)
  for(let i=0;i<p.count;i++){
    const distance=before.fromBufferAttribute(p,i).distanceTo(mesh.getVertexPosition(i,after))
    assert.ok(distance<.08)
    if(p.getY(i)>.449){assert.ok(distance<.00001);pinned++}
    if(p.getY(i)<.2 && distance>.015)moved++
  }
  assert.ok(pinned>20 && moved>20)
  update(2.4,true)
  for(let i=0;i<p.count;i++)
    assert.ok(before.fromBufferAttribute(p,i).distanceTo(mesh.getVertexPosition(i,after))<.00001)
})
