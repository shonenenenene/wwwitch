import { models } from './routeLoading'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

export async function loadModel(url: string) {
  const bytes = await models.consume(url)
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes, url.slice(0,url.lastIndexOf('/')+1))
  return scene
}
