import { Mesh } from 'three'
import { loadModel } from './loadModel'
import url from './layers/colossi.glb?url'
import type { StoneModels } from './layers/colossi'

let pending:Promise<StoneModels>|undefined
export function loadColossi(){
  return pending ??= decodeColossi().catch(error=>{
    pending=undefined
    throw error
  })
}

async function decodeColossi():Promise<StoneModels>{
  const source=await loadModel(url)
  const head=source.getObjectByName('Cyprus'),memorial=source.getObjectByName('Volgograd')
  if(!(head instanceof Mesh && memorial instanceof Mesh))throw Error('Missing monumental sculpture')
  head.geometry.computeVertexNormals()
  return {head:head.geometry,memorial:memorial.geometry}
}
