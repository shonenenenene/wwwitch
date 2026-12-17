import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three'
import { applyPS1Material, applyPS1TextureFiltering, type lightingUniforms } from '../../components/Scene/ps1.ts'
import { randomSequence } from '../random.ts'
import { posterCenter, posterSize, stationYaw } from './liftLanding.ts'

// Двухкрасочная агитка на пожелтевшей бумаге. Не требует сети или отдельного шрифта.
export function landingPoster(lighting:ReturnType<typeof lightingUniforms>){
  const c=document.createElement('canvas')
  c.width=256
  c.height=328
  const p=c.getContext('2d')!
  const red='#aa3723', paper='#e6d9ac', ink='#20302e'
  p.fillStyle=paper
  p.fillRect(0,0,256,328)
  p.fillStyle=ink
  p.fillRect(11,63,234,216)
  p.fillStyle=red
  p.textAlign='center'
  p.font='900 45px sans-serif'
  p.fillText('ДЕРЖИСЬ',128,51,230)
  p.save()
  p.beginPath()
  p.rect(11,63,234,216)
  p.clip()
  // Резкая перспектива лестницы на фоне шахтных башен и красного диска.
  p.beginPath()
  p.arc(77,127,49,0,Math.PI*2)
  p.fill()
  for(const [x,y,w] of [[12,168,21],[29,151,35],[72,177,12],[93,123,24],[129,100,23],[161,66,21],[202,80,40]]){
    p.fillStyle=ink
    p.fillRect(x,y,w,212)
    p.fillStyle=paper
    p.fillRect(x,y,3,200)
    for(let yy=y+5;yy<171;yy+=14)p.fillRect(x+6,yy,5,7)
  }
  p.translate(0,206)
  p.transform(1,-.53,0,1,0,0)
  p.fillStyle=ink
  p.fillRect(0,58,256,199)
  p.fillStyle=paper
  p.fillRect(0,64,256,12)
  p.fillRect(0,31,256,4)
  for(let i=0;i<6;i++)p.fillRect(23+i*46,0,6,66)
  p.fillStyle=red
  p.fillRect(0,-6,256,14)
  p.fillStyle=paper
  p.fillRect(0,-7,256,3)
  p.restore()
  p.fillStyle=ink
  p.font='900 37px sans-serif'
  p.fillText('ЗА ПЕРИЛА',128,316,230)
  const random=randomSequence(514)
  for(let i=0;i<1300;i++){
    p.fillStyle=i%3?'rgba(234,216,169,.16)':'rgba(57,42,24,.24)'
    p.fillRect(random()*256,random()*328,1+random()*3,1+random())
  }
  const map=new CanvasTexture(c)
  map.colorSpace=SRGBColorSpace
  applyPS1TextureFiltering(map)
  const material=new MeshBasicMaterial({map,toneMapped:false})
  applyPS1Material(material,{shaft:true,lighting,colorLevels:46})
  const mesh=new Mesh(new PlaneGeometry(...posterSize),material)
  mesh.position.set(...posterCenter)
  mesh.rotation.y=stationYaw
  return mesh
}
