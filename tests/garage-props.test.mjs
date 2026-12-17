import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { garage } from './garage-fixture.mjs'
import { repairShedSite as shed, shedFront, sideBenches, yardProps } from '../src/shaft/repairYard.ts'
import { print, garagePrints } from '../src/shaft/layers/garagePrints.ts'
import { regions } from '../src/shaft/cabin/regions.ts'
import { diagnosticCart } from '../src/shaft/layers/rearYardProps.ts'
import { Batch } from '../src/shaft/batch.ts'

const ray=(from,dir,target=garage)=>new Raycaster(new Vector3(...from),new Vector3(...dir)).intersectObject(target)[0]
const on=(hit,region)=>{
  const [l,t,r,b]=region
  const u=hit.uv.x*1024,v=(1-hit.uv.y)*1024
  assert.ok(u>l && u<r && v>t && v<b,'Лицевая сторона или UV вне области '+region)
}

test('По обеим сторонам проёма видна одна стальная стойка без наложения на стену и цоколь',()=>{
  for(const s of [-1,1])for(const y of [.123,1.311,2.104])for(const dz of [-.037,.053]){
    const probe=new Raycaster(new Vector3(shed.x,y,shedFront+dz),new Vector3(s,0,0))
    const [post,next]=probe.intersectObject(garage)
    assert.ok(Math.abs(post.distance-shed.opening/2)<.001)
    assert.equal(post.object.name,'metal')
    assert.ok(!next || next.distance-post.distance>.005,'Листы стены выходят на торец стойки')
  }
})

test('У катушки под двигателем втулка утоплена в щёки, в центре сквозное отверстие',()=>{
  const [x,z]=shed.bench
  const probe=(dx,sign)=>new Raycaster(
    new Vector3(x-.21+dx,sign<0 ? .688 : .225,z-.027+.011),new Vector3(0,sign,0)
  ).intersectObject(garage)
  for(const sign of [-1,1]){
    const [hub,next]=probe(.064,sign)
    const [rim]=probe(.148,sign)
    assert.ok(Math.abs(rim.point.y-(sign<0 ? .588 : .242))<.001)
    assert.ok(hub.distance-rim.distance>.005 && hub.distance-rim.distance<.022)
    assert.ok(!next || next.distance-hub.distance>.005,'На торце втулки есть второй слой')
  }
  assert.ok(Math.abs(probe(.007,-1)[0].point.y-.242)<.001,'В отверстии видна полка')
})

test('В раскрытом лотке для крепежа есть разделители и свободные места между деталями',()=>{
  const [x,z]=sideBenches.press
  const levels=new Set()
  for(let i=0;i<140;i++){
    const p=ray([x+.396,.84,z-.70+i*.01],[0,-1,0]).point
    levels.add(Math.round(1000*p.y))
  }
  assert.ok(levels.size>7 && Math.min(...levels)>.54*1000 && Math.max(...levels)<.67*1000)
})

test('У ворот видна нашивка рабочего бушлата, над пластинками — прямой циферблат, без схемы',()=>{
  const [,z]=sideBenches.tea
  const badge=ray([shed.x+1.691-.124,1.492,shedFront-1],[0,0,1])
  assert.equal(badge.object.name,'posters')
  on(badge,print.carhartt)
  const clock=(dz,dy)=>ray([shed.x,1.919+dy,z+.925+dz],[1,0,0])
  const upper=clock(.028,.073),lower=clock(-.028,-.073)
  for(const p of [upper,lower]){assert.equal(p.object.name,'posters');on(p,print.clock)}
  assert.ok(upper.uv.y>lower.uv.y && upper.uv.x>lower.uv.x)
  const {uv}=garage.getObjectByName('photos').geometry.attributes
  const [l,t,r,b]=regions.plan
  for(let i=0;i<uv.count;i++){
    const u=uv.getX(i)*1024,v=(1-uv.getY(i))*1024
    assert.ok(u<l || u>r || v<t || v>b,'В мастерской осталась схема подстанции')
  }
})

test('Вместо «Перевала» видна обшивка, над «Рассветом» осталась только перфопанель',()=>{
  const [,tea]=sideBenches.tea,[,press]=sideBenches.press
  const side=ray([shed.x,1.73,tea-.741],[1,0,0])
  assert.equal(side.object.name,'photos')
  on(side,regions.birch)
  const pressWall=y=>ray([shed.x,y,press+.471],[-1,0,0])
  on(pressWall(1.81),print.dawn)
  on(pressWall(2.272),print.peg)
})

test('У тетради больше нет термоса и кружки, видны этикетка клея, кольца ножниц и ось пассатижей',()=>{
  const [x,z]=sideBenches.tea
  const top=(dx,dz)=>ray([x+dx,1.45,z+dz],[0,-1,0]).point.y
  assert.ok(top(.108,-.816)<.91 && top(-.08,-.535)<.91)
  const glue=ray([x-.31,.931,z-.905],[1,0,0])
  assert.equal(glue.object.name,'posters')
  on(glue,print.glue)
  for(const s of [-1,1]){
    const hole=-.58+s*.036
    assert.ok(top(-.182,hole)<.869 && top(-.182+.028,hole)>.873)
  }
  assert.ok(top(-.073,-.829)>.886)
})

test('Надписи и фотопечать не задевают соседние области общего атласа',t=>{
  const drawn=[],pictures=[]
  const ctx=new Proxy({fillText:s=>drawn.push(s), drawImage:p=>pictures.push(p),
    createLinearGradient:()=>({addColorStop(){}})}, {get:(target,key)=>target[key]??(()=>{})})
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  t.after(()=>delete globalThis.document)
  const portrait={}
  garagePrints(portrait)
  assert.deepEqual(pictures,[portrait])
  for(const word of ['ОБЪЯВЛЕНИЯ','Нижняя насосная','ЭЛЕКТРОДВИГАТЕЛЬ','ПЕРЕВАЛ','ДЕРЖИ СМЕНУ!','СМЕНЩИКА НЕ БУДЕТ'])assert.ok(!drawn.includes(word))
  assert.ok(!drawn.some(line=>line.includes('ШТАБ ЛИКВИДАЦИИ')))
  for(const words of ['ФЛОРА-11','ПИТАТЕЛЬНЫЙ СИНТЕТИЧЕСКИЙ СУБСТРАТ','РАССВЕТ НАСТУПИТ','ПВА','МЕТАЛЛ','ОТХОДЫ'])assert.ok(drawn.join(' ').includes(words),words)
  const rects=Object.entries(print)
  for(const [name,[l,t,r,b]] of rects){
    assert.ok(r>l && b>t && l>=0 && t>=0 && r<=1024 && b<=1024,name)
    for(const [other,[x,y,u,v]] of rects){
      if(name!==other)assert.ok(r+3<=x || b+3<=y || u+3<=l || v+3<=t,name+' / '+other)
    }
  }
})

test('На тележке прибора видна лицевая панель и горлышки двух колб',()=>{
  const kit={metal:new Batch(),posters:new Batch()}
  diagnosticCart(kit)
  const group=new Group()
  for(const mesh of [kit.metal,kit.posters])mesh.attach(group,new MeshBasicMaterial())
  const [x,z]=yardProps.diagnostics
  const probe=(dx,dz)=>ray([x+dx,2,z+dz],[0,-1,0],group)
  on(probe(.019,-.099),print.spectro)
  for(const dx of [.417,.589])assert.ok(probe(dx,.116).point.y>1.17)
})
