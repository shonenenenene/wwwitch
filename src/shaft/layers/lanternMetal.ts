import { Group, Mesh, type Material } from 'three'
import { Batch, type XYZ } from '../batch.ts'
import { randomSequence } from '../random.ts'

const iron=0x343b3c, blue=0x526265, brass=0xb48d57, bronze=0x81624b, soot=0x221f21
const tau=2*Math.PI

// One tile of pitted metal, oxide blooms, abrasion and fine machining scratches.
export function lanternSurface(ctx:CanvasRenderingContext2D){
  const n=ctx.canvas.width,rand=randomSequence(5141)
  const data=ctx.createImageData(n,n)
  for(let y=0;y<n;y++){
    const grain=(rand()-.5)*16
    for(let x=0;x<n;x++){
      const u=x*tau/n,v=y*tau/n
      const patina=Math.max(0,Math.sin(7*u+Math.sin(v*4))+Math.sin(5*v-3*u)+Math.cos(14*u+9*v)-.7)
      const pit=rand()<.067 ? rand()*96 : 0
      const s=219+grain+rand()*39-pit
      data.data.set([s-patina*44,s-patina*30,s-patina*21,255],(y*n+x)*4)
    }
  }
  ctx.putImageData(data,0,0)
  for(let i=0;i<230;i++){
    const x=rand()*n,y=rand()*n,dx=2+rand()*32
    ctx.strokeStyle=i%3?'#3e2e2260':'#fffad9a0'
    ctx.lineWidth=.4+rand()*.65
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dx,y+(rand()-.5)*6);ctx.stroke()
  }
  return ctx
}

type Ring=[height:number,radius:number,finish?:number]
function turn(b:Batch,x:number,y:number,profile:Ring[],sides=12){
  const point=([h,r]:Ring,i:number):XYZ=>[x+Math.cos(i*tau/sides)*r,y+h,Math.sin(i*tau/sides)*r]
  for(let j=1;j<profile.length;j++){
    const a=profile[j-1],c=profile[j]
    for(let i=0;i<sides;i++)b.quad(point(a,i),point(c,i),point(c,i+1),point(a,i+1),c[2]??iron)
  }
}

// A continuous tapered casting in the vertical plane. Adjacent sections share
// the same mitre, so the hook has no gaps or protruding beam ends.
function scroll(b:Batch,path:[number,number,number][],color:number,z=0){
  const rings=path.map(([x,y,r],i)=>{
    const a=path[Math.max(0,i-1)],c=path[Math.min(path.length-1,i+1)]
    const yaw=Math.atan2(c[1]-a[1],c[0]-a[0])
    return Array.from({length:6},(_,k):XYZ=>{
      const w=r*Math.cos(k*tau/6)
      return [x-w*Math.sin(yaw),y+w*Math.cos(yaw),z+r*Math.sin(k*tau/6)]
    })
  })
  for(let i=1;i<rings.length;i++)for(let k=0;k<6;k++){
    const j=(k+1)%6
    b.quad(rings[i-1][k],rings[i-1][j],rings[i][j],rings[i][k],color)
  }
}

function chain(b:Batch,x:number,y:number,count:number){
  // Alternating oval links with a solid cross section stay legible edge-on.
  for(let j=0;j<count;j++){
    const a=.43+j*Math.PI/2,c=Math.cos(a),s=Math.sin(a)
    const point=(k:number,side:number):XYZ=>{
      const r=.0175+.006*Math.cos(side*tau/3)
      const depth=.006*Math.sin(side*tau/3),u=r*Math.cos(k*tau/8)
      return [x+u*c-depth*s,y-j*.05+(.015+r)*Math.sin(k*tau/8),u*s+depth*c]
    }
    for(let i=0;i<8;i++)for(let k=0;k<3;k++){
      b.quad(point(i,k),point(i+1,k),point(i+1,k+1),point(i,k+1),k===1?bronze:brass)
    }
  }
}

function standard(b:Batch,x:number,h:number){
  turn(b,x,0,[[.008,.267],[.035,.279],[.061,.255,blue],[.068,.235,brass],
    [.084,.232],[.102,.184,bronze],[.146,.10],[.162,.094,blue],[.168,.082,brass],
    [.217,.078],[.277,.046,blue],[h-.17,.031],[h-.148,.058,bronze],[h-.126,.062,brass],
    [h-.094,.049],[h-.069,.055,blue],[h,.035]],10)
}

function swanNeck(b:Batch){
  standard(b,.263,1.56)
  scroll(b,[[.263,1.5,.034],[.262,1.63,.036],[.25,1.76,.033],[.208,1.87,.031],
    [.141,1.952,.032],[.038,1.99,.034],[-.061,1.976,.031],[-.136,1.926,.029],
    [-.174,1.856,.026],[-.166,1.799,.023],[-.123,1.776,.017],[-.089,1.797,.012],[-.088,1.832,.006]],blue)
  scroll(b,[[.263,1.43,.017],[.23,1.564,.014],[.18,1.649,.012],[.099,1.735,.011],
    [.073,1.822,.012],[.102,1.88,.015],[.151,1.89,.016],[.175,1.854,.012],[.152,1.83,.005]],bronze)
  chain(b,-.165,1.777,5)
  chain(b,-.165,.861,5)
  turn(b,-.165,.496,[[0,0],[.072,.026,brass],[.102,.014,bronze],[.13,0,brass]],6)
}

// Both luminaires use the same rolled rims, pointed window tracery and vented cap.
function cage(b:Batch,x:number,y:number,hanging:boolean){
  turn(b,x,y,[[hanging?-.298:-.259,hanging?0:.031],[-.257,.053,brass],[-.233,.058],
    [-.19,.166,blue],[-.171,.184,bronze],[-.157,.19,brass],[-.146,.151],[-.138,.139,bronze]])
  turn(b,x,y,[[.141,.135],[.15,.168,bronze],[.165,.201,brass],[.176,.208],
    [.193,.186,blue],[.199,.16,brass],[.229,.122],[.275,.077,blue],
    [.29,.086,bronze],[.306,.078,brass],[.319,.046],[.347,.029,bronze],[.375,0,brass]])
  turn(b,x,y,[[-.15,0],[-.145,.054],[-.098,.041,bronze],[-.088,.044,brass],[-.088,0]],8)
  for(let i=0;i<6;i++){
    const a=(i+.5)*tau/6
    const at=(d:number,h:number,r:number):XYZ=>[x+r*Math.cos(a+d),y+h,r*Math.sin(a+d)]
    const knee=at(0,.048,.17)
    b.beam(at(0,-.157,.158),knee,.012,bronze)
    b.beam(knee,at(0,.165,.161),.011,brass)
    for(const s of [-1,1]){
      const elbow=at(.148*s,.105,.161)
      b.beam(knee,elbow,.007,brass)
      b.beam(elbow,at(.52*s,.153,.158),.008,bronze)
    }
    b.beam(at(0,.198,.169),at(0,.278,.081),.007,bronze)
    b.quad(at(-.14,.214,.149),at(-.108,.238,.121),at(.108,.238,.121),at(.14,.214,.149),soot)
  }
}

export function buildLampMetal(parent:Group,finish:Material,kind:'hanging'|'standing'|'panel'){
  const b=new Batch()
  if(kind==='panel'){
    turn(b,0,0,[[-.072,.163],[-.05,.206,brass],[-.034,.215],[.012,.164,blue],[.058,.09],
      [.066,.08,bronze],[.09,.064],[.091,0,blue]],16)
    for(let i=0;i<6;i++){
      const at=(r:number,h:number):XYZ=>[Math.cos(i*tau/6)*r,h,Math.sin(i*tau/6)*r]
      b.beam(at(.18,-.054),at(.119,-.145),.007,bronze)
      b.beam(at(.119,-.145),at(0,-.173),.007,bronze)
    }
  }else if(kind==='hanging'){
    swanNeck(b);cage(b,-.165,1.17,true)
  }else{
    standard(b,0,1.05);cage(b,0,1.29,false)
    turn(b,0,1.64,[[0,.016],[.044,.034,bronze],[.117,0,brass]],8)
  }
  b.attach(parent,finish)
  const mesh=parent.children.at(-1) as Mesh
  mesh.name='Forged frame'
  const geo=mesh.geometry
  geo.computeVertexNormals()
  const {color,normal,position,uv}=geo.attributes
  // Bake edge wear and directional fill once. Local projection keeps the tile
  // continuous across lathed rings instead of repeating it per polygon.
  for(let i=0;i<position.count;i++){
    const nx=normal.getX(i),ny=normal.getY(i),nz=normal.getZ(i)
    const grazing=Math.max(0,-.61*nx+.52*ny+.59*nz)
    const k=.48+.43*ny+.54*grazing+.74*grazing**8
    color.setXYZ(i,color.getX(i)*k,color.getY(i)*k,color.getZ(i)*k)
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
    uv.setXY(i,3.8*(Math.abs(nx)>.68?z:x),3.8*(Math.abs(ny)>.66?z:y))
  }
}
