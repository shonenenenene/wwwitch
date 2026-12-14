import {
  DoubleSide, CanvasTexture, type Texture, MeshBasicMaterial, NearestMipmapLinearFilter, RepeatWrapping, SRGBColorSpace,
} from 'three'
import { applyPS1Material, applyPS1TextureFiltering, lightingUniforms } from '@/components/Scene/ps1'
import { displayName } from '../profile'

import { garagePrints } from './layers/garagePrints'
import { randomSequence } from './random'

function surface(size: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  return canvas.getContext('2d')!
}

type Lighting = ReturnType<typeof lightingUniforms>

function material(lighting: Lighting, ctx?: CanvasRenderingContext2D, masonry = false) {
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
  applyPS1Material(mat, { colorLevels: 46, shaft: true, lighting })
  return mat
}

// Несколько масштабов пятен, стыки плит, следы от опалубки и стока воды.
export function concreteSurface() {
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
  return c
}

// Cast in timber forms: shallow horizontal joints, tie holes and runoff.
function transferConcreteSurface() {
  const size = 256
  const c = surface(size)
  const random = randomSequence(50831)
  c.fillStyle = '#d1d1cb'
  c.fillRect(0,0,size,size)
  const grain = c.getImageData(0,0,size,size)
  for (let i=0; i<grain.data.length; i+=4) {
    const n = Math.round((random()-.5)*25)
    for (let k=0;k<3;k++) grain.data[i+k] += n
  }
  c.putImageData(grain,0,0)
  for (let row=0;row<8;row++) {
    const y=row*32
    c.fillStyle = 'rgba(77,81,73,'+(.037+random()*.12)+')'
    c.fillRect(0,y,size,32)
    c.fillStyle = 'rgba(54,58,51,.24)'
    c.fillRect(0,y,size,1)
    c.fillStyle = 'rgba(248,246,236,.18)'
    c.fillRect(0,y+1,size,1)
    for (let j=0;j<12;j++){
      c.fillStyle = random()>.5 ? 'rgba(69,73,65,.09)' : 'rgba(250,248,241,.12)'
      c.fillRect(random()*50,y+2+random()*27,130+random()*126,1)
    }
    if(row%2) continue
    for (let x=22;x<256;x+=64){
      c.fillStyle = 'rgba(61,62,54,.36)'
      c.fillRect(x,y+12,3,3)
      const length = 17+random()*37
      const stain = c.createLinearGradient(x,y+15,x,y+15+length)
      stain.addColorStop(0,'rgba(73,72,56,.15)')
      stain.addColorStop(1,'rgba(73,72,56,0)')
      c.fillStyle = stain
      c.fillRect(x-1,y+15,4,length)
      if(y+15+length>size) c.fillRect(x-1,y+15-size,4,length)
    }
  }
  return c
}

function stencil(lighting: Lighting, number: string) {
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
  return material(lighting, ctx)
}

export function yardMaterials(lighting: Lighting, atlas: Texture) {
  const photos=material(lighting)
  photos.map=atlas
  const posters=material(lighting,garagePrints())
  posters.map!.generateMipmaps=true
  posters.map!.minFilter=NearestMipmapLinearFilter
  return {photos,posters}
}

export function makeMaterials() {
  const lighting = lightingUniforms()
  const leaves = material(lighting)
  leaves.side = DoubleSide
  const screen = surface(256)
  screen.fillStyle = '#1755a1'
  screen.fillRect(0,0,256,256)
  screen.fillStyle = '#e4f2ff'
  screen.scale(1,1.65)
  screen.font = 'bold 16px monospace'
  screen.fillText(`${displayName}  /  00`, 16, 29)
  screen.fillRect(16, 39, 224, 2)
  screen.fillText('> АРХИВ СМЕН', 16, 74)
  screen.fillText('  РЕЗЮМЕ', 16, 97)
  screen.fillStyle = '#ffda8b'
  screen.fillText('! НЕТ ПОДАЧИ ВОДЫ', 16, 137)
  return {
    lighting, leaves, terminal: material(lighting, screen), plain: material(lighting), stone: material(lighting, concreteSurface(), true),
    castConcrete: material(lighting, transferConcreteSurface(), true),
    numbers: ['01', '02', '03'].map(n => stencil(lighting, n)),
  }
}
