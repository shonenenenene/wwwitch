import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three'
import { applyPS1Material, applyPS1TextureFiltering, type lightingUniforms } from '../components/Scene/ps1.ts'
import { bulkheadX } from './starter.ts'
import { randomSequence } from './random.ts'

type Lighting = ReturnType<typeof lightingUniforms>

export function sectorSigns(lighting: Lighting) {
  const width=1.05
  const canvas = document.createElement('canvas')
  canvas.width=256
  canvas.height=192
  const p = canvas.getContext('2d')!
  const random = randomSequence(6411)
  p.fillStyle='#727d71'
  p.fillRect(0,0,256,192)
  p.fillStyle='#b9b6a0'
  p.fillRect(6,6,244,180)
  p.fillStyle='#414d46'
  // Короткое название крупнее: его должно быть видно ещё с моста.
  p.fillRect(11,11,234,67)
  p.textAlign='center'
  p.fillStyle='#e2dbc4'
  p.font='bold 33px sans-serif'
  p.fillText('ГЕРМОБЛОК',128,56,214)
  p.fillStyle='#36473f'
  p.font='bold 44px sans-serif'
  p.fillText('ВОСТОК-3',128,145,214)
  for (const x of [12,242]) for(const y of [12,180]){
    p.fillStyle='#4d5850'
    p.fillRect(x-2,y-2,4,4)
  }
  for(let i=0;i<270;i++){
    p.fillStyle=i%3 ? 'rgba(77,83,70,.15)' : 'rgba(232,222,193,.27)'
    p.fillRect(random()*256,random()*192,random()*4+1,random()*2+1)
  }
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  applyPS1TextureFiltering(map)
  const mat=new MeshBasicMaterial({map,toneMapped:false})
  applyPS1Material(mat,{colorLevels:46,shaft:true,lighting})
  const mesh=new Mesh(new PlaneGeometry(width,width*.75),mat)
  mesh.position.set(bulkheadX-.05,3.55,.47)
  mesh.rotation.y=-Math.PI/2
  return [mesh]
}
