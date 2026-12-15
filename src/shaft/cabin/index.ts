import {
  DoubleSide, FrontSide, Mesh, MeshBasicMaterial, NearestMipmapLinearFilter,
  ImageLoader, SRGBColorSpace, Texture,
} from 'three'
import { applyPS1TextureFiltering, type lightingUniforms } from '@/components/Scene/ps1'
import { applyCabinGrade } from './grade'
import { printTexture, printGeometry } from './prints'
import type { Batch } from '../batch'
import { CabinMesh } from './model'
import { shell } from './shell'
import { quarters } from './quarters'
import { kitchen } from './kitchen'
import atlasUrl from './surfaces.webp?inline'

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

// Один атлас для вагончика и части объявлений; в production он лежит в чанке сцены.
export function loadCabinAtlas() {
  return new ImageLoader().loadAsync(atlasUrl)
}

export function trailer(screen: Batch, lighting: Lighting, image: HTMLImageElement) {
  const cabin = new CabinMesh()
  shell(cabin)
  quarters(cabin,screen)
  kitchen(cabin)
  const prints = new Mesh(printGeometry(cabin),finish(printTexture(),lighting,true))
  const room = new Mesh(cabin.geometry(),finish(new Texture(image),lighting))
  room.add(prints)
  return room
}
