import {
  DoubleSide, CanvasTexture, ImageLoader, Vector2, Texture, MeshBasicMaterial, NearestMipmapLinearFilter, RepeatWrapping, SRGBColorSpace,
} from 'three'
import { applyPS1Material, applyPS1TextureFiltering, lightingUniforms } from '@/components/Scene/ps1'
import { displayName } from '../profile'

import { fadedCopy } from './printAtlas'
import { treeSurface } from './layers/treeSurface'
import { bookCover } from './layers/bookCover'
import { garagePrints } from './layers/garagePrints'
import { lanternSurface } from './layers/lanternMetal'
import { randomSequence } from './random'
import { station04 } from './station04'
import { shaftConcretePixels } from './shaftConcrete'
import { applyMonitorPower } from './cabin/electronics'
import { applyDawnDamMist } from './layers/dawnDamMist'
import porcelainUrl from './layers/porcelain.jpg?inline'
import engineerUrl from './layers/engineer-face.jpg?inline'
import { spidrwalkAtlas } from './layers/spidrwalkAtlas'
import { dollBreezeVertex } from './layers/dollBreeze'
import { dollMouthShader } from './layers/dollPorcelain'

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

export function yardMaterials(lighting: Lighting, atlas: Texture, paperAtlas: Texture,
  clockPortrait: HTMLImageElement | null, bookPortrait: HTMLImageElement | null) {
  const photos=material(lighting)
  photos.map=atlas
  const page=garagePrints(clockPortrait)
  bookCover(page,bookPortrait)
  const posters=material(lighting,page)
  posters.map!.generateMipmaps=true
  posters.map!.minFilter=NearestMipmapLinearFilter
  const paper=material(lighting)
  paper.map=paperAtlas
  fadedCopy(paper)
  return {photos,posters,paper}
}

// Отдельный слой монитора оставляем в игре, чтобы имя бралось из профиля.
function shiftDesktop() {
  const ctx=surface(448)
  ctx.canvas.height=256
  function rect(x:number,y:number,w:number,h:number,fill:string){
    ctx.fillStyle=fill
    ctx.fillRect(x,y,w,h)
  }
  function label(text:string,x:number,y:number,colour:string,size=18){
    ctx.fillStyle=colour
    ctx.font='bold '+size+'px monospace'
    ctx.fillText(text,x,y)
  }
  const white='#eff8ff',ink='#183554',chrome='#c5d2dd',blue='#1662bd'
  rect(0,0,448,256,'#1479d4')
  for(const [x,y] of [[15,19],[15,74],[15,129],[393,28],[393,83]]){
    rect(x,y,28,24,chrome)
    rect(x+3,y+3,22,14,ink)
    rect(x+5,y+5,18,10,blue)
    rect(x+5,y+25,18,3,white)
    rect(x-3,y+35,35,3,white)
  }
  rect(73,24,306,191,ink)
  rect(69,20,306,191,chrome)
  rect(73,24,298,31,blue)
  label(displayName,84,46,white,22)
  rect(344,28,22,22,chrome)
  label('×',349,45,ink)
  rect(76,62,292,140,white)
  for(const [i,title] of ['АРХИВ СМЕН','РЕЗЮМЕ'].entries()){
    const y=78+i*35
    rect(90,y,24,19,'#e3ac43')
    rect(90,y-4,10,4,'#e3ac43')
    if(i===1)rect(123,y-4,103,27,blue)
    label(title,129,y+17,i===1?white:ink,20)
  }
  rect(88,149,262,2,chrome)
  label('! НЕТ ПОДАЧИ ВОДЫ',90,182,'#954120',19)
  rect(0,231,448,25,chrome)
  rect(4,234,64,19,'#30736c')
  label('ПУСК',14,249,white,15)
  rect(75,235,150,17,'#9bafbf')
  return ctx
}

// Fine longitudinal striations beneath a worn enamel coat. The sides of
// each facet catch a much thinner highlight than the chipped patches.
function lanceEnamel(lighting: Lighting){
  const ctx=surface(128),rand=randomSequence(301)
  ctx.fillStyle='#efe1dc'
  ctx.fillRect(0,0,128,128)
  for(let i=0;i<680;i++){
    const x=rand()*128,y=rand()*128,h=rand()*38+2
    ctx.fillStyle=rand()<.66?'rgba(48,9,16,.12)':'rgba(255,255,255,.55)'
    ctx.fillRect(x,y,1,h)
    if(y+h>128)ctx.fillRect(x,y-128,1,h)
  }
  for(let i=0;i<95;i++){
    const x=rand()*128,y=rand()*128
    ctx.fillStyle='#883637'
    ctx.fillRect(x,y,1+rand()*2,rand()*5)
    ctx.fillStyle='#fff4db'
    ctx.fillRect(x,y-1,2,1)
  }
  const enamel=material(lighting,ctx,true)
  enamel.defines={LANCE_ENAMEL:1}
  return enamel
}

export async function loadPortraits(){
  const loader=new ImageLoader()
  const [engineer,porcelain]=await Promise.all([loader.loadAsync(engineerUrl),loader.loadAsync(porcelainUrl)])
  return {engineer,porcelain}
}
export type Portraits=Awaited<ReturnType<typeof loadPortraits>>

export function makeMaterials(portraits:Portraits) {
  const lighting = lightingUniforms()
  const footwear = surface(512)
  spidrwalkAtlas(footwear)
  const engineerShoes = material(lighting,footwear,true)
  engineerShoes.side = DoubleSide
  const engineerFace = material(lighting)
  engineerFace.map = new Texture(portraits.engineer)
  applyPS1TextureFiltering(engineerFace.map)
  engineerFace.map.colorSpace = SRGBColorSpace
  engineerFace.map.generateMipmaps = true
  engineerFace.map.minFilter = NearestMipmapLinearFilter
  const porcelain = material(lighting)
  const atlas = new Texture(portraits.porcelain)
  applyPS1TextureFiltering(atlas)
  atlas.colorSpace = SRGBColorSpace
  atlas.generateMipmaps = true
  atlas.minFilter = NearestMipmapLinearFilter
  porcelain.map = atlas
  porcelain.side = DoubleSide
  // Use the weave and the hair strands as monochrome relief. Vertex colours
  // set the dye per garment, leaving the painted face and lace intact.
  const porcelainBreeze={value:new Vector2()}
  const compilePorcelain = porcelain.onBeforeCompile
  porcelain.customProgramCacheKey = () => 'ps1-porcelain-hair-wind'
  porcelain.onBeforeCompile = (shader,renderer) => {
    compilePorcelain(shader,renderer)
    shader.uniforms.porcelainBreeze=porcelainBreeze
    shader.vertexShader=dollBreezeVertex(shader.vertexShader)
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>',`#include <common>\n${dollMouthShader}`)
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',`
      vec3 texel = texture2D(map,vMapUv).rgb;
      if(vMapUv.y>.5 && vMapUv.x>.5){
        float relief = vMapUv.x<.75 ? .064+texel.r*1.25 : .082+texel.r*1.4;
        texel = vec3(relief);
      }else if(vMapUv.x>.75){
        texel = vec3(.14+1.24*sqrt(texel.r));
      }
      texel *= dollMouthShade(vMapUv);
      diffuseColor.rgb *= texel;
    `)
  }
  const leaves = material(lighting,treeSurface(surface(512)))
  leaves.map!.generateMipmaps=true
  leaves.map!.minFilter=NearestMipmapLinearFilter
  leaves.side = DoubleSide
  const canvas = material(lighting)
  canvas.side = DoubleSide
  const screen = shiftDesktop()
  const shaftSurface=surface(256)
  const texels=shaftSurface.createImageData(256,256)
  texels.data.set(shaftConcretePixels())
  shaftSurface.putImageData(texels,0,0)
  const castConcrete = material(lighting, transferConcreteSurface(), true)
  const damConcrete = castConcrete.clone()
  applyPS1Material(damConcrete, { colorLevels: 46, shaft: true, lighting })
  applyDawnDamMist(damConcrete)
  const towers = castConcrete.clone()
  applyPS1Material(towers, { colorLevels: 46, shaft: true, lighting })
  applyDawnDamMist(towers,true)
  const damSteel = material(lighting)
  applyDawnDamMist(damSteel)
  const terminal=material(lighting,screen)
  applyMonitorPower(terminal,lighting.yardVoltage)
  return {
    lighting, leaves, canvas, porcelain, porcelainBreeze, engineerFace, engineerShoes, terminal, plain: material(lighting), stone: material(lighting, concreteSurface(), true),
    lance: lanceEnamel(lighting),
    lanternMetal: material(lighting,lanternSurface(surface(128)),true),
    shaftConcrete: material(lighting,shaftSurface,true),
    castConcrete, damConcrete, damSteel, towers,
    numbers: [station04, '02', '03'].map(n => stencil(lighting, n)),
  }
}
