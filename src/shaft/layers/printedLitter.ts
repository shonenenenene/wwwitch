import {
  BufferGeometry, DoubleSide, Float32BufferAttribute, LinearMipmapLinearFilter,
  MeshBasicMaterial, SRGBColorSpace, TextureLoader, type Material,
} from 'three'

// One photographic sheet for every discarded package. The upper four tiles
// are Bobs, milk, L&M and oxidised tin. Keep the mip chain away from seams.
export function printedLitterFinish(base:Material){
  const mat=base.clone() as MeshBasicMaterial
  mat.onBeforeCompile=base.onBeforeCompile
  mat.customProgramCacheKey=()=>base.customProgramCacheKey()+'-printed-litter'
  mat.side=DoubleSide
  mat.vertexColors=true
  if(typeof document!=='undefined'){
    const map=new TextureLoader().load(new URL('./yard-trash-atlas.webp',import.meta.url).href)
    map.anisotropy=4;map.colorSpace=SRGBColorSpace;map.minFilter=LinearMipmapLinearFilter
    mat.map=map
  }
  return mat
}

type Point=[number,number,number]
type UV=[number,number]
export function printedLitterGeometry(kind:number){
  const p:number[]=[],uv:number[]=[],ink:number[]=[],indices:number[]=[]
  const point=(v:Point,tile:number,[u,vv]:UV,shade:number)=>{
    const i=p.length/3
    p.push(...v)
    uv.push((tile*128+3.5+121*u)/512,1-(3.5+121*vv)/256)
    ink.push(shade,shade,shade)
    return i
  }
  const quad=(a:number,b:number,c:number,d:number)=>indices.push(a,b,d,b,c,d)
  const q=(corners:Point[],tile:number,coords:UV[],shade:number)=>{
    const [a,b,c,d]=corners.map((v,i)=>point(v,tile,coords[i],shade))
    quad(a,b,c,d)
  }
  if(kind===3){
    // Crimped candy paper: short pleated ends, centre panel preserved.
    const cols=9,rows=5
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const u=i/(cols-1),v=j/(rows-1),edge=Math.abs(2*u-1),mid=1-Math.abs(2*v-1)
      const width=edge>.98?.050:edge>.73?.032:.055
      const x=(u-.5)*.167+.003*(2*v-1)*Math.sin(i*1.6)
      const z=(v-.5)*width+.002*Math.sin(i+v*3)
      const y=.003+(.009+.016*mid)*(1-edge*.6)+.003*Math.sin(i*2.7+j*2)+
        (edge>.72 ? .0045*(.5+.5*Math.cos(j*Math.PI))+.003*(2*v-1) : 0)
      point([x,y,z],0,[u,v],.7+.22*mid+.16*Math.sin(i*2.7+j*2))
      if(i&&j){const k=j*cols+i;quad(k-cols-1,k-cols,k,k-1)}
    }
  }else if(kind===5){
    // An empty carton with one corner pinched in and the flip-top lid lifted
    // slightly. No separate coplanar decals or per-face materials.
    const w=.033,l=.052
    const a:Point=[-w,.024,-l+.002],b:Point=[w-.003,.023,-l],
      c:Point=[w,.03,l],d:Point=[-w+.001,.021,l-.003]
    const t=.26
    const mix=(v:Point,w:Point,k:number):Point=>[v[0]+(w[0]-v[0])*k,v[1]+(w[1]-v[1])*k,v[2]+(w[2]-v[2])*k]
    const left=mix(a,d,t),right=mix(b,c,t),seamL:Point=[left[0],left[1]+.0035,left[2]-.001],seamR:Point=[right[0],right[1]+.002,right[2]-.001]
    q([a,b,seamR,seamL],2,[[0,0],[1,0],[1,t],[0,t]],.90)
    q([seamL,seamR,right,left],2,[[0,t],[1,t],[1,t+.01],[0,t+.01]],.37)
    q([left,right,c,d],2,[[0,t],[1,t],[1,1],[0,1]],.93)
    const bottom:Point[]=[[-w+.002,.003,-l+.004],[w-.005,.002,-l+.002],[w-.001,.003,l-.002],[-w,.002,l-.002]]
    const top=[a,b,c,d]
    top.forEach((v,i)=>{
      const j=(i+1)%4
      q([v,top[j],bottom[j],bottom[i]],2,[[.02,.08],[.16,.08],[.16,.92],[.02,.92]],i===1?.71:.56)
    })
    q(bottom,2,[[.02,.08],[.16,.08],[.16,.92],[.02,.92]],.39)
  }else{
    // Empty tin on its side, rolled rims and a dented waist. Duplicate label
    // fronts around the cylinder as on a wrap; near the top the print reads
    // left-to-right from one side of the rim to the other.
    const n=12,mid=.0405
    const ring=(i:number,z:number,r:number):Point=>{
      const a=i*2*Math.PI/n,c=Math.cos(a),s=Math.sin(a)
      const dent=Math.abs(z)<.015?.006*Math.max(0,c*.89-s*.36):0
      return [(r-dent)*s,mid+(r-dent)*c,z]
    }
    const labelU=(i:number)=>((i+3)%6)/6
    const band=(z0:number,r0:number,z1:number,r1:number,tile:number,y0:number,y1:number,base:number)=>{
      for(let i=0;i<n;i++){
        const a=i*2*Math.PI/n,u=labelU(i),end=u+1/6
        const shade=base*(.72+.24*Math.cos(a+.25)+.04*Math.sin(a*3.2))
        q([ring(i,z0,r0),ring(i+1,z0,r0),ring(i+1,z1,r1),ring(i,z1,r1)],tile,[[u,y0],[end,y0],[end,y1],[u,y1]],shade)
      }
    }
    band(-.049,.039,-.045,.037,3,.1,.78,.85)
    band(-.045,.037,-.004,.038,1,0,.50,1)
    band(-.004,.038,.045,.037,1,.50,1,1)
    band(.045,.037,.049,.039,3,.12,.87,.85)
    for(const s of [-1,1]){
      const z=s*.049
      for(let i=0;i<n;i++){
        const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n
        const front=point([0,mid,z-s*.0015],3,[.5,.5],.62)
        const left=point(ring(i,z,.039),3,[.5+.46*Math.sin(a),.5+.46*Math.cos(a)],.83)
        const right=point(ring(i+1,z,.039),3,[.5+.46*Math.sin(b),.5+.46*Math.cos(b)],.83)
        indices.push(front,s>0?left:right,s>0?right:left)
      }
    }
  }
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(p,3));geo.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new Float32BufferAttribute(ink,3));geo.setIndex(indices);geo.computeVertexNormals()
  return geo
}
