import {
  DoubleSide, FrontSide, Mesh, MeshBasicMaterial, NearestMipmapLinearFilter,
  SRGBColorSpace, TextureLoader, type Texture,
} from 'three'
import { applyPS1TextureFiltering, type lightingUniforms } from '@/components/Scene/ps1'
import { applyCabinGrade } from './grade'
import { printTexture, printGeometry } from './prints'
import type { Batch } from '../batch'
import { CabinMesh } from './model'
import { shell } from './shell'
import { quarters } from './quarters'
import { kitchen } from './kitchen'
import atlas from './surfaces.webp'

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

export function trailer(screen: Batch, lighting: Lighting) {
  const cabin = new CabinMesh()
  shell(cabin)
  quarters(cabin,screen)
  kitchen(cabin)
  const prints = new Mesh(printGeometry(cabin),finish(printTexture(),lighting,true))
  const room = new Mesh(cabin.geometry(),finish(new TextureLoader().load(atlas),lighting))
  room.add(prints)
  return room
}
