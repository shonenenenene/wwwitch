import { DataTexture, DoubleSide, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, RepeatWrapping, SRGBColorSpace, type Material, type MeshBasicMaterial } from 'three'
import { Batch, type XYZ } from '../batch.ts'
import { cord, shade, tau, turned } from '../forms.ts'
import { randomSequence } from '../random.ts'
import { broomHalfWidth } from '../yardSweeping.ts'

// One small, original texture: long cellulose ridges, split fibres and occasional
// darker leaf scars. Mips make those ridges merge to an even straw colour at range.
function strawGrain() {
  const w=96,h=64, pixels=new Uint8Array(w*h*4)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const bend=.4*Math.sin(y*.098+x*.28)
    const ridge=Math.cos((x+bend)*Math.PI*2/4)
    const vein=12*Math.sin((x+bend)*Math.PI*2/12)+11*ridge
    const fleck=(x*73+y*37+(x*y)%19)%83===0 ? -24 : 0
    const v=Math.round(226+vein+fleck+5*Math.sin((x*13+y)*.65))
    const i=4*(y*w+x);pixels[i]=v;pixels[i+1]=v-2;pixels[i+2]=v-5;pixels[i+3]=255
  }
  const t=new DataTexture(pixels,w,h)
  t.name='Sorghum | straw fibre'; t.colorSpace=SRGBColorSpace;t.generateMipmaps=true
  t.minFilter=LinearMipmapLinearFilter;t.magFilter=LinearFilter
  t.wrapS=t.wrapT=RepeatWrapping;t.needsUpdate=true
  return t
}

const straw=[0xdfb66f,0xb38852,0xc79955,0xa37c45,0xf0cd88,0xb99958,0xd7ac68]
const twine=0xaa4128,tar=0x5c3021,hemp=0xf0c083
const width=(y:number)=>.022+(broomHalfWidth-.022)*(1-Math.min(1,y/.489))**.81

/** Bundles taper into a long ash handle. The brush origin stays on the
 * working edge, from rack through contact, flight and rest. */
export function sorghumBroom(baseMaterial:Material) {
  const b=new Batch(),group=new Group(),rand=randomSequence(810)
  const base:XYZ=[0,0,0],end:XYZ=[0,1,0]
  const surface=(u:number,y:number,face:number,off=0):XYZ=>[
    width(y)*u,y,face*(.013+.011*(1-u*u)+off+.002*Math.sin(y*31+u*5))]
  // Thin fibres and stitching lie on the two-sided fan. Only the outermost
  // loose straw in each hank needs a solid cross-section.
  function ribbon(a:XYZ,c:XYZ,r:number,tint:number){
    const dx=c[0]-a[0],dy=c[1]-a[1],k=r/Math.hypot(dx,dy)
    const edge=(p:XYZ,s:number):XYZ=>[p[0]+s*dy*k,p[1]-s*dx*k,p[2]]
    b.quad(edge(a,-1),edge(a,1),edge(c,1),edge(c,-1),tint)
  }
  // Separate tied hanks ridged between stitches.
  const heights=[.07,.166,.275,.354,.446,.483]
  for(const face of [-1,1]){
    for(let i=0;i<12;i++){
      const left=i/6-1
      const color=straw[Math.floor(rand()*straw.length)]
      const path=(u:number,y:number)=>surface(u,y,face,.004*Math.sin((u-left)*6*Math.PI))
      for(let j=1;j<heights.length;j++){
        const l=heights[j-1],h=heights[j]
        for(let k=0;k<2;k++){
          const a=left+k/12,c=a+1/12
          b.quad(path(a,l),path(c,l),path(c,h),path(a,h),shade(color,k?.98:1.13))
        }
      }
      // Individual straw slivers curve away from the packed bundle. The
      // staggered cuts are visible from the back and the narrow edge too.
      for(let k=0;k<6;k++){
        const u=left+(k+.5)/36,col=straw[Math.floor(rand()*straw.length)]
        const y=.003+.023*rand()+.018*u*u,x=width(y)*u+(rand()-.5)*.021
        const tip:XYZ=[x,y,(.005+.023*rand())*face]
        const mid=path(u,.092+rand()*.028)
        mid[2]+=face*.002
        if(k===0)b.beam(tip,mid,.0036,col)
        else ribbon(tip,mid,.0036,col)
        ribbon(mid,path(u,.18+rand()*.087),.0025,col)
        if(k%2===0)ribbon([x+(rand()-.5)*.032,y+.012,tip[2]-.008*face],mid,.0019,shade(col,.82))
      }
    }
    for(const y of [.186,.307,.376]){
      for(let i=0;i<12;i++){
        const u=i/6-1,v=u+1/6
        const stitch=(a:number,lift:number)=>surface(a,y+.017*a*a+lift,face,.005)
        ribbon(stitch(u,-.004),stitch(v,-.004),.0046,tar)
        ribbon(stitch(u,.004),stitch(v,.004),.0032,twine)
        ribbon(stitch(u,-.01),stitch(u+.018,.01),.0034,hemp)
      }
    }
  }
  for(const s of [-1,1])for(let i=1;i<heights.length;i++){
    const a=heights[i-1],c=heights[i]
    b.quad(surface(s,a,1),surface(s,a,-1),surface(s,c,-1),surface(s,c,1),0xb48b47)
  }
  // Waxed grip, polished wood and contrasting spiral whippings.
  turned(b,base,end,[[.414,.021],[.492,.023],[.82,.019],[1.24,.021],[1.299,.022],[1.306,0]],0xb77b45,14)
  for(const y of [.682,1.108]){
    turned(b,base,end,[[y-.092,.019],[y-.081,.024],[y+.08,.024],[y+.09,.02]],0x684431,10)
    for(let j=0;j<10;j++){
      const h=y-.077+j*.016
      turned(b,base,end,[[h,.0243],[h+.015,.025]],j%3?0x975139:0xad6843,10)
    }
  }
  for(const [y,r,n] of [[.433,.051,5],[.482,.032,5],[.53,.026,3],[.584,.026,2],
    [.778,.026,2],[1.012,.026,2],[1.205,.026,2],[1.264,.025,4]]){
    for(let i=0;i<n;i++){
      const h=y+i*.008,w=r-i*(y<.45?.003:0),d=Math.min(.029,w)
      turned(b,base,end,[[h,w,d],[h+.008,w-.001,d-.001]],i===n-1?hemp:i===0?tar:twine,10)
    }
  }
  // Leather hanging loop.
  const loop:XYZ[]=[]
  for(let i=0;i<=14;i++){
    const a=tau*i/14
    loop.push([.026*Math.sin(a),1.321-.055*Math.cos(a),.007*Math.sin(a*2)])
  }
  cord(b,loop,.0055,tar)
  const mat=baseMaterial.clone() as MeshBasicMaterial
  mat.onBeforeCompile=baseMaterial.onBeforeCompile;mat.customProgramCacheKey=baseMaterial.customProgramCacheKey.bind(baseMaterial)
  mat.name='Sorghum | ash and waxed flax';mat.map=strawGrain();mat.vertexColors=true;mat.side=DoubleSide
  b.attach(group,mat)
  const mesh=group.children[0] as Mesh
  mesh.name='Sorghum fan, seams and stalks'
  const {position,uv}=mesh.geometry.attributes
  const flex=position.clone(),level=position.clone()
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i)
    uv.setXY(i,.5+x/(2*width(y)),y*2.3)
    const free=Math.max(0,1-y/.24)
    flex.setXYZ(i,.032*free*free,0,0)
    level.setXYZ(i,0,x*free,0)
  }
  mesh.geometry.morphTargetsRelative=true
  mesh.geometry.morphAttributes.position=[flex,level]
  mesh.updateMorphTargets()
  return group
}
