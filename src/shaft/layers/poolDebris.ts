import {
  BufferGeometry, DynamicDrawUsage, Float32BufferAttribute, Group,
  LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, NearestFilter, Sphere,
  SRGBColorSpace, Texture, TextureLoader, Vector3,
} from 'three'

// Six things left by people, not a particle system. Positions follow the way through
// the hall; the east airlock and the flooded exit tunnel deliberately stay clean.
const scraps = [
  [7.6,-62.2,592,.24,.34,0], [15.1,-58.1,625,.20,.083,2],
  [10.3,-65.3,667,.26,.33,1], [-1.4,-70.8,703,.22,.28,3],
  [-11.2,-64.7,745,.25,.32,0], [-8.0,-60.4,795,.19,.075,2],
] as const
const cols=4, rows=4, sheet=(cols+1)*(rows+1), perScrap=sheet*2

export function createPoolDebris(atlas?:Texture) {
  const root=new Group()
  root.name='Pool suspended packaging'
  const owned=!atlas
  atlas ??= typeof document==='undefined' ? new Texture() : new TextureLoader().load('/pool-debris.jpg')
  atlas.colorSpace=SRGBColorSpace
  atlas.minFilter=LinearMipmapLinearFilter
  atlas.magFilter=NearestFilter
  const local:number[]=[], uv:number[]=[], colors:number[]=[], indices:number[]=[]
  for(let n=0;n<scraps.length;n++){
    const [,,,w,h,brand]=scraps[n]
    for(let side=0;side<2;side++){
      const index=n*perScrap+side*sheet, cell=side?3:brand
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
        const u=i/cols,v=j/rows
        const pinch=Math.sin(Math.PI*u)*Math.sin(Math.PI*v)
        const serration=(j===0||j===rows) ? (i%2?.023:0) : 0
        const fold=Math.sin(i*2.35+j*.73+n)*.084 + .5*Math.sin(Math.PI*(u-v))*.13
        local.push((u-.5)*w*(.94+.08*Math.sin(v*3.1+n)),(v-.5+serration)*h,
          (fold+pinch*(side?-.20:.20))*w)
        // Each photographic panel owns a quadrant; enough inset for mipmapped gutters.
        uv.push(((cell%2)+.025+.95*u)/2,1-(Math.floor(cell/2)+.975-.95*v)/2)
        const shade=(.75+.17*Math.sin(i*2.34+j*.54+n))*(side?.83:1)
        colors.push(shade*.79,shade*.91,shade)
        if(i<cols&&j<rows){
          const a=index+j*(cols+1)+i,b=a+1,c=a+cols+1,d=c+1
          if(side)indices.push(a,c,b,b,c,d)
          else indices.push(a,b,c,b,d,c)
        }
      }
    }
  }
  const geo=new BufferGeometry(), attr=new Float32BufferAttribute(local,3)
  attr.setUsage(DynamicDrawUsage)
  geo.setAttribute('position',attr)
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new Float32BufferAttribute(colors,3))
  geo.setIndex(indices)
  // Bounds are static because the whole current is bounded. No per-frame bounds scan.
  geo.boundingSphere=new Sphere(new Vector3(3,-65,-691),117)
  const mat=new MeshBasicMaterial({map:atlas,vertexColors:true,color:0xbbc5c6})
  root.add(new Mesh(geo,mat))
  let previousT=NaN
  const animate=(t:number)=>{
    if(t===previousT)return
    previousT=t
    for(let n=0;n<scraps.length;n++){
      const [x,y,s]=scraps[n], p=n*2.63, wave=t*(.26+n*.009)+p
      const yaw=p+.66*Math.sin(wave*.65)+.25*Math.cos(wave*.34)
      const roll=.35*Math.sin(wave*.8+p*.23), pitch=.22*Math.cos(wave*.58+p)
      const cy=Math.cos(yaw),sy=Math.sin(yaw),cr=Math.cos(roll),sr=Math.sin(roll),cp=Math.cos(pitch),sp=Math.sin(pitch)
      const tx=x+1.15*Math.sin(wave*.41),ty=y+.32*Math.sin(wave*.72),tz=-s+.67*Math.cos(wave*.35)
      for(let k=n*perScrap;k<(n+1)*perScrap;k++){
        const i=k*3, a=local[i], b=local[i+1], c=local[i+2]+.07*b*Math.sin(wave*1.2+10*a)
        const xx=a*cr-b*sr, yy=a*sr+b*cr
        const z=yy*sp+c*cp
        attr.setXYZ(k,tx+xx*cy+z*sy,ty+yy*cp-c*sp,tz-xx*sy+z*cy)
      }
    }
    attr.needsUpdate=true
  }
  animate(0)
  return {root,update(time:number,s:number,reduced:boolean){
    root.visible=s>558&&s<828
    if(root.visible)animate(reduced?0:time)
  },dispose(){geo.dispose();mat.dispose();if(owned)atlas.dispose();root.clear()}}
}