import { BufferGeometry, Float32BufferAttribute } from 'three'
import { cabin, furniture } from '../home.ts'
import type { XYZ } from '../batch.ts'
import { paper } from '../printAtlas.ts'

function poster(rect:readonly number[],x:number,y:number,z:number,width:number,yaw=z<0 ? 0 : Math.PI){
  const [l,t,r,b]=rect
  return {rect,x,y,z,width,height:width*(b-t)/(r-l),yaw}
}

// Только настенные листы получают доску и кнопки в build.mjs.
export const prints = [
  poster(paper.tekken,-1.58,1.93,cabin.back-.119,.56),
  poster(paper.synth,1.007,1.675,cabin.front+.119,.48),
]

const [u,v]=furniture.endTable
export const deskPhoto=poster(paper.embrace,u+.072,.912,v+.27,.174,.53)

export type Sheet={rect:readonly number[],corners:[XYZ,XYZ,XYZ,XYZ]}

// Обход от нижнего левого угла против часовой стрелки, UV от верхнего левого.
export function sheetGeometry(sheets:Sheet[],w:number,h:number) {
  const positions:number[]=[], uv:number[]=[], indices:number[]=[]
  for(const [i,{rect,corners}] of sheets.entries()){
    for(const point of corners)positions.push(...point)
    const [u,v,U,V]=rect
    uv.push(u/w,1-V/h,U/w,1-V/h,U/w,1-v/h,u/w,1-v/h)
    const k=4*i
    indices.push(k,k+1,k+2,k,k+2,k+3)
  }
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  return geo
}

export function printGeometry() {
  const sheets=[...prints,deskPhoto].map(({x,y,z,rect,width,height,yaw}):Sheet=>{
    const dx=Math.cos(yaw)*width/2,dz=-Math.sin(yaw)*width/2
    const b=y-height/2,t=y+height/2
    return {rect,corners:[[x-dx,b,z-dz],[x+dx,b,z+dz],[x+dx,t,z+dz],[x-dx,t,z-dz]]}
  })
  return sheetGeometry(sheets,1024,1024)
}
