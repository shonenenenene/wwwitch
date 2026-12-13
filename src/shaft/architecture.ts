import { Group, Mesh } from 'three'
import { Batch, type XYZ } from './batch'
import { dust, lights, makeSky } from './air'
import { makeMaterials, randomSequence } from './materials'
import { bridges, decks, fences, stations, supports } from './route'

const steel = 0x383630
const dark = 0x171815
const red = 0xe4471a
const lit = 0xff5322
const bone = 0xd3c7ac

export function buildShaft() {
  const root = new Group()
  const rand = randomSequence(545)
  const mats = makeMaterials()
  const stone = new Batch(), metal = new Batch()
  const paint = stations.map(() => new Batch())
  const bulbs: XYZ[] = []
  const block = stone.box.bind(stone)
  const box = metal.box.bind(metal)
  const beam = metal.beam.bind(metal)

  function bulb(x: number, y: number, z: number) {
    box(x, y, z, .13, .16, .13, lit)
    bulbs.push([x, y + .02, z + .08])
  }

  function cable(a: XYZ, b: XYZ, dip: number, radius: number) {
    let last = a
    for (let i = 1; i <= 24; i++) {
      const t = i / 24
      const next: XYZ = [
        a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - dip * 4 * t * (1 - t),
        a[2] + (b[2] - a[2]) * t,
      ]
      beam(last, next, radius, dark)
      last = next
    }
  }

  function mast(x: number, y: number, z: number, h: number) {
    box(x, y + h / 2, z, .16, h, .16, dark)
    box(x, y + h * .65, z, .56, .11, .38, steel)
    box(x, y + h * .68, z, .35, .38, .32, dark)
    bulb(x, y + h, z)
  }

  function viaduct(from: number, to: number, y: number, z: number, depth: number) {
    const x = (from + to) / 2, w = to - from
    block(x, y, z, w, depth * .34, depth, 0x62615b)
    box(x, y - depth * .76, z, w, depth * .12, depth * .8, dark)
    box(x, y + depth * .32, z, w, .1, depth * .94, steel)
    const n = Math.ceil(w / 3)
    for (let i = 0; i < n; i++) {
      const a = from + w * i / n, b = a + w / n
      box(a, y - depth * .25, z, .22, depth * 1.15, depth + .1, steel)
      beam([a, y - depth * .7, z + depth * .4], [b, y, z + depth * .4], .12, dark)
      if (i % 5 === 0) mast(a, y, z, depth * .7)
    }
  }

  // Дальнее кольцо башен и перекрытий закрывает горизонт при поворотах.
  for (let i = 0; i < 56; i++) {
    const angle = i * Math.PI * 2 / 56
    const radius = 73 + rand() * 76
    const x = Math.cos(angle) * radius, z = -36 + Math.sin(angle) * radius * 1.22
    const w = 9 + rand() * 19, h = 9 + rand() ** 2 * 86
    const top = Math.abs(x) < 24 && z < -80 ? Math.min(h, 19) : h
    block(x, top - 109, z, w, 218, 16, 0x615e56, 18)
    block(x - 2, top, z, w * .78, rand() * 7, 12, 0x403f3c)
    for (let j = 0; j < 5; j++) {
      const xx = x + w * (rand() - .5)
      box(xx, top - 35, z + 8, 1 + rand() * 2, 70 + rand() * 13, 1.4, steel)
      if (rand() < .6) mast(xx, top, z, rand() * 15 + 5)
    }
  }
  for (const z of [-127, -107, 39]) {
    viaduct(-64, 64, 6, z, 3.8)
    viaduct(-64, 64, -18, z + 4, 6)
  }

  function tower(side: number, edge: number, z: number, w: number, d: number, top: number, index = -1) {
    const x = (edge + w / 2) * side
    const face = z + d / 2
    const inner = edge * side
    block(x, top - 85, z, w, 170, d, 0x827f77, 12)
    block(x - side * .65, top - 41, z, w, 42, d * .86, 0x5d5a50)
    for (let i = 0; i < 7; i++) {
      const zz = z - d / 2 + i * d / 7
      const high = top - rand() * 6
      block(inner, high - 60, zz, 1.75, 120, .82, 0x65655e)
      if (i % 3 === 0) box(inner - side, high - 60, zz + .6, .32, 120, .38, dark)
    }
    for (let v = -58; v < top - 3; v += 9) {
      // Не перекрываем фасад с номером сектора.
      const bandWidth = index >= 0 && v > -8 && v < 18 ? w - 10 : w
      const cx = x + side * (w - bandWidth) / 2
      box(cx, v, face + .12, bandWidth, 1.05, .27, dark)
      block(cx, v - .65, face + .24, bandWidth, .21, 1.12, 0xa39e91)
      box(inner - side * .52, v - .25, z, 1.7, .69, d - 1, dark)
      for (let u = 0; u < bandWidth; u += 1.65) {
        const xx = cx - bandWidth / 2 + u
        box(xx, v, face + .41, .18, 1.22, .45, steel)
        if (rand() < .16) box(xx + .7, v, face + .27, 1, .2, .06, 0xf6b379)
      }
    }
    for (let u = 0; u < w; u += 3.5) {
      const xx = inner + side * u
      if (u < 1 || index < 0 || u >= 10) {
        block(xx, top - 62, face + .23, .95, 124, 1.48, 0x837f74)
        box(xx + .64, top - 62, face + .26, .21, 124, .41, dark)
      }
      if (rand() < .55) mast(xx, top, face - 2, rand() * 11 + 2)
    }
    block(x, top - 1.3, z, w + 1.8, 2.6, d + 2.2, 0x57534c)
    block(x - 1, top, z, w * .7, 4, .7 * d, 0x767265)
    if (index >= 0) {
      const sx = inner + side * 5.3
      const sign = paint[index]
      const f = face + .08
      sign.quad([sx - 3.5, 3, f], [sx + 3.5, 3, f], [sx + 3.5, 12, f], [sx - 3.5, 12, f], 0xede7d4)
      box(inner - side * .07, 6, face + 1.03, .86, 15, .12, red)
      box(inner - side * .07, 16, face + 1.03, .86, 3.6, .12, red)
      // Технические стояки по краю блока и ряды крепёжных хомутов.
      for (let k = 0; k < 4; k++) {
        const px = inner + side * (10.45 + k * .5)
        const width = k === 0 ? .54 : .31
        box(px, -5, face + 1.36, width, 54, width, k === 1 ? 0x86391e : steel)
        box(px, 22, face + .7, width, width, 1.6, steel)
      }
      for (let h = -29; h < 22; h += 3) box(inner + side * 11.2, h, face + .94, 2.45, .16, 1.64, dark)
      for (const y of [-7, 1, 15, 27]) {
        block(sx, y, face, 12.5, .76, 3.4, 0x655f57)
        box(sx, y + 1.2, face + 1.5, 12.5, .09, .09, steel)
        for (let j = -6; j <= 6; j++) box(sx + j, y + .76, face + 1.5, .07, .88, .07, dark)
        bulb(inner - side * .7, y + 1.38, face + 1.6)
      }
      mast(inner - side * .64, 15.4, face + .96, 5.2)
      mast(inner + side * 1.7, 15.4, face + .96, 3.1)
    }
  }

  tower(-1, 9, -5, 21, 18, 45)
  tower(-1, 17, -29, 21, 18, 25)
  tower(1, 7, -35, 29, 22, 38, 0)
  tower(-1, 9.5, -61, 28, 22, 40, 1)
  tower(1, 16, -61, 19, 12, 19)
  tower(1, 15, -87, 30, 22, 44, 2)
  tower(-1, 18, -91, 24, 16, 27)
  tower(1, 16, 17, 26, 15, 39)
  tower(-1, 10, 25, 30, 14, 25)
  for (const z of [-19, -46, -72, 14]) {
    viaduct(-24, 24, -12, z, 3)
    viaduct(-29, 31, -32, z - 6, 6)
  }
  viaduct(-23, 24, 11.5, -52, 2.5)
  viaduct(-26, 21, 10, -77, 4)
  viaduct(-34, 30, 14, 21, 4)
  // Свободно провисающие линии на разных планах.
  for (const [a, b, y, z, drop] of [
    [-21, 12, 18, -26, 6], [-20, 20, 12, -38, 5], [-12, 18, 15, -63, 9],
    [-24, 20, 20, -86, 7], [-21, 15, -1, -30, 9], [-15, 23, 15, 23, 7],
  ]) {
    for (let i = 0; i < 4; i++) {
      cable([a, y + i * .38, z + 5 + i * .18], [b, y - 2 + i * .25, z - i * .25], drop + rand() * 3, i ? .048 : .11)
    }
  }

  for (const { x, z, w, d } of decks) {
    block(x, -.64, z, w, 1.28, d, 0x847f73, 5)
    block(x, -49, z, w * .62, 96, d * .56, 0x696460)
    for (const side of [-1, 1]) {
      const edge = x + side * (w / 2 - .2)
      box(edge, .025, z, .21, .05, d, 0xbc8f52)
      for (let k = -d / 2; k < d / 2; k += .55) box(edge, .06, z + k, .22, .03, .21, dark)
      mast(edge, 0, z - d / 2, 2.2)
      for (let i = 0; i < 3; i++) box(edge - side * i * .41, -48, z, .25, 95, 1, steel)
    }
  }

  for (const { x, z, w, d } of supports) {
    block(x, -.56, z, w, 1.12, d, 0x9b9589, 3)
    block(x, -49, z, w * .6, 96, d * .63, 0x57524b)
    for (const side of [-1, 1]) {
      const end = z + side * (d / 2 - .18)
      box(x, .01, end, w, .02, .29, 0xd69537)
      for (let k = -2; k <= 2; k++) box(x + k * .5, .023, end, .23, .017, .29, dark)
    }
  }

  for (const { x, z, w, d } of bridges) {
    block(x, -.28, z, w, .56, d, 0x77756b, 4)
    for (const side of [-1, 1]) {
      box(x + side * (w / 2 - .34), .007, z, .12, .014, d, 0xd39b4e)
      box(x + side * (w / 2 - .16), .045, z, .26, .09, d, steel)
      box(x + side * .97, .009, z, .026, .018, d, dark)
    }
    for (let i = -d / 2; i < d / 2; i += 2) {
      box(x, .013, z + i, w - .6, .024, .044, steel)
      for (const s of [-1, 1]) {
        box(x + s * 1.57, .025, z + i + .5, .086, .05, .086, dark)
        if ((i + d / 2) % 8 === 4) {
          const a = x + s * .43
          const points: [XYZ, XYZ, XYZ, XYZ] = [
            [a, .022, z + i + .44], [x, .022, z + i + .18], [x, .022, z + i - .05], [a, .022, z + i + .21],
          ]
          if (s > 0) points.reverse()
          metal.quad(...points, bone)
        }
      }
    }
  }

  for (const { x, z, d } of fences) {
    for (const h of [1.01, .5, -.8]) box(x, h, z, .075, .082, d, h === 1.01 ? 0xb28b58 : steel)
    for (let k = -d / 2; k <= d / 2; k += 2) {
      box(x, .16, z + k, .105, 1.79, .13, steel)
      box(x, .17, z + k, .17, .36, .22, dark)
      if ((k + d / 2) % 8 === 0 || k === d / 2) {
        box(x, .7, z + k, .18, 1.4, .19, dark)
        box(x, 1.11, z + k, .2, .16, .22, red)
        bulb(x, 1.49, z + k)
      }
      if (k < d / 2) beam([x, -.76, z + k], [x, 0, z + k + 2], .095, dark)
    }
  }

  stations.forEach(({ x, z }, i) => {
    block(x, .16, z, 1.62, .32, 1.26, 0x88857d, 2)
    box(x, 1.25, z, 1.22, 2.1, .88, dark)
    box(x, 1.42, z, 1.28, 1.35, .92, red)
    for (const s of [-1, 1]) {
      box(x, 1.47, z + s * .47, 1.15, 1.1, .06, dark)
      box(x, 1.5, z + s * .512, 1, .88, .02, 0xff5017)
      const l = x - .42 * s, r = x + .42 * s, f = z + s * .55
      paint[i].quad([l, 1.09, f], [r, 1.09, f], [r, 1.9, f], [l, 1.9, f], dark)
      box(x, .83, z + s * .5, 1.25, .1, .22, steel)
    }
    for (let k = 0; k < 4; k++) box(x, .4 + k * .08, z + .46, .92, .042, .06, steel)
    box(x, 2.29, z, 1.38, .14, 1.12, steel)
    mast(x - .42, 2.32, z, 1.15)
    box(x, 2.15, z + .465, 1, .067, .055, lit)
  })

  stone.attach(root, mats.stone)
  metal.attach(root, mats.plain)
  paint.forEach((batch, i) => batch.attach(root, mats.numbers[i]))
  const sky = makeSky(), motes = dust(), beacons = lights(bulbs)
  root.add(sky, beacons, motes)
  return {
    root,
    update(time: number, height: number, reduced: boolean) {
      motes.visible = !reduced
      motes.material.uniforms.time.value = time
      beacons.material.uniforms.height.value = height
    },
    dispose() {
      root.traverse(obj => {
        if (obj instanceof Mesh) obj.geometry.dispose()
      })
      for (const m of [mats.plain, mats.stone, ...mats.numbers]) {
        m.map?.dispose()
        m.dispose()
      }
      motes.geometry.dispose()
      beacons.geometry.dispose()
      for (const obj of [motes, beacons, sky]) obj.material.dispose()
    },
  }
}
