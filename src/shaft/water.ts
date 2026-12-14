import {
  BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Matrix4, Mesh, PlaneGeometry,
  ShaderMaterial, UnsignedByteType, Vector2, Vector4,
} from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import type { Weather } from './journey'
import { basinHeight, drain, drainCenter, pondLevel, routeAt, spring, streamStart, waterLevel } from './route'
import { curtainFragment, mirrorFragment, mirrorVertex, surfaceVertex, vortexFragment } from './waterShaders'
import { makePrecipitation, makeSpray, waterLens } from './waterEffects'

const impact = new Vector2(spring.x, spring.z + .76 + spring.reach)
const lip = routeAt(drain).y + .042
const sheet = { transparent: true, depthWrite: false, side: DoubleSide, forceSinglePass: true }

// Сечения поверхности сгущаются у оси воронки. Снаружи достаточно нескольких
// больших колец, горизонт прячется в тумане.
function bowlGeometry() {
  const geo = new PlaneGeometry(1, 1, 128, 77)
  const p = geo.attributes.position
  for (let j = 0; j <= 77; j++) {
    const r = j <= 72 ? j * .4 : 28.8 + (j - 72) * 22
    for (let i = 0; i <= 128; i++) {
      const theta = i * Math.PI / 64
      p.setXYZ(j * 129 + i, r * Math.cos(theta), basinHeight(r), r * Math.sin(theta) - drainCenter)
    }
  }
  return geo
}

export type Cascade = {
  x: number, y: number, z: number, dx: number, dz: number,
  width: number, reach: number, bottom: number
}

function cascadeGeometry(flows: Cascade[]) {
  const vertices: number[] = [], uvs: number[] = [], indices: number[] = []
  for (const { x, y, z, width, reach, bottom, dx, dz } of flows) {
    for (let j = 0; j <= 16; j++) {
      const t = j / 16
      const u = x + dx * t * reach, v = z + dz * t * reach
      const h = y + (bottom - y) * t * t
      const half = width * (.5 + .08 * t * t)
      const base = vertices.length / 3
      vertices.push(u - dz * half, h, v + dx * half, u + dz * half, h, v - dx * half)
      uvs.push(0, 1 - t, 1, 1 - t)
      if (j) indices.push(base-2, base-1, base, base-1, base+1, base)
    }
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geo.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  return geo
}

export function waterFeatures() {
  const root = new Group()
  const seconds = { value: 0 }, flash = { value: 0 }
  const wakes = Array.from({ length: 4 }, () => new Vector4(0, 0, -5, 0))
  const common = { seconds, flash, wakes: { value: wakes } }
  const weather = makePrecipitation(seconds)
  const lens = waterLens()
  const drainGroup = new Group(), courtyard = new Group()

  // Один буфер на все три плоских участка. Обновляем его только там,
  // где поверхность в поле зрения. Под водой рисуем нижнюю грань без отражения.
  const mirror = new Reflector(new PlaneGeometry(1, 1), {
    textureWidth: 480, textureHeight: 320, clipBias: .002, multisample: 0,
    shader: {
      uniforms: { tDiffuse: { value: null }, textureMatrix: { value: new Matrix4() }, color: { value: null } },
      vertexShader: mirrorVertex, fragmentShader: mirrorFragment,
    },
  })
  const target = mirror.getRenderTarget()
  target.texture.type = UnsignedByteType
  const mirrorMat = mirror.material as ShaderMaterial
  const garden = { value: 1 }, flood = { value: 0 }
  Object.assign(mirrorMat.uniforms, common, { garden, flood, spring: { value: impact } })
  Object.assign(mirrorMat, sheet)
  mirror.rotation.x = -Math.PI / 2
  mirror.renderOrder = 1
  const renderMirror = mirror.onBeforeRender
  mirror.onBeforeRender = function (renderer, scene, camera, geometry, material, group) {
    if (camera.position.y <= mirror.position.y + .03) return
    const width = Math.min(544, Math.ceil(renderer.domElement.width * .48))
    const height = Math.min(448, Math.ceil(renderer.domElement.height * .48))
    target.setSize(width, height)
    const wasVisible = lens.mesh.visible
    lens.mesh.visible = false
    try {
      renderMirror.call(mirror, renderer, scene, camera, geometry, material, group)
    } finally {
      lens.mesh.visible = wasVisible
    }
  }

  const basin = new Mesh(bowlGeometry(), new ShaderMaterial({
    ...sheet, uniforms: { ...common, drainZ: { value: -drainCenter } },
    vertexShader: surfaceVertex, fragmentShader: vortexFragment,
  }))
  basin.renderOrder = 1
  drainGroup.add(basin)

  function addFalls(parent: Group, flows: Cascade[], small: boolean) {
    const mesh = new Mesh(cascadeGeometry(flows), new ShaderMaterial({
      ...sheet, uniforms: { ...common, small: { value: Number(small) } },
      vertexShader: surfaceVertex, fragmentShader: curtainFragment,
    }))
    mesh.renderOrder = 2
    parent.add(mesh, makeSpray(flows, small, seconds, flash))
  }
  const falls: Cascade[] = []
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      falls.push({
        x: side * (13 + i * 5), y: 10 + i * 7, z: -482 - i * 18,
        width: 12 + i % 2, reach: 4 + i * .7, dx: -side, dz: 0, bottom: waterLevel - 1,
      })
    }
    falls.push({ x: side * 17, y: 29, z: -552, width: 18, reach: 10, dx: 0, dz: 1, bottom: waterLevel - 1 })
  }
  falls.push({ x: 0, y: lip, z: -drain, width: 12, reach: 7, dx: 0, dz: -1, bottom: waterLevel - 1 })
  addFalls(drainGroup, falls, false)
  addFalls(courtyard, [{
    x: spring.x, y: spring.lip, z: spring.z + .76, width: 1.22, reach: spring.reach, dx: 0, dz: 1, bottom: pondLevel - .05,
  }], true)
  root.add(courtyard, drainGroup, mirror, weather.root, lens.mesh)
  let cursor = 0
  return {
    root,
    ripple(x: number, z: number, landing: boolean) {
      wakes[cursor].set(x, z, seconds.value, landing ? 1.6 : 1)
      cursor = (cursor + 1) % wakes.length
    },
    update(t: number, height: number, reduced: boolean, w: Weather, cut: boolean) {
      const { s } = w
      seconds.value = t
      flash.value = w.flash
      courtyard.visible = w.garden > 0
      drainGroup.visible = s > 348 && s < 625
      garden.value = Number(courtyard.visible)
      flood.value = Number(drainGroup.visible)
      mirror.visible = courtyard.visible || (drainGroup.visible && s < drain + 9) ||
        (s > 817 && s < 1070 && w.depth < 19)
      if (courtyard.visible) {
        mirror.scale.set(15, 13.5, 1)
        mirror.position.set(0, pondLevel, -5.25)
      } else if (drainGroup.visible) {
        mirror.scale.set(12, drain - streamStart, 1)
        mirror.position.set(0, lip, -(streamStart + drain) / 2)
      } else {
        mirror.scale.set(252, 280, 1)
        mirror.position.set(0, waterLevel, -879)
      }
      if (cut || reduced) for (const wake of wakes) wake.w = 0
      weather.update(height, reduced, w)
      lens.update(t, w, cut, reduced)
    },
    dispose() {
      target.dispose()
      lens.dispose()
    },
  }
}
