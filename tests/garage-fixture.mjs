import { readFile } from 'node:fs/promises'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { repairShedSite as shed } from '../src/shaft/repairYard.ts'

// Test the shipped mesh, aligned to the yard coordinates before the shed's yaw.
const bytes = await readFile(new URL('../src/shaft/garage.glb',import.meta.url))
const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
export const garage = gltf.scene
garage.position.set(shed.x,0,shed.z)
garage.updateMatrixWorld(true)
