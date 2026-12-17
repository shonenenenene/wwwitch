import test from 'node:test'
import assert from 'node:assert/strict'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, ShaderLib, Vector3 } from 'three'
import { applyCabinGrade } from '../src/shaft/cabin/grade.ts'
import { lightingUniforms } from '../src/components/Scene/ps1.ts'
import { cabinGeometry } from './cabin-fixture.mjs'
import { furniture } from '../src/shaft/home.ts'
import { labelGeometry, tea, coffee, sachet } from '../src/shaft/cabin/labels.ts'
import { paper } from '../src/shaft/printAtlas.ts'
import { deskPhoto, printGeometry, prints } from '../src/shaft/cabin/prints.ts'

test('Вагончик использует туман двора поверх статического света, до квантования цвета', () => {
  const material = new MeshBasicMaterial()
  const climate = lightingUniforms()
  applyCabinGrade(material,climate)
  const shader = { ...ShaderLib.basic, uniforms: {} }
  material.onBeforeCompile(shader)
  assert.equal(shader.uniforms.climate,climate.climate)
  assert.equal(shader.uniforms.seconds,climate.seconds)
  assert.match(shader.vertexShader, /modelMatrix \* vec4\(transformed/)
  const f = shader.fragmentShader
  assert.match(f, /gardenDensity\(vCabinWorld/)
  assert.ok(f.indexOf('gardenDensity(vCabinWorld') < f.indexOf('floor(gl_FragColor.rgb'))
  climate.overcast.value.dispose()
  material.dispose()
})

test('Постер с синтезатором перенесён к двери, фотография стоит у папок и термоса', () => {
  const cards = new Mesh(printGeometry(), new MeshBasicMaterial())
  const fit = new Mesh(cabinGeometry, new MeshBasicMaterial({ side: DoubleSide }))
  try {
    assert.deepEqual(prints.map(p => p.rect),[paper.tekken,paper.synth])
    assert.equal(prints[1].x,1.007)
    assert.equal(deskPhoto.rect,paper.embrace)
    const [u,v]=furniture.endTable
    assert.ok(deskPhoto.z>v+.2 && Math.hypot(deskPhoto.x-u,deskPhoto.z-v)<.35)
    assert.ok(deskPhoto.y<1 && deskPhoto.y-deskPhoto.height/2>.812)
    assert.ok(Math.abs(prints[0].x+1.57)<.08 && prints[0].y>1.75)
    assert.ok(cards.geometry.attributes.uv.array.every(v => v >= 0 && v <= 1))
    for (const {x,y,z,rect,width,height} of [...prints,deskPhoto]) {
      const eye = new Vector3(x*.79,1.64,0)
      const ray = new Raycaster(eye,new Vector3(x,y,z).sub(eye).normalize())
      const paper = ray.intersectObject(cards)[0]
      const board = ray.intersectObject(fit)[0]
      assert.ok(paper && board && board.distance > paper.distance)
      assert.ok(board.distance - paper.distance < .016)
      const [l,t,r,b]=rect
      assert.ok(Math.abs(width/height-(r-l)/(b-t))<.005)
      assert.ok(Math.abs(paper.uv.x*1024-(l+r)/2)<.01)
      assert.ok(Math.abs((1-paper.uv.y)*1024-(t+b)/2)<.01)
    }
    const exit = new Raycaster(new Vector3(0,1.7,0), new Vector3(0,0,-1))
    assert.equal(exit.intersectObject(cards).length,0)
  } finally {
    for (const mesh of [cards,fit]) {
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }
})

test('На столе у кружки видны пачка чая, пакетик и металлическая банка; провод не пересекает окно', () => {
  const mesh = new Mesh(cabinGeometry,new MeshBasicMaterial({side:DoubleSide}))
  const labels = new Mesh(labelGeometry(),new MeshBasicMaterial())
  try {
    const [tx,tz,w]=furniture.dining
    for (const p of [tea,coffee,sachet]) {
      assert.ok(Math.hypot(p.x-tx,p.z-tz)<w*.4)
      const down=new Raycaster(new Vector3(p.x,1.3,p.z),new Vector3(0,-1,0))
      assert.ok(Math.abs(down.intersectObject(mesh)[0].point.y-(.847+p.h))<.002)
      const dir=p===sachet ? new Vector3(0,-1,0) : new Vector3(-Math.sin(p.yaw),0,-Math.cos(p.yaw))
      const origin=new Vector3(p.x,.847+p.h*.5,p.z).addScaledVector(dir,-.12)
      const ray=new Raycaster(origin,dir)
      const [ink]=ray.intersectObject(labels), [body]=ray.intersectObject(mesh)
      assert.ok(ink && body && body.distance>ink.distance && body.distance-ink.distance<.004)
      assert.ok(ink.uv.x>0 && ink.uv.x<1 && ink.uv.y>0 && ink.uv.y<1)
    }
    const cable=new Raycaster(new Vector3(4,1.362,.281),new Vector3(1,0,0),0,.37)
    assert.equal(cable.intersectObject(mesh).length,0)
  } finally {
    labels.geometry.dispose()
    labels.material.dispose()
    mesh.material.dispose()
  }
})
