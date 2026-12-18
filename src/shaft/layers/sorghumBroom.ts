import { DataTexture, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, RepeatWrapping, SRGBColorSpace, type Material, type MeshBasicMaterial } from 'three'
import { Batch, type XYZ } from '../batch.ts'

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

const straw=[0xc9ae78,0xb2945d,0xc0a16b,0x927951,0xd3b783,0xa58b59,0xb59a68]
const stalk=[0xb99e63,0xc6ab73,0xa08c57,0xb7a16e,0x93824e]
const twine=[0x554534,0x854e3b,0xaa7457]
const width=(y:number)=>.024+.119*(1-Math.min(1,y/.43)**1.39)
const depth=(u:number,y:number)=>.008+.015*(1-u*u)+.003*Math.sin(y*18)
const centre=(y:number)=>.006*Math.sin(y*6)-.009*y
function surface(u:number,y:number,face:number,off=0):XYZ{
  return [centre(y)+width(y)*u,y,(depth(u,y)+off)*face-.01*y]
}

/** Natural three-seam household sorghum broom; no separate dowel, plastic ferrule or pan. */
export function sorghumBroom(baseMaterial:Material) {
  const b=new Batch(),group=new Group()
  const ys=[.024,.084,.162,.26,.35,.43],segments=14
  // Convex flattened bundle with substantial thin edges, not a cut-out plane.
  for(const face of [-1,1]) for(let k=0;k<ys.length-1;k++)for(let j=0;j<segments;j++){
    const u=-1+2*j/segments,v=u+2/segments
    const pt=(s:number,yi:number)=>surface(s,ys[yi]+(yi===0 ? .022*s*s+.009*Math.sin(s*22)**2 : 0),face)
    const a=pt(u,k),d=pt(u,k+1),c=pt(v,k+1),e=pt(v,k)
    const color=straw[(j*3+(face>0 ? 1 : 0))%straw.length]
    if(face>0)b.quad(a,e,c,d,color);else b.quad(e,a,d,c,color)
  }
  for(const side of [-1,1])for(let i=1;i<ys.length;i++){
    const a=surface(side,ys[i-1]+(i===1 ? .022 : 0),1),c=surface(side,ys[i],-1)
    const e:XYZ=[a[0],a[1],-a[2]-.02*a[1]],d=surface(side,ys[i],1)
    if(side>0)b.quad(a,e,c,d,0x9d8457);else b.quad(e,a,d,c,0xb29461)
  }
  // Fine hairs flush with the body only need an outward-facing ribbon; loose
  // ends are solid so their silhouette holds up from the side.
  function hair(a:XYZ,c:XYZ,r:number,face:number,col:number){
    const l:XYZ=[a[0]-r,a[1],a[2]],e:XYZ=[a[0]+r,a[1],a[2]]
    const d:XYZ=[c[0]-r,c[1],c[2]],g:XYZ=[c[0]+r,c[1],c[2]]
    if(face>0)b.quad(l,e,g,d,col);else b.quad(e,l,d,g,col)
  }
  // Individually cut ends and wiry secondary branches emerge below the lowest stitch.
  for(const face of [-1,1])for(let i=0;i<38;i++){
    const u=(i/37*2-1),t=(i*17%13)/13
    const tip=.003+.015*t+.021*u*u
    const col=straw[(i*3+(face+1))%straw.length]
    const pts=[surface(u,tip,face,.002),surface(u*.991,.109,face,.0025),
      surface(u*.965,.238,face,.002),surface(u*.91,.385,face,.003)]
    pts[0][0]+=.009*Math.sin(i*2.7);pts[0][2]+=.005*Math.cos(i)
    b.beam(pts[0],pts[1],.002,col)
    hair(pts[1],pts[2],.0017,face,col);hair(pts[2],pts[3],.0016,face,col)
    if(i%3===0){const sprig:XYZ=[pts[0][0]+(t-.5)*.021,tip+.004,pts[0][2]+face*.002]
      b.beam(sprig,surface(u,.089,face,.003),.0014,stalk[i%5])}
  }
  // The stems of the fan continue through the grip. At the butt the cut cores are visible.
  for(let i=0;i<11;i++){
    const a=2*Math.PI*i/11,r=.017+(i%2)*.002
    const shaft=(y:number,bend:number):XYZ=>[centre(y)+Math.cos(a)*(r+bend),
      y,-.01*y+Math.sin(a)*(r+bend)]
    const p0=shaft(.35,.008),p1=shaft(.45,.001),p2=shaft(.7,-.003),p3=shaft(.899+(i*7%5)*.003,0)
    const color=stalk[i%stalk.length]
    b.beam(p0,p1,.008,color);b.beam(p1,p2,.007,color);b.beam(p2,p3,.0075,color)
    const [x,y,z]=p3
    b.quad([x-.004,y,z-.004],[x-.004,y,z+.004],[x+.004,y,z+.004],[x+.004,y,z-.004],0xc6b68d)
  }
  // Three slightly dipped lockstitch rows. The thread crosses each bunch and
  // dips into it at each end rather than forming three flat rectangular bands.
  for(let row=0;row<3;row++){
    const height=.14+row*.069
    for(const face of [-1,1])for(let j=0;j<10;j++){
      const a=-1+j*.2, z=a+.2
      const h=(u:number)=>height+.014*u*u+.002*Math.sin(row+u*5)
      const l=surface(a,h(a),face,.004),r=surface(z,h(z),face,.004),
        mid=surface(a+.1,h(a+.1)+.002,face,.007)
      b.beam(l,mid,.0032,twine[1]);b.beam(mid,r,.0032,twine[row===1 ? 2 : 1])
      hair(surface(a+.012,h(a)-.005,face,.002),l,.0025,face,twine[0])
    }
    for(const u of [-1,1])b.beam(surface(u,height+.014,-1,.003),surface(u,height+.014,1,.003),.003,twine[1])
  }
  // Multiple turns of waxed thread pin the hand-sized bundle; no metallic pole.
  for(const [y,r] of [[.386,.047],[.425,.029],[.486,.026],[.57,.024],[.654,.024],[.74,.024],[.829,.026],[.879,.026]]){
    const ry=y<.41 ? .026 : r
    for(let j=0;j<10;j++){
      const ring=(i:number,dy:number):XYZ=>{
        const a=i/10*Math.PI*2
        return [centre(y)+r*Math.cos(a),y+dy+.001*Math.sin(a),-.01*y+ry*Math.sin(a)]
      }
      b.quad(ring(j+1,-.005),ring(j,-.005),ring(j,.005),ring(j+1,.005),j%3 ? twine[0] : twine[1])
      b.quad(ring(j+1,.005),ring(j,.005),ring(j,.008),ring(j+1,.008),twine[2])
    }
  }
  const mat=baseMaterial.clone() as MeshBasicMaterial
  mat.onBeforeCompile=baseMaterial.onBeforeCompile;mat.customProgramCacheKey=baseMaterial.customProgramCacheKey
  mat.name='Sorghum | bound stalks';mat.map=strawGrain();mat.vertexColors=true
  b.attach(group,mat)
  const mesh=group.children[0] as Mesh
  mesh.name='Sorghum fan, seams and stalks'
  const {position,uv}=mesh.geometry.attributes
  // Fibres follow the narrowing fan, including its bent stalks, rather than a world-space projection.
  for(let i=0;i<position.count;i++){const y=position.getY(i)
    uv.setXY(i,.5+(position.getX(i)-centre(y))/(2*width(y)),y*2.3)}
  return group
}
