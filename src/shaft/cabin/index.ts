import { DoubleSide, Mesh, MeshBasicMaterial, NearestMipmapLinearFilter, SRGBColorSpace, TextureLoader } from 'three'
import { applyPS1Material, applyPS1TextureFiltering } from '@/components/Scene/ps1'
import type { Batch } from '../batch'
import { CabinMesh } from './model'
import { shell } from './shell'
import { quarters } from './quarters'
import { kitchen } from './kitchen'
import atlas from './surfaces.webp'

export function trailer(screen: Batch) {
  const cabin = new CabinMesh()
  shell(cabin)
  quarters(cabin,screen)
  kitchen(cabin)
  const map = new TextureLoader().load(atlas)
  applyPS1TextureFiltering(map)
  map.colorSpace = SRGBColorSpace
  map.generateMipmaps = true
  map.minFilter = NearestMipmapLinearFilter
  const material = new MeshBasicMaterial({ map, vertexColors: true, side: DoubleSide, toneMapped: false })
  applyPS1Material(material, { colorLevels: 46 })
  return new Mesh(cabin.geometry(), material)
}
