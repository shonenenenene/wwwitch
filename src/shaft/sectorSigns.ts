import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three'
import { applyPS1Material, applyPS1TextureFiltering, type lightingUniforms } from '@/components/Scene/ps1'
import { bulkheadX, homeX, spineZ } from './starter'
import { randomSequence } from './random'

type Lighting = ReturnType<typeof lightingUniforms>

function sign(lighting: Lighting, tag: string, title: string, lines: string[],
  width: number, x: number, y: number, z: number, yaw: number) {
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
  p.fillRect(11,11,234,33)
  p.fillStyle='#e2dbc4'
  p.font='bold 20px monospace'
  p.fillText(tag,22,34,214)
  p.fillStyle='#36473f'
  p.font='bold 27px sans-serif'
  p.fillText(title,21,85,214)
  p.fillRect(22,96,212,1)
  p.font='bold 16px monospace'
  for (const [i,line] of lines.entries()) p.fillText(line,22,123+i*24,210)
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
  mesh.position.set(x,y,z)
  mesh.rotation.y=yaw
  return mesh
}

export function sectorSigns(lighting: Lighting) {
  return [
    sign(lighting,'СЛУЖЕБНЫЙ СЕКТОР П-17','ТАБЕЛЬ СМЕН',
         ['17 · СДАЛ / КЛИМОВ','18 · ПРИНЯЛ / —'],.86,homeX-4.18,2.77,spineZ+4.49,0),
    sign(lighting,'ИЗОЛЯЦИОННЫЙ КОНТУР','ГЕРМОБЛОК',
         ['ПОСЛЕ СИГНАЛА','НЕ ОТКРЫВАТЬ'],1.05,bulkheadX-.05,3.55,.47,-Math.PI/2),
  ]
}
