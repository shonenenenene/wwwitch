import { BufferGeometry, Float32BufferAttribute } from 'three'
import { cabin } from '../home.ts'
import { paper } from '../printAtlas.ts'

function poster(rect:readonly number[],x:number,y:number,z:number,width:number){
  const [l,t,r,b]=rect
  return {rect,x,y,z,width,height:width*(b-t)/(r-l)}
}

// Размеры рамок в модели и плоскостей с печатью берутся из одной раскладки.
export const prints = [
  poster(paper.tekken,-1.58,1.93,cabin.back-.119,.56),
  poster(paper.synth,-4.047,1.785,cabin.front+.119,.59),
  poster(paper.embrace,1.007,1.675,cabin.front+.119,.48),
]

export function printGeometry() {
  const positions:number[]=[], uv:number[]=[], indices:number[]=[]
  for(const [i,{x,y,z,rect,width,height}] of prints.entries()){
    const dir=z<0 ? 1 : -1
    const l=x-dir*width/2,r=x+dir*width/2,b=y-height/2,t=y+height/2
    positions.push(l,b,z, r,b,z, r,t,z, l,t,z)
    const [u,v,U,V]=rect.map(n=>n/1024)
    uv.push(u,1-V,U,1-V,U,1-v,u,1-v)
    const k=4*i
    indices.push(k,k+1,k+2,k,k+2,k+3)
  }
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  return geo
}
