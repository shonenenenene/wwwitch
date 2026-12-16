import test from 'node:test'
import assert from 'node:assert/strict'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, ShaderLib, Vector3 } from 'three'
import { applyCabinGrade } from '../src/shaft/cabin/grade.ts'
import { lightingUniforms } from '../src/components/Scene/ps1.ts'
import { cabinGeometry } from './cabin-fixture.mjs'
import { paper } from '../src/shaft/printAtlas.ts'
import { printGeometry, prints } from '../src/shaft/cabin/prints.ts'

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

test('Три постера обращены в комнату, закреплены на стенах и не перекрывают дверь', () => {
  const cards = new Mesh(printGeometry(), new MeshBasicMaterial())
  const fit = new Mesh(cabinGeometry, new MeshBasicMaterial({ side: DoubleSide }))
  try {
    assert.deepEqual(prints.map(p => p.rect),[paper.tekken,paper.synth,paper.embrace])
    assert.ok(Math.abs(prints[0].x+1.57)<.08 && prints[0].y>1.75)
    assert.ok(cards.geometry.attributes.uv.array.every(v => v >= 0 && v <= 1))
    for (const {x,y,z,rect,width,height} of prints) {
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
