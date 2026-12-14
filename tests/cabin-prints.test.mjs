import test from 'node:test'
import assert from 'node:assert/strict'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, ShaderLib, Vector3 } from 'three'
import { applyCabinGrade } from '../src/shaft/cabin/grade.ts'
import { lightingUniforms } from '../src/components/Scene/ps1.ts'
import { CabinMesh } from '../src/shaft/cabin/model.ts'
import { shell } from '../src/shaft/cabin/shell.ts'
import { kitchen } from '../src/shaft/cabin/kitchen.ts'
import { quarters } from '../src/shaft/cabin/quarters.ts'
import { printGeometry, prints } from '../src/shaft/cabin/prints.ts'
import { Batch } from '../src/shaft/batch.ts'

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

test('Плакаты видны со стороны комнаты, не висят в окнах и не перекрывают проход', () => {
  const cabin = new CabinMesh()
  shell(cabin)
  kitchen(cabin)
  quarters(cabin, new Batch())
  const cards = new Mesh(printGeometry(cabin), new MeshBasicMaterial())
  const fit = new Mesh(cabin.geometry(), new MeshBasicMaterial({ side: DoubleSide }))
  try {
    assert.deepEqual(prints.map(p => p.title), ['React', 'Next.js', 'NestJS'])
    assert.ok(cards.geometry.attributes.uv.array.every(v => v >= 0 && v <= 1))
    for (const {x,y,z} of prints) {
      const eye = new Vector3(z < 0 ? 0 : -1.7,1.7,0)
      const ray = new Raycaster(eye,new Vector3(x,y,z).sub(eye).normalize())
      const paper = ray.intersectObject(cards)[0]
      const board = ray.intersectObject(fit)[0]
      assert.ok(paper && board && board.distance > paper.distance)
      assert.ok(board.distance - paper.distance < .016)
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
