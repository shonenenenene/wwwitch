import test from 'node:test'
import assert from 'node:assert/strict'
import { AdditiveBlending, Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { weatherMap } from '../src/components/Scene/overcast.ts'
import { Batch } from '../src/shaft/batch.ts'
import { createFlareFx, redStick } from '../src/shaft/flareFx.ts'

const tip=new Vector3(-.36,1.55,-48.5)
const get=(fx,name)=>fx.root.getObjectByName(name)
function release(fx){
  fx.root.traverse(o=>{o.geometry?.dispose(); o.material?.dispose()})
  fx.dispose()
}

test('Рукоять, обжатый край и светящийся фитиль объединены; центр огня совпадает с кончиком',()=>{
  const batch=new Batch(), group=new Group()
  redStick(batch)
  batch.attach(group,new MeshBasicMaterial())
  assert.equal(group.children.length,1)
  const {geometry,material}=group.children[0]
  geometry.computeBoundingBox()
  assert.ok(Math.abs(geometry.boundingBox.max.y-.17)<.001)
  assert.ok(geometry.boundingBox.min.y<-.13)
  assert.ok(geometry.index.count/3<2000)
  assert.ok(geometry.attributes.position.array.every(Number.isFinite))
  const color=geometry.attributes.color
  assert.ok(color.array.every(Number.isFinite))
  const palette=new Set()
  for(let i=0;i<color.count;i++)palette.add(color.getX(i))
  assert.ok(palette.size>45)
  geometry.dispose();material.dispose()
})

test('У надписи СВЕТОЧ на рукояти шесть раздельных трафаретных литер',()=>{
  const batch=new Batch(), group=new Group()
  redStick(batch)
  batch.attach(group,new MeshBasicMaterial())
  const mesh=group.children[0]
  // Считываем трафарет прямо с обечайки на сетке 4 × 7. Так тест ловит
  // перевёрнутые или утопленные под корпус полигоны, а не только имя в коде.
  const probe=new Raycaster()
  const stencils=[]
  for(let i=0;i<6;i++){
    let word=''
    for(let row=0;row<7;row++){
      const a=.56+(row-3)*.136
      const dir=new Vector3(-Math.sin(a),0,-Math.cos(a))
      const point=dir.clone().multiplyScalar(-.1)
      let mask=0
      for(const x of [.5,1.65,2.38,3.55]){
        point.y=.006+i*.0133+.00255*x
        probe.set(point,dir)
        const hit=probe.intersectObject(mesh)[0]
        mask=2*mask+Number(mesh.geometry.attributes.color.getX(hit.face.a)<.12)
      }
      word+=mask.toString(16)
    }
    stencils.push(word)
  }
  assert.deepEqual(stencils,['f88888f','e99e99e','f88e88f','f666666','f99999f','999f111'])
  mesh.geometry.dispose(); mesh.material.dispose()
})

test('Слабая светящаяся взвесь не затеняет фон и быстро растворяется в воздухе',()=>{
  const fx=createFlareFx(), trace=get(fx,'FlareTrace')
  fx.update(.05,tip,1,1,false)
  assert.equal(trace.material.blending,AdditiveBlending)
  assert.ok(!trace.material.depthWrite)
  for(let i=0;i<5;i++)fx.update(.1,null,0,1,false)
  assert.ok(trace.visible)
  for(let i=0;i<8;i++)fx.update(.1,null,0,1,false)
  assert.ok(!trace.visible)
  release(fx)
})

test('Огонь следует за рукой, а выброшенный дым остаётся в мире и не рвётся на редких кадрах',()=>{
  const fx=createFlareFx(), plume=get(fx,'FlareTrace')
  const core=get(fx,'FlareCrown')
  assert.equal(fx.root.visible,false)
  fx.update(.1,tip,.92,1,false)
  assert.ok(new Vector3().fromBufferAttribute(core.geometry.attributes.source,0).distanceTo(tip)<.0001)
  const samples=plume.geometry.getAttribute('origin')
  const initial=samples.array.slice()
  const next=tip.clone().add(new Vector3(1,.4,-.72))
  fx.update(.1,next,1,1,false)
  assert.ok(new Vector3().fromBufferAttribute(core.geometry.attributes.source,0).distanceTo(next)<.0001)
  assert.ok(samples.array.some((v,i)=>i%4===0 && v>tip.x+.05 && v<next.x-.05))
  assert.equal(samples.getX(0),initial[0])
  assert.equal(samples.getZ(0),initial[2])
  assert.ok(plume.visible && fx.root.visible)
  fx.update(.1,null,0,1,false)
  assert.ok(!core.visible && plume.visible)
  for(let i=0;i<30;i++)fx.update(.1,null,0,1,false)
  assert.ok(!fx.root.visible)
  release(fx)
})

test('Пул, UV и количество пакетов не растут при долгом горении; сокращение движения оставляет только спокойное пламя',()=>{
  const data=weatherMap()
  let disposed=0
  data.addEventListener('dispose',()=>disposed++)
  const fx=createFlareFx(data)
  const trace=get(fx,'FlareTrace')
  const core=get(fx,'FlareCrown')
  const positions=trace.geometry.getAttribute('origin')
  assert.ok(positions.count<=288)
  for(let frame=0;frame<800;frame++)fx.update(1/24,tip,.95,.6,false)
  assert.equal(trace.geometry.getAttribute('origin'),positions)
  assert.ok([...positions.array].every(Number.isFinite))
  let calls=0
  fx.root.traverse(o=>{if(o.geometry)calls++})
  assert.ok(calls<=3)
  fx.update(1/60,tip,.95,.6,true)
  const t=core.material.uniforms.clock.value
  fx.update(.1,tip,.95,.6,true)
  assert.equal(core.material.uniforms.clock.value,t)
  assert.ok(core.visible && !trace.visible && !get(fx,'FlareSpatter').visible)
  fx.reset()
  assert.equal(fx.root.visible,false)
  fx.update(0,null,0,1,false)
  assert.equal(fx.root.visible,false)
  release(fx)
  assert.equal(disposed,0,'атлас сцены принадлежит миру')
  data.dispose()
})

test('У клубов разное движение по глубине и высоте, не зависящее от числа кадров',()=>{
  function sample(hz){
    const fx=createFlareFx()
    // Держим огонь на месте: глубину должен давать дым, а не движение руки.
    for(let i=0;i<hz;i++)fx.update(1/hz,tip,1,1,false)
    const trace=get(fx,'FlareTrace')
    const plumes=trace.geometry.getAttribute('eddy')
    assert.ok(plumes && plumes.count>=trace.geometry.instanceCount)
    const origin=trace.geometry.getAttribute('origin')
    const active=[]
    for(let i=0;i<plumes.count;i++)if(origin.getW(i)>=0 && origin.getW(i)<.98){
      active.push([plumes.getX(i),plumes.getY(i),plumes.getZ(i)])
    }
    assert.ok(active.length>=23)
    for(const axis of [0,1,2]){
      const coords=active.map(v=>v[axis])
      assert.ok(Math.max(...coords)-Math.min(...coords)>.12)
    }
    assert.ok(active.every(v=>v[0]<-.32 && v[2]<0))
    assert.ok(active.every(v=>v[1]>.22 && v[1]<.82))
    release(fx)
    return active
  }
  assert.deepEqual(sample(60),sample(24))
})
