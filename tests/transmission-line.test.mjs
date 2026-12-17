import test from 'node:test'
import assert from 'node:assert/strict'
import { lights } from '../src/shaft/air.ts'
import { transformer } from '../src/shaft/starter.ts'
import { cabin } from '../src/shaft/home.ts'
import { boxes, beams, amber } from './backdrop-fixture.mjs'
import { DoubleSide, Group, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { lineInMist } from '../src/shaft/layers/lineInMist.ts'
import { towerFeeds, transmissionTower } from '../src/shaft/layers/transmissionTower.ts'
import { cabinGeometry } from './cabin-fixture.mjs'

test('За главной опорой остаётся сквозной просвет на всю высоту',()=>{
  assert.ok(!boxes.some(b=>b.z>35 && b.x+b.w/2>10 && b.x-b.w/2<48 && b.h>80))
})

test('Главная опора и обе точки питания арки развёрнуты на 25° против часовой',()=>{
  const [a,b]=towerFeeds
  assert.equal(transformer.z,30.5)
  assert.ok(Math.abs((a[2]+b[2])/2-transformer.z)<1e-8)
  assert.ok(Math.abs(Math.atan2(a[2]-b[2],b[0]-a[0])-25*Math.PI/180)<1e-8)
  for(const tip of towerFeeds)
    assert.ok(beams.some(([,p])=>new Vector3(...p).distanceTo(new Vector3(...tip))<1e-6))
})

test('По шесть подвесок на трёх опорах; все провода идут по дуге без обрывов',()=>{
  const key=p=>p.map(v=>v.toFixed(5)).join(',')
  const spans=new Map(), tips=new Set(), starts=[]
  for(const [a,b,r] of beams){
    if(a[2]<18)continue
    if(a[0]===b[0] && a[2]===b[2] && Math.abs(a[1]-b[1]-3.6)<.001){
      tips.add(key(b))
      if(b[2]<transformer.z+10)starts.push(b)
    }
    if(r===.075 && b[2]>a[2])spans.set(key(a),b)
  }
  assert.equal(starts.length,6)
  assert.equal(tips.size,18)
  for(const start of starts){
    let prev=start, angle
    for(let i=0;i<2;i++){
      let p=prev, floor=p[1]
      do {
        const node=key(p)
        p=spans.get(node)
        assert.ok(p,'Провод оборвался между опорами')
        spans.delete(node)
        floor=Math.min(floor,p[1])
      } while(!tips.has(key(p)))
      assert.ok(floor<start[1]-2)
      const dx=p[0]-prev[0], dz=p[2]-prev[2]
      assert.ok(Math.hypot(dx,dz)>40,'Опоры стоят слишком плотно')
      const next=Math.atan2(dx,dz)
      if(i)assert.ok(next-angle>.45 && next-angle<.65,'Нарушена плавность дуги')
      angle=next
      prev=p
    }
    assert.ok(Math.hypot(prev[0]-transformer.x,prev[2]-transformer.z)>96)
  }
  assert.equal(spans.size,0,'Остались провода без подвесок')
})

test('Редкие янтарные маяки на траверсах идут в тот же буфер, что и красные',()=>{
  assert.equal(amber.length,7)
  assert.ok(amber.some(p=>p[2]<30) && amber.some(p=>p[2]>85))
  for(const [x,y,z] of amber)
    assert.ok(boxes.some(b=>Math.hypot(b.x-x,b.y-y,b.z-z)<.4),'Огонь висит отдельно от опоры')
  const points=lights([[0,1,2]],true,amber)
  assert.equal(points.geometry.attributes.position.count,1+amber.length)
  const marker=points.geometry.attributes.amber
  assert.equal(marker.getX(0),0)
  for(let i=1;i<marker.count;i++)assert.ok(marker.getX(i)>.5 && marker.getX(i)<.8)
  points.material.dispose()
  points.geometry.dispose()
})

test('С задних перил видны маяки всех трёх опор, линзы не спрятаны за траверсой',()=>{
  const batch=new Batch(), group=new Group(), material=new MeshBasicMaterial({side:DoubleSide})
  const lenses=[]
  transmissionTower(batch,lenses)
  batch.attach(group,material)
  const eye=new Vector3(25,2,10.4)
  const visible=p=>{
    const point=new Vector3(...p), distance=point.distanceTo(eye)
    return !new Raycaster(eye,point.sub(eye).normalize(),0,distance-.001).intersectObject(group).length
  }
  const main=lenses.filter(([x,y,z])=>y>10 && z<transformer.z+10)
  assert.equal(main.length,2)
  assert.ok(main.every(visible))
  assert.ok(lenses.some(p=>p[2]>45 && p[0]<90 && visible(p)))
  assert.ok(lenses.some(p=>p[0]>90 && visible(p)))
  group.children[0].geometry.dispose()
  material.dispose()
})

test('У окна слева от щитка нет висящего до пола обрезка, антенна по-прежнему подключена',()=>{
  const mesh=new Mesh(cabinGeometry,new MeshBasicMaterial({side:DoubleSide}))
  const xAt=(y,z)=>new Raycaster(new Vector3(5,y,z),new Vector3(-1,0,0))
    .intersectObject(mesh)[0]?.point.x
  // Два сечения обрезка: первым пересечением стала обшивка, а не кабель.
  for(const [y,z] of [[.85,.53],[1.235,.385]])assert.ok(Math.abs(xAt(y,z)-cabin.half-.08)<.01)
  assert.ok(Math.abs(xAt(4.52,.81)-(cabin.half-.24))<.015)
  mesh.material.dispose()
})

test('Оси удалённых балок и проводов не съезжают при переходе к мягкому силуэту',()=>{
  const line=lineInMist(), markers=[], expected=[]
  transmissionTower(new Batch(),markers,line)
  transmissionTower(new Batch(),[],{
    beam(a,b,r){expected.push([a,b,r])},
    box(x,y,z,w,h,d){expected.push([[x,y-h/2,z],[x,y+h/2,z],Math.max(w,d)/2])},
  })
  const mesh=line.mesh({})
  const {position,axis,profile}=mesh.geometry.attributes
  assert.ok(expected.length>200)
  assert.equal(position.count,expected.length*4)
  assert.equal(mesh.geometry.index.count,expected.length*6)
  assert.ok(mesh.material.transparent && mesh.material.depthTest && !mesh.material.depthWrite)
  const point=new Vector3()
  for(const [i,[a,b,r]] of expected.entries()){
    const k=4*i
    assert.ok(point.fromBufferAttribute(position,k).distanceTo(new Vector3(...a))<1e-4)
    assert.ok(point.fromBufferAttribute(position,k+2).distanceTo(new Vector3(...b))<1e-4)
    assert.ok(point.fromBufferAttribute(axis,k).add(new Vector3(...a)).distanceTo(new Vector3(...b))<1e-4)
    assert.ok(Math.abs(profile.getY(k)-r)<1e-5)
    assert.equal(profile.getX(k),-profile.getX(k+1))
  }
  assert.deepEqual(markers,amber)
  mesh.geometry.dispose()
  mesh.material.dispose()
})

test('distant steel uses the same camera-space haze and moving horizon as the yard', async () => {
  const {lightingUniforms} = await import('../src/components/Scene/ps1.ts')
  const {overcastGLSL} = await import('../src/components/Scene/overcast.ts')
  const lighting = lightingUniforms(), mesh = lineInMist().mesh(lighting)
  try {
    assert.equal(mesh.material.uniforms.overcast,lighting.overcast)
    assert.equal(mesh.material.uniforms.seconds,lighting.seconds)
    const source = mesh.material.fragmentShader
    assert.ok(source.includes(overcastGLSL), 'use shared atmospheric shader, not a local opacity cutoff')
    const main = source.slice(source.indexOf('void main()'))
    assert.match(main,/gardenDensity\(vLine,dir,dist\)/)
    assert.match(main,/gardenHorizon\(dir,glow\)/)
  } finally {
    mesh.geometry.dispose(); mesh.material.dispose(); lighting.overcast.value.dispose()
  }
})
