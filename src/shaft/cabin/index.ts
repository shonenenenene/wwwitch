import {
  CanvasTexture, PlaneGeometry, DoubleSide, FrontSide, Mesh, MeshBasicMaterial, NearestMipmapLinearFilter,
  ImageLoader, SRGBColorSpace, Texture, type BufferGeometry,
} from 'three'
import { applyPS1TextureFiltering, type lightingUniforms } from '@/components/Scene/ps1'
import { applyCabinGrade } from './grade'
import { furniture } from '../home'
import { fadedCopy } from '../printAtlas'
import { printGeometry } from './prints'
import type { Batch } from '../batch'
import { loadModel } from '../loadModel'
import cabinUrl from './cabin.glb?url'
import atlasUrl from './surfaces.webp?inline'
import paperUrl from '../papers.webp?url'

type Lighting = ReturnType<typeof lightingUniforms>

function finish(map: Texture, lighting: Lighting, paper = false) {
  applyPS1TextureFiltering(map)
  map.colorSpace = SRGBColorSpace
  map.generateMipmaps = true
  map.minFilter = NearestMipmapLinearFilter
  const material = new MeshBasicMaterial({
    map, color: paper ? 0xdfddce : 0xffffff,
    vertexColors: !paper, side: paper ? FrontSide : DoubleSide, toneMapped: false,
  })
  applyCabinGrade(material,lighting)
  return material
}

// Оба атласа используются и в комнате, и во дворе.
export async function loadCabinAtlas() {
  const [surfaces,paper]=await Promise.all([
    new ImageLoader().loadAsync(atlasUrl),
    new ImageLoader().loadAsync(paperUrl),
  ])
  return {surfaces,paper}
}

export type CabinAtlas=Awaited<ReturnType<typeof loadCabinAtlas>>

export async function loadCabinModel(): Promise<BufferGeometry> {
  const scene = await loadModel(cabinUrl)
  const mesh = scene.getObjectByName('interior')
  if (!(mesh instanceof Mesh)) throw new Error('В модели вагончика нет интерьера')
  return mesh.geometry
}

// Сменная табличка под строкой «Схема-макет ПС 110». Исходная схема остаётся
// в атласе стен, без растрового эффекта листовок и без повторного сжатия.
function substationLabel(lighting:Lighting){
  const canvas=document.createElement('canvas')
  canvas.width=384
  canvas.height=32
  const ctx=canvas.getContext('2d')!
  ctx.fillStyle='#849076'
  ctx.fillRect(0,0,384,32)
  ctx.fillStyle='#cdd2bb'
  ctx.fillRect(1,1,382,29)
  ctx.fillStyle='#2d392e'
  ctx.textAlign='center'
  ctx.font='bold 24px monospace'
  ctx.letterSpacing='2px'
  ctx.fillText('СЕКТОР № 19 «ЧИСТЫЙ»',192,24)
  for(const x of [9,375])ctx.fillRect(x-2,14,4,4)
  const plate=new Mesh(new PlaneGeometry(.966,.081),finish(new CanvasTexture(canvas),lighting,true))
  plate.rotation.y=Math.PI
  plate.position.set(furniture.bench[0],2.441,1.257)
  return plate
}

export function trailer(screen: Batch, lighting: Lighting, image: HTMLImageElement, geometry: BufferGeometry, paper: Texture) {
  screen.quad([-3.08,1.06,-1.75],[-2.296,1.06,-1.75],
    [-2.296,1.508,-1.75],[-3.08,1.508,-1.75],0xe9e9d8)
  const prints = new Mesh(printGeometry(),finish(paper,lighting,true))
  const room = new Mesh(geometry,finish(new Texture(image),lighting))
  fadedCopy(prints.material)
  room.add(prints,substationLabel(lighting))
  return room
}
