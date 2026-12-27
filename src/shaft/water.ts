import { maxLights } from './darkGear.ts'
import {
  BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Matrix4, Mesh, PlaneGeometry,
  ShaderMaterial, UnsignedByteType, Vector4, type Material,
} from 'three'
import { poolSpills } from './layers/poolIntake'
import { outfallJets } from './layers/outfall'
import { dawnDamOutletSpacing, dawnDamSpills } from './layers/dawnDam'
import { Reflector } from 'three/addons/objects/Reflector.js'
import type { Weather } from './journey'
import { basinHeight, drain, drainCenter, smooth, routeAt, streamStart, waterfall, waterLevel } from './route'
import { curtainFragment, mirrorFragment, mirrorVertex, surfaceVertex, vortexFragment } from './waterShaders'
import { makePrecipitation, makeSpray, waterLens } from './waterEffects'

const lip = routeAt(drain).y + .09
const slopeRise=routeAt(streamStart).y-routeAt(drain).y
const sheet = { transparent: true, depthWrite: false, side: DoubleSide, forceSinglePass: true }

// Сечения поверхности сгущаются у оси воронки. Снаружи достаточно нескольких
// больших колец, горизонт прячется в тумане.
function bowlGeometry() {
  const sides = 80, rows = 46, radius = 20.92
  const geo = new PlaneGeometry(1, 1, sides, rows)
  const p = geo.attributes.position
  for (let j = 0; j <= rows; j++) {
    const r = j * radius / rows
    for (let i = 0; i <= sides; i++) {
      const theta = i * Math.PI * 2 / sides
      p.setXYZ(j * (sides + 1) + i, r * Math.cos(theta), basinHeight(r), r * Math.sin(theta) - drainCenter)
    }
  }
  return geo
}

export type Cascade = {
  x: number, y: number, z: number, dx: number, dz: number,
  width: number, reach: number, bottom: number, sprayCount?: number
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

type WetLighting = { arc:{value:Vector4}, flare:{value:Vector4}, lamps:{value:Vector4[]}, lampCount:{value:number} }

export function waterFeatures(_metal: Material, lighting?: WetLighting) {
  const wetAdapt={value:1}
  const root = new Group()
  const seconds = { value: 0 }, flash = { value: 0 }
  const wakes = Array.from({ length: 4 }, () => new Vector4(0, 0, -5, 0))
  const shaftBlack = { value: 0 }
  const flare = lighting?.flare ?? { value: new Vector4(0,0,0,0) }
  const lamps = lighting?.lamps ?? { value:Array.from({length:maxLights},()=>new Vector4()) }
  const lampCount = lighting?.lampCount ?? { value:0 }
  const arc=lighting?.arc ?? {value:new Vector4(0,0,0,0)}
  const common = { seconds, flash, wetAdapt, arc, wakes: { value: wakes }, shaftBlack, flare, lamps, lampCount }
  const weather = makePrecipitation(seconds)
  const lens = waterLens()
  const drainGroup = new Group()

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
  const flood = { value: 0 }
  Object.assign(mirrorMat.uniforms, common, { flood })
  Object.assign(mirrorMat, sheet)
  mirror.rotation.x = -Math.PI / 2
  mirror.renderOrder = 1
  const renderMirror = mirror.onBeforeRender
  const viewport=new Vector4()
  mirror.onBeforeRender = function (renderer, scene, camera, geometry, material, group) {
    if (shaftBlack.value || camera.position.y <= mirror.position.y + .03) return
    renderer.getCurrentViewport(viewport)
    const width = Math.min(544, Math.ceil(viewport.z * .48))
    const height = Math.min(448, Math.ceil(viewport.w * .48))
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

  function addFalls(flows: Cascade[]) {
    const scuppers=new Group()
    const mesh = new Mesh(cascadeGeometry(flows), new ShaderMaterial({
      ...sheet, uniforms: { ...common },
      vertexShader: surfaceVertex, fragmentShader: curtainFragment,
    }))
    mesh.renderOrder = 2
    const spray = makeSpray(flows, seconds, flash)
    // Fine droplets at a scupper, not an opaque bank of mist over the throat.
    spray.material.uniforms.scale.value = .16
    scuppers.add(mesh, spray)
    drainGroup.add(scuppers)
    return scuppers
  }
  const scuppers = addFalls(poolSpills)
  const outflow=new Group()
  outflow.name='dawn-outflow'
  const impact=makeSpray(dawnDamSpills,seconds,flash)
  outflow.add(outfallJets(seconds),impact)
  impact.material.uniforms.scale.value=1.38
  mirrorMat.uniforms.impactZ={value:-waterfall.impact}
  mirrorMat.uniforms.impactSpacing={value:dawnDamOutletSpacing}
  root.add(drainGroup, outflow, mirror, weather.root, lens.mesh)
  let cursor = 0
  return {
    root,
    ripple(x: number, z: number, landing: boolean) {
      wakes[cursor].set(x, z, seconds.value, landing ? 1.6 : 1)
      cursor = (cursor + 1) % wakes.length
    },
    update(t: number, height: number, reduced: boolean, w: Weather, cut: boolean) {
      const { s } = w
      wetAdapt.value = s<streamStart || s>625 ? 1 : .36*smooth(streamStart,streamStart+9,s)+.64*smooth(streamStart,drain+10,s)
      seconds.value = t
      // До кромки никакого света из самой воды: только светочи и гроза.
      shaftBlack.value = Number(s < streamStart && s > 348)
      flash.value = w.flash
      drainGroup.visible = s > streamStart-12 && s < 548
      basin.visible = s>=streamStart && s<540
      scuppers.visible = basin.visible
      outflow.visible=s>792 && s<=waterfall.lip+230
      impact.visible=!reduced
      flood.value = Number(drainGroup.visible)
      mirror.visible = (drainGroup.visible && s < drain + 9) ||
        (s > 795 && s < 1070 && w.depth < 19)
      if (drainGroup.visible) {
        mirror.rotation.x=-Math.PI/2-Math.atan2(slopeRise,drain-streamStart)
        mirror.scale.set(12, Math.hypot(drain-streamStart,slopeRise), 1)
        mirror.position.set(0, lip+slopeRise*.5, -(streamStart + drain) / 2)
      } else {
        mirror.rotation.x=-Math.PI/2
        mirror.scale.set(1450, 1460, 1)
        mirror.position.set(0, waterLevel, -970)
      }
      if (cut || reduced) for (const wake of wakes) wake.w = 0
      weather.update(height, reduced, w)
      lens.update(t, w, cut, reduced)
      if (shaftBlack.value) lens.mesh.visible = false
    },
    dispose() {
      target.dispose()
      lens.dispose()
    },
  }
}
