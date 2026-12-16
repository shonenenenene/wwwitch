import {
  DoubleSide, FrontSide, Mesh, MeshBasicMaterial, NearestMipmapLinearFilter,
  ImageLoader, SRGBColorSpace, Texture, type BufferGeometry,
} from 'three'
import { applyPS1TextureFiltering, type lightingUniforms } from '@/components/Scene/ps1'
import { applyCabinGrade } from './grade'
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

export function trailer(screen: Batch, lighting: Lighting, image: HTMLImageElement, geometry: BufferGeometry, paper: Texture) {
  screen.quad([-3.08,1.06,-1.75],[-2.296,1.06,-1.75],
    [-2.296,1.508,-1.75],[-3.08,1.508,-1.75],0xe9e9d8)
  const prints = new Mesh(printGeometry(),finish(paper,lighting,true))
  const room = new Mesh(geometry,finish(new Texture(image),lighting))
  room.add(prints)
  return room
}
