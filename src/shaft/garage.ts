import { ImageLoader, type BufferGeometry, type Mesh } from 'three'
import { loadModel } from './loadModel'
import type { XYZ } from './batch.ts'
import garageUrl from './garage.glb?url'

// Heinrich Hofmann, 1884, Public Domain. Local Commons thumbnail, no runtime host dependency.
// https://commons.wikimedia.org/wiki/File:Jesus_Christ_-_Hofmann.jpg
import clockUrl from './layers/clockPortrait.jpg?inline'

// Comet Photo AG (Zürich), ETH-Bibliothek, 1955. CC BY-SA 4.0, see public/book-credits.txt.
// https://doi.org/10.3932/ethz-a-000090914
import bookUrl from './layers/bookPortrait.jpg?inline'

const surfaces = ['metal','stone','photos','posters'] as const
export async function loadGarage() {
  const [scene,clockPortrait,bookPortrait] = await Promise.all([
    loadModel(garageUrl),
    new ImageLoader().loadAsync(clockUrl).catch(()=>null),
    new ImageLoader().loadAsync(bookUrl).catch(()=>null),
  ])
  const geometry = {} as Record<typeof surfaces[number],BufferGeometry>
  for(const name of surfaces) {
    const mesh=scene.getObjectByName(name) as Mesh
    geometry[name]=mesh.geometry
  }
  const {bulbs,dial}=scene.userData as { bulbs:XYZ[], dial:XYZ }
  return {geometry,bulbs,dial,clockPortrait,bookPortrait}
}

export type Garage = Awaited<ReturnType<typeof loadGarage>>
