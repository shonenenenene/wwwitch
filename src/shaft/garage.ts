import type { BufferGeometry, Mesh } from 'three'
import { loadModel } from './loadModel'
import type { XYZ } from './batch.ts'
import garageUrl from './garage.glb?url'

const surfaces = ['metal','stone','photos','posters'] as const
export async function loadGarage() {
  const scene = await loadModel(garageUrl)
  const geometry = {} as Record<typeof surfaces[number],BufferGeometry>
  for(const name of surfaces) {
    const mesh=scene.getObjectByName(name) as Mesh
    geometry[name]=mesh.geometry
  }
  const {bulbs,dial}=scene.userData as { bulbs:XYZ[], dial:XYZ }
  return {geometry,bulbs,dial}
}

export type Garage = Awaited<ReturnType<typeof loadGarage>>
