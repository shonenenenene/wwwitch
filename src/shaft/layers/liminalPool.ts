import { Color, Group, Mesh } from 'three'
import { Batch, type XYZ } from '../batch.ts'
import { routeAt } from '../poolRoute.ts'
import { attachPoolPhoto, poolFinish, poolSurface } from './liminalPoolMaterial.ts'

const near=574, far=812, left=-64, right=42, floor=-104, roof=-42, tau=2*Math.PI
const tile=0xe7eeeb, stripe=0x5e8294, joint=0x50646a, metal=0x84a4ac, silver=0xc6d2d0
const fan={x:left,s:701,y:-73,r:22,guardX:-62.35} as const
const tileRepeat=6.4
const wallX=(side:number)=>side<0?left:right
type Loc=(u:number,v:number,depth?:number)=>XYZ

// Keep the full-size tile phase across a round aperture and the adjoining uninterrupted wall.
function tiles(b:Batch,loc:Loc,points:readonly [number,number][],colour=tile,pitch=tileRepeat){
  b.patchPolygon(points.map(([u,v])=>[loc(u,v),u/pitch,-v/pitch]),[0,0,1024,1024],colour)
}
function rect(b:Batch,loc:Loc,u0:number,v0:number,u1:number,v1:number,colour=tile){
  if(u1<=u0 || v1<=v0)return
  // Clip manageable patches at oblique camera angles, using identical world UVs
  // on either side of every join. These quads still render as one vertex batch.
  const du=(u1-u0)/Math.ceil((u1-u0)/15),dv=(v1-v0)/Math.ceil((v1-v0)/15)
  for(let u=u0;u<u1-.001;u+=du)for(let v=v0;v<v1-.001;v+=dv){
    const bU=Math.min(u+du,u1),bV=Math.min(v+dv,v1)
    tiles(b,loc,[[u,v],[bU,v],[bU,bV],[u,bV]],colour)
  }
}

function annularPatch(b:Batch,loc:Loc,cx:number,cy:number,rad:number){
  const pt=(a:number,square:boolean):[number,number]=>{
    const c=Math.cos(a),s=Math.sin(a), r=square?rad/Math.max(Math.abs(c),Math.abs(s)):rad
    return [cx+c*r,cy+s*r]
  }
  for(let i=0;i<64;i++){
    const a=i*tau/64,k=(i+1)*tau/64
    tiles(b,loc,[pt(a,false),pt(a,true),pt(k,true),pt(k,false)])
  }
}
function wallBand(b:Batch,loc:Loc,holes:readonly {u:number,v:number,r:number}[],u0:number,u1:number){
  let start=u0
  for(const {u,v,r} of holes){
    rect(b,loc,start,floor,u-r,roof)
    rect(b,loc,u-r,floor,u+r,v-r)
    rect(b,loc,u-r,v+r,u+r,roof)
    annularPatch(b,loc,u,v,r)
    start=u+r
  }
  rect(b,loc,start,floor,u1,roof)
}

function casing(iron:Batch,inner:Batch,guard:Batch,glow:Batch){
  const {s,y,x,r,guardX}=fan
  const p=(a:number,radius:number,depth:number):XYZ=>[x+depth,y+Math.cos(a)*radius,-s+Math.sin(a)*radius]
  for(let i=0;i<80;i++){
    const a=i*tau/80,b=(i+1)*tau/80
    const band=(batch:Batch,ra:number,da:number,rb:number,db:number,c:number)=>{
      batch.quad(p(a,ra,da),p(b,ra,da),p(b,rb,db),p(a,rb,db),c,1.3,1)
    }
    band(iron,r+.92,.04,r+.73,1.18,0x89969a)
    band(iron,r+.73,1.18,r+.23,1.48,i%10===1?0xb49071:0x89938c)
    band(iron,r+.23,1.48,r-.32,1.48,0xb0a38b)
    band(iron,r-.32,1.48,r-.76,.58,0x58686a)
    band(iron,r-.76,.58,r-.64,-5.7,0x61716d)
    band(inner,r-.64,-5.7,0,-6.4,0x1d343c)
    if(i%2===0)iron.box(...p(a,r+.44,1.53),.23,.25,.25,0xc0ad8e)
    if(i%10<2)band(glow,r+.22,1.60,r+.32,1.60,0x80a7af)
    if(i%20===0)iron.beam(p(a,.85,-5.22),p(a,r-.60,-5.22),.6,0x627775)
    // A readable protective catwalk screen, not concentric rings hiding the blades.
    const d=guardX-x-.131
    for(const rad of [r*.46,r*.75,r*.964])guard.beam(p(a,rad,d),p(b,rad,d),.13,0x546a70)
    if(i%8===0)guard.beam(p(a,r*.115,d),p(a,r-.38,d),.105,0x627278)
  }
  guard.box(guardX-.13,y,-s,.26,.55,2*r-.85,0x52636c)
  for(const yy of [-.68,.68]){
    const span=r*Math.sqrt(1-yy*yy)-.35
    guard.box(guardX-.16,y+r*yy,-s,.31,.16,2*span,0x597077)
  }
}

function rotor(m:Batch,r:number){
  const p=(a:number,radius:number,x:number):XYZ=>[x,Math.cos(a)*radius,Math.sin(a)*radius]
  for(let i=0;i<32;i++){
    const a=tau*i/32,b=tau*(i+1)/32
    m.quad(p(a,0,1.15),p(b,r*.105,1.07),p(a,r*.105,1.07),p(a,0,1.15),0xacafa7)
    m.quad(p(a,r*.105,1.07),p(b,r*.105,1.07),p(b,r*.19,.22),p(a,r*.19,.22),0xaba395)
    m.quad(p(a,r*.19,.22),p(b,r*.19,.22),p(b,r*.21,-1.27),p(a,r*.21,-1.27),0x737973)
    if(i%2===0)m.box(...p(a,r*.11,1.11),.28,.25,.25,0x887663)
  }
  for(let i=0;i<3;i++){
    const a=tau*i/3
    const profile=(u:number,v:number,back=false)=>{
      const sweep=a-.32*u-.73*u*u
      const chord=.19+.58*Math.pow(Math.sin(u*Math.PI*.93),.63)
      const width=chord*(v-.53)
      const thick=back?.29+.33*Math.sin(u*Math.PI):0
      return p(sweep+width,r*(.176+.766*u)+(v-.5)*Math.sin(u*Math.PI)*1.5,
        .21+(.85*(1-u)+.28)*Math.sin((v-.2)*Math.PI)-.90*(v-.15)-1.0*u-thick)
    }
    for(let j=0;j<14;j++){
      const u=j/14,v=(j+1)/14
      for(let k=0;k<4;k++){
        const w=k/4,h=(k+1)/4
        const vertex=(t:number,c:number,back=false):[XYZ,number,number]=>[profile(t,c,back),t*6.1+i*.7,-c*(1.9+t*2.7)]
        const image=[0,0,1024,1024]
        m.patchPolygon([vertex(u,w),vertex(v,w),vertex(v,h),vertex(u,h)],image,
          [0xb5a497,0xb5aa9a,0xa19788,0x8e8173][k])
        m.patchPolygon([vertex(u,h,true),vertex(v,h,true),vertex(v,w,true),vertex(u,w,true)],image,
          k<2?0xa89887:0x8e8173)
      }
      for(const edge of [0,1])
        m.quad(profile(u,edge),profile(v,edge),profile(v,edge,true),profile(u,edge,true),edge?0x846b51:0xc0b29d,.42,.55)
    }
    for(let k=0;k<4;k++){
      const u=k/4,v=(k+1)/4
      m.quad(profile(1,u),profile(1,v),profile(1,v,true),profile(1,u,true),0xb29677,.45,.6)
    }
  }
}

function pressureTrunk(iron:Batch,saddle:Batch,glow:Batch){
  // The cast outlet emerges from the tail race below the impeller and meets the
  // eastern pump manifold on the x=0 coupling. Leave the water above it free to swim.
  const y=-96.5,z=-701
  const sleeve=(x0:number,x1:number,r0:number,r1:number,base:number,n=28)=>{
    for(let i=0;i<n;i++){
      const a=i*tau/n,b=(i+1)*tau/n
      const p=(x:number,r:number,t:number):XYZ=>[x,y+r*Math.cos(t),z+r*Math.sin(t)]
      const colour=(t:number)=>new Color(base).multiplyScalar(.50+.50*(.5+.5*Math.cos(t))).getHex()
      iron.quad(p(x0,r0,a),p(x1,r1,a),p(x1,r1,b),p(x0,r0,b),[colour(a),colour(a),colour(b),colour(b)],(x1-x0)*.34,.32)
    }
  }
  sleeve(left,-59,4.0,2.52,0x909188)
  sleeve(-59,0,2.35,2.35,0x849084)
  for(const x of [-59,-48,-36,-24,-12,-.32]){
    sleeve(x-.30,x,2.62,2.69,0xb58a69)
    sleeve(x,x+.30,2.69,2.62,0x837970)
    for(let k=0;k<12;k++){
      const a=k*tau/12
      saddle.box(x+.305,y+2.55*Math.cos(a),z+2.55*Math.sin(a),.18,.19,.19,0xb59a7d)
    }
    if(x<-2) {
      saddle.box(x,floor+1.85,z,1.0,3.7,1.15,0x535f60)
      saddle.box(x,floor+.24,z,1.64,.48,1.81,0x666d66)
      glow.box(x+.3,y+1.44,z+2.04,.60,.05,.058,0x8ea1a0)
    }
  }
}

// Precast depth gauges in dark glazed mosaic: the same measure recurs in each bay.
// Built into the trim batch (no transparent decals, fonts or additional GPU draw).
function depthGauges(stone:Batch,side:number,s:number){
  const grid:Record<string,string[]>={0:['111','101','101','101','111'],1:['010','110','010','010','111'],
    2:['111','001','111','100','111'],3:['111','001','111','001','111'],4:['101','101','111','001','001'],5:['111','100','111','001','111']}
  const wall:Loc=(u,y)=>[wallX(side)-side*.075,y,-s+side*u]
  const ink=0x456579,bone=0xd4ded8
  const mark=(a:number,y:number,b:number,h:number,c:number)=>rect(stone,wall,a,y,b,y+h,c)
  // 0 m is the soffit of the basin; each long slash marks ten metres below it.
  for(let d=5;d<=55;d++){
    const y=roof-d
    mark(-1.73,y,-1.73+(d%10===0?1.39:d%5===0?.85:.34),d%10===0?.25:.12,ink)
    if(d%10!==0)continue
    for(const [i,digit] of [...String(d)].entries()){
      const cell=.345, matrix=grid[digit]
      for(let j=0;j<5;j++)for(let k=0;k<3;k++){
        if(matrix[j][k]!=='1')continue
        const u=.13+(i*4+k)*cell
        mark(u,y+.19+(2-j)*cell,u+cell,cell,ink)
      }
    }
    mark(-1.77,y+.34,-.42,.09,bone)
  }
}

function fitout(stone:Batch,steel:Batch,glow:Batch){
  for(const side of [-1,1]){
    const x=wallX(side),wall:Loc=(s,y,d=0)=>[x-side*d,y,-s]
    for(const s of (side>0?[598,728,794]:[610,661,748]))depthGauges(stone,side,s)
    const row=side<0?586:598
    for(let s=row;s<=806;s+=24){
      for(const [y,len] of [[-55,2.3],[-81,1.15]]){
        if(side<0 && Math.hypot(s-fan.s,y-fan.y)<fan.r+2)continue
        const P=(u:number,v:number,d:number)=>wall(s+u,y+v,d)
        steel.box(...P(0,0,.12),.24,.49,len+.33,0x536673)
        steel.box(...P(0,.27,.25),.38,.09,len+.47,0xacb7aa)
        glow.box(...P(0,0,.30),.13,.18,len,0xc9f0ee)
        for(const u of [-.40,.40])steel.box(...P(u*len,0,.40),.06,.25,.043,0x657879)
      }
      // Fixtures are wired in rows rather than floating. Leave the duct apertures clear.
      if(side>0 || Math.hypot(s+.75-fan.s,-54-fan.y)>fan.r+2){
        steel.box(...wall(s+.75,-53.9,.05),.09,2.0,.085,0x768b8b)
        steel.box(...wall(s+.75,-52.81,.12),.19,.25,.26,0x858f86)
      }
    }
    for(const y of [-48.3,-49.0,-89.1]){
      const half=Math.sqrt(Math.max(0,(fan.r+.97)**2-(y-fan.y)**2))
      const pieces=side<0 && half>0?[[near,fan.s-half],[fan.s+half,far]]:[[near,far]]
      for(const [a,b] of pieces)stone.box(...wall((a+b)/2,y,.034),.072,.41,b-a,stripe,tileRepeat)
    }
    for(const s of (side>0?[606,662,727,797]:[595,659,747,797])){
      const xpad=x-side*.55
      // Twin hooked stainless rails and rungs, an ordinary pool ladder at an impossible depth.
      for(const off of [-.43,.43]){
        const a:XYZ=[xpad,-101.7,-s+off],b:XYZ=[xpad,-74.7,-s+off]
        steel.beam(a,b,.055,silver)
        let prev=b
        for(let k=1;k<=8;k++){
          const a=Math.PI*k/8
          const next:XYZ=[xpad+side*.24*(1-Math.cos(a)),-74.7+.53*Math.sin(a),-s+off]
          steel.beam(prev,next,.061,silver);prev=next
        }
        for(const hh of [-100.8,-84.4,-77.4]){
          steel.beam([x-side*.06,hh,-s+off],[xpad,hh-.10,-s+off],.085,metal)
        }
      }
      for(let h=-101.22;h<=-75.3;h+=.40)
        steel.beam([xpad,h,-s-.43],[xpad,h,-s+.43],.052,metal)
    }
    // Deep blue tile lanes, T-marks at their terminal ends and shallow scuppers.
    for(const xline of [9,31]){
      const line=xline*side
      stone.box(line,floor+.022,-692.5,.51,.04,222,0x426279,tileRepeat)
      for(const s of [581.5,803.5])stone.box(line,floor+.023,-s,3.2,.041,.5,0x426279,2.88)
    }
    for(const s of [605,662,726,795]){
      const hx=x-side*4.4
      steel.box(hx,floor+.054,-s,.79,.073,2.64,0x344c51)
      for(let i=0;i<10;i++)steel.box(hx,floor+.105,-s-1.16+i*.25,.73,.038,.07,0x8e9e9a)
    }
  }
  // Repetitive overhead coffers give the ceiling a readable cross-section.
  for(let s=596;s<805;s+=18){
    stone.box((left+right)/2,roof-.25,-s,right-left,.5,.66,0xbfc6bf,tileRepeat)
  }
  // Two low service bands for ceiling lights, suspended flush with the ceiling.
  for(const x of [-30,16])stone.box(x,roof-.25,-693,2.3,.5,238,0xaab9b6,tileRepeat)
}

export function createLiminalPool(){
  const root=new Group();root.name='pool-hall'
  const seconds={value:0}
  const tileMap=poolSurface('ceramic'),ironMap=poolSurface('iron')
  const ceramic=poolFinish(tileMap,seconds)
  const rusty=poolFinish(ironMap,seconds),steel=poolFinish(null,seconds),glow=poolFinish(null,seconds,true)
  const photos=[attachPoolPhoto(ceramic,'pool-tile-photo'),attachPoolPhoto(rusty,'pump-metal-photo')]
  const shell=new Batch(),rim=new Batch(),scrap=new Batch(),fittings=new Batch(),lamps=new Batch()
  const guard=new Batch(),trunk=new Batch()
  const mouth=routeAt(near),leave=routeAt(far)
  const port=(s:number):Loc=>(x,y)=>[x,y,-s]
  wallBand(shell,port(near),[{u:mouth.x,v:mouth.y+1.7,r:3.05}],left,right)
  const lock=port(far), exitX=leave.x, exitY=leave.y+1.7, half=Math.max(12,leave.width)/2
  rect(shell,lock,left,floor,exitX-half,roof)
  rect(shell,lock,exitX+half,floor,right,roof)
  rect(shell,lock,exitX-half,floor,exitX+half,exitY-5)
  rect(shell,lock,exitX-half,exitY+5,exitX+half,roof)
  for(const x of [exitX-half-.27,exitX+half+.27]){
    rim.box(x,exitY,-far+.19,.48,10.96,.43,stripe,tileRepeat)
    fittings.box(x,exitY,-far+.43,.18,4.7,.095,joint)
    lamps.box(x,exitY+.7,-far+.49,.08,1.32,.08,0xa5dbd9)
  }
  for(const dy of [-1,1])rim.box(exitX,exitY+dy*5.25,-far+.19,half*2+.99,.48,.43,stripe,tileRepeat)
  for(const y of [floor,roof])rect(shell,(x,s)=>[x,y,-s],left,near,right,far,y===floor?0xc2cec9:0xe1e4dc)
  wallBand(shell,(s,y)=>[left,y,-s],[{u:fan.s,v:fan.y,r:fan.r}],near,far)
  rect(shell,(s,y)=>[right,y,-s],near,floor,far,roof)
  casing(scrap,fittings,guard,lamps)
  pressureTrunk(trunk,fittings,lamps)
  fitout(rim,fittings,lamps)
  for(const [batch,material,name] of [[shell,ceramic,'ceramic'],[rim,ceramic,'mosaic-trim'],
    [scrap,rusty,'castings'],[fittings,steel,'fittings'],[guard,steel,'impeller-grille'],
    [trunk,rusty,'pressure-trunk'],[lamps,glow,'sconces']] as const){
    batch.attach(root,material);root.children.at(-1)!.name='pool-'+name
  }
  const hub=new Group();hub.name='pool-rotor-main';hub.userData.blades=3
  const wheel=new Batch();rotor(wheel,fan.r);wheel.attach(hub,rusty)
  hub.position.set(fan.x-1.42,fan.y,-fan.s)
  root.add(hub)
  root.visible=false
  return {
    root,
    update(time:number,s:number,reduced:boolean){
      root.visible=s>542 && s<900
      if(!root.visible)return
      for(const photo of photos)photo.show()
      seconds.value=reduced?0:time
      hub.rotation.x=.84+(reduced?0:time*.163)
    },
    dispose(){
      root.traverse(o=>{if(o instanceof Mesh)o.geometry.dispose()})
      for(const m of [ceramic,rusty,steel,glow])m.dispose()
      for(const photo of photos)photo.dispose()
      tileMap.dispose();ironMap.dispose()
    },
  }
}
