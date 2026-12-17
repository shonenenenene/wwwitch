import {
  CanvasTexture, DoubleSide, FrontSide, Mesh, MeshBasicMaterial, NearestMipmapLinearFilter,
  ImageLoader, SRGBColorSpace, Texture, type BufferGeometry,
} from 'three'
import { applyPS1TextureFiltering, type lightingUniforms } from '@/components/Scene/ps1'
import { applyCabinGrade } from './grade'
import { labelCanvas, labelGeometry } from './labels'
import { cabinSurfaces } from './finishes'
import { desktopGlass } from './electronics'
import { crushedPaperAtlas, fadedCopy } from '../printAtlas'
import { printGeometry } from './prints'
import type { Batch } from '../batch'
import { loadModel } from '../loadModel'
import cabinUrl from './cabin.glb?url'
import atlasUrl from './surfaces.webp?inline'
import paperUrl from '../papers.webp?url'
import portraitUrl from '../portrait-crushed.jpg?inline'
import forgivenessUrl from '../forgiveness-crushed.jpg?inline'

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
  const loader=new ImageLoader()
  const [surfaces,paper,portrait,forgiveness]=await Promise.all([
    loader.loadAsync(atlasUrl),
    loader.loadAsync(paperUrl),
    loader.loadAsync(portraitUrl).catch(()=>null),
    loader.loadAsync(forgivenessUrl).catch(()=>null),
  ])
  return {surfaces:cabinSurfaces(surfaces),paper:crushedPaperAtlas(paper,portrait,forgiveness)}
}

export type CabinAtlas=Awaited<ReturnType<typeof loadCabinAtlas>>

export async function loadCabinModel(): Promise<BufferGeometry> {
  const scene = await loadModel(cabinUrl)
  const mesh = scene.getObjectByName('interior')
  if (!(mesh instanceof Mesh)) throw new Error('В модели вагончика нет интерьера')
  return mesh.geometry
}

export function trailer(screen: Batch, lighting: Lighting, image: HTMLCanvasElement, geometry: BufferGeometry, paper: Texture) {
  desktopGlass(screen)
  const prints = new Mesh(printGeometry(),finish(paper,lighting,true))
  const room = new Mesh(geometry,finish(new Texture(image),lighting))
  fadedCopy(prints.material)
  const labels = new Mesh(labelGeometry(),finish(new CanvasTexture(labelCanvas()),lighting,true))
  room.add(prints,labels)
  return room
}
