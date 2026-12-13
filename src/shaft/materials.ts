import {
  CanvasTexture, MeshBasicMaterial, NearestMipmapLinearFilter, RepeatWrapping, SRGBColorSpace,
} from 'three'
import { applyPS1Material, applyPS1TextureFiltering } from '@/components/Scene/ps1'

export function randomSequence(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function surface(size: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  return canvas.getContext('2d')!
}

function material(ctx?: CanvasRenderingContext2D, masonry = false) {
  const map = ctx ? new CanvasTexture(ctx.canvas) : null
  if (map) {
    applyPS1TextureFiltering(map)
    map.colorSpace = SRGBColorSpace
    if (masonry) {
      map.wrapS = map.wrapT = RepeatWrapping
      map.generateMipmaps = true
      map.minFilter = NearestMipmapLinearFilter
    }
  }
  const mat = new MeshBasicMaterial({ vertexColors: true, map, alphaTest: ctx && !masonry ? .5 : 0, toneMapped: false })
  applyPS1Material(mat, { grid: 810, colorLevels: 46, affine: masonry ? .065 : 0, shaft: true })
  return mat
}

// Несколько масштабов пятен, стыки плит, следы от опалубки и стока воды.
function concrete() {
  const rand = randomSequence(8732)
  const c = surface(512)
  c.fillStyle = '#ddd'
  c.fillRect(0, 0, 512, 512)
  for (const [w, h, opacity] of [[8, 8, .26], [35, 18, .24], [170, 6, .24], [108, 108, .18], [512, 512, .28]]) {
    const layer = surface(512)
    const data = layer.createImageData(w, h)
    for (let i = 0; i < data.data.length; i += 4) {
      const col = rand() * 255
      data.data.set([col, col, col, 255], i)
    }
    layer.putImageData(data, 0, 0)
    c.globalAlpha = opacity
    c.drawImage(layer.canvas, 0, 0, w, h, 0, 0, 512, 512)
  }
  c.globalAlpha = 1
  for (let i = 0; i < 500; i++) {
    c.fillStyle = 'rgba(25,20,16,' + rand() * .24 + ')'
    c.fillRect(rand() * 512, (i % 5) * 128, rand() * 3, 5 + rand() ** 3 * 150)
  }
  for (let y = 0; y < 512; y += 128) {
    for (let x = 0; x < 512; x += 256) {
      c.fillStyle = 'rgba(50,40,30,' + rand() * .2 + ')'
      c.fillRect(x, y, 256, 128)
      c.fillStyle = '#4c4a46'
      c.fillRect(x, y, 256, 2)
      c.fillRect(x, y, 2, 128)
      c.fillStyle = '#b0aaa3'
      c.fillRect(x, y + 2, 256, 1)
      for (let k = 18; k < 256; k += 55) {
        c.fillStyle = '#494945'
        c.fillRect(x + k, y + 14, 3, 3)
        c.fillRect(x + k, y + 110, 3, 3)
      }
    }
  }
  return material(c, true)
}

function stencil(number: string) {
  const ctx = surface(512)
  const rand = randomSequence(105)
  ctx.fillStyle = 'white'
  ctx.font = '900 460px Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(number, 256, 418, 508)
  ctx.clearRect(0, 226, 512, 5)
  ctx.fillRect(18, 464, 476, 7)
  ctx.fillRect(18, 31, 98, 12)
  for (let i = 0; i < 17; i++) ctx.fillRect(342 + i * 9, 31, 4, 12)
  for (let k = 0; k < 7000; k++) ctx.clearRect(rand() * 512, rand() * 512, rand() * 4, rand() ** 2 * 13)
  return material(ctx)
}

export function makeMaterials() {
  return { plain: material(), stone: concrete(), numbers: ['01', '02', '03'].map(stencil) }
}
