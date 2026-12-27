import {
  AdditiveBlending, BufferGeometry, Color, DataTexture, DoubleSide, Float32BufferAttribute, Group,
  LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, RepeatWrapping, ShaderMaterial,
  Vector3, type Material,
} from 'three'
import { Batch, type XYZ } from '../batch.ts'
import { drainCenter, inletAxis, routeAt, smooth, tubeDiameter } from '../route.ts'

const tau=2*Math.PI
const hatchS=569
const nominal=3.05

// Три боковых сброса выходят из настоящих гильз в стенке чаши.
// Координаты общие с сетками падающей воды; основные лоток и падение вдоль −Z свободны.
export const spillRadius=20.8
export const poolSpills=[[-.12,2.1],[-1.24,2.9],[2.65,1.8]].map(([a,width])=>{
  const u=Math.cos(a),v=Math.sin(a)
  return {x:(spillRadius-.54)*u,y:-35.74,z:-525+(spillRadius-.54)*v,
    dx:-u,dz:-v,width,reach:1.55,bottom:-38.12}
})

function catchBasin(m:Batch){
  const pt=(a:number,r:number,y:number):XYZ=>[Math.cos(a)*r,y,-525+Math.sin(a)*r]
  for(let i=0;i<56;i++){
    const a=tau*i/56,b=tau*(i+1)/56
    if(Math.abs(Math.cos((a+b)*.5))<.32 && Math.sin(a)>0)continue
    const water=-38
    m.quad(pt(a,spillRadius,water+.52),pt(b,spillRadius,water+.52),pt(b,spillRadius,water-5),pt(a,spillRadius,water-5),i%7===0?0x303b43:0x27343e)
    m.quad(pt(a,spillRadius,water+.52),pt(a,spillRadius+.79,water+.58),pt(b,spillRadius+.79,water+.58),pt(b,spillRadius,water+.52),i%6===0?0x49545b:0x39464d)
    if(i%2===0)m.beam(pt(a,spillRadius-.15,water+.38),pt(a,spillRadius-.15,water-2.7),.12,0x353c3e)
    if(i%4===0){
      const theta=(a+b)*.5
      m.beam(pt(theta,spillRadius+.27,water+.58),pt(theta,spillRadius+.27,water+.83),.071,0x525656)
    }
  }
  for(const chute of poolSpills){
    const u=-chute.dx,v=-chute.dz
    const p=(rel:number,h:number,back:number):XYZ=>[chute.x-v*rel+u*back,chute.y+h,chute.z+u*rel+v*back]
    const w=chute.width/2
    m.quad(p(-w,0,0),p(w,0,0),p(w,0,2.0),p(-w,0,2.0),0x52636c)
    for(const dir of [-1,1]){
      m.quad(p(w*dir,0,0),p(w*dir,.38,0),p(w*dir,.66,2),p(w*dir,0,2),0x45535e)
      m.beam(p(w*dir,.38,0),p(w*dir,.66,2),.08,0x627075)
      m.beam(p((w-.12)*dir,-.07,.6),p((w-.12)*dir,-2.14,1.68),.16,0x384149)
    }
    m.quad(p(-w,-.02,1.9),p(w,-.02,1.9),p(w,1.48,1.9),p(-w,1.48,1.9),0x15222e)
    m.beam(p(-w-.2,1.6,1.91),p(w+.2,1.6,1.91),.22,0x515e62)
  }
}


// Под потоком труба поворачивает из наклонного колодца в горизонталь.
// Сечения перпендикулярны пути: это настоящий полый отвод, а не пересечение двух цилиндров.
function pipeSection(s:number,wide:boolean){
  if(wide && s<=535){
    const {z,y,bend}=inletAxis(s)
    const r=5.26+1.94*smooth(521,535,s)
    return {r,point(a:number,radius=r):XYZ{
      const v=radius*Math.sin(a)
      return [radius*Math.cos(a),y+v*Math.sin(bend),z-v*Math.cos(bend)]
    }}
  }
  const before=routeAt(s-.18),after=routeAt(s+.18),p=routeAt(s)
  const tangent=new Vector3(after.x-before.x,after.y-before.y,-.36).normalize()
  const across=new Vector3().crossVectors(tangent,new Vector3(0,1,0)).normalize()
  const up=new Vector3().crossVectors(across,tangent).normalize()
  const centre=new Vector3(p.x,p.y+1.7,-s)
  const t=Math.max(0,Math.min(1,(535-s)/15))
  const r=wide ? tubeDiameter*.5-.76*t*t : nominal+3.4*t*t
  return {r,point(a:number,radius=r):XYZ{
    const c=Math.cos(a)*radius,b=Math.sin(a)*radius
    return [centre.x+c*across.x+b*up.x,centre.y+c*across.y+b*up.y,centre.z+c*across.z+b*up.z]
  }}
}

function inletFloor(m:Batch,mouth:ReturnType<typeof pipeSection>){
  const p=(a:number,r:number,h:number):XYZ=>[Math.cos(a)*r,h,-drainCenter-Math.sin(a)*r]
  const bands=[
    [5.26,inletAxis(521).y],[5.7,-50.2],[6.8,-49.8],[7.2,-49.88],
    [10,-47.6],[16,-46.4],[spillRadius,-46.4],[spillRadius,-42.94],
  ]
  for(let j=0;j<64;j++){
    const a=j*tau/64,b=(j+1)*tau/64
    for(let k=1;k<bands.length;k++){
      const [r,y]=bands[k-1],[R,Y]=bands[k]
      const c=k<=3 ? (k===2&&j%4<2?0x87643d:0x334453) : (j%4===0?0x26323b:0x2a3940)
      m.quad(p(a,r,y),p(b,r,y),p(b,R,Y),p(a,R,Y),c)
    }
    // Join the 32-sided pipe exactly, even at the intermediate 64-sided rim vertices.
    if(j%2===0){
      const c=(j+2)*tau/64
      m.quad(mouth.point(a),p(b,5.26,bands[0][1]),mouth.point(c),mouth.point(a),0x253341)
      m.box(...p(a,6.23,-49.97),.19,.18,.19,0x74828a)
      m.beam(p(a,7.2,-49.78),p(a,10,-47.56),.11,0x43525b)
    }
    if(Math.sin((a+b)*.5)>-.92){
      const tint=j%3===0?0x273542:0x22303a
      m.quad(p(a,21.5,-37.55),p(b,21.5,-37.55),p(b,28,-37.36),p(a,28,-37.36),tint)
      m.quad(p(a,28,-37.36),p(b,28,-37.36),p(b,28,-48),p(a,28,-48),0x17232d)
      if(j%2===0){
        m.beam(p(a,22,-37.48),p(a,28,-37.34),.088,0x536068)
        m.beam(p(a,22,-37.46),p(a,22,-36.32),.07,0x485461)
      }
      m.beam(p(a,22,-36.34),p(b,22,-36.34),.052,0x717373)
    }
    if(j%4===0)m.beam(p(a,10,-47.54),p(a,16,-46.4),.12,0x455360)
  }
  // Seal the gap under the incoming channel and support the rim from below.
  m.box(0,-41.47,-504.74,14,6.65,1.55,0x233442)
  for(const sign of [-1,1]){
    for(let k=0;k<12;k++){
      const q=(n:number,x:number,dy:number):XYZ=>[sign*x,-17-21.06*n/12+dy,-456-49*n/12]
      m.quad(q(k,6,0),q(k,9,0),q(k+1,9,0),q(k+1,6,0),k%2?0x26323b:0x263039)
      m.beam(q(k,7.15,.02),q(k+1,7.15,.02),.08,0x43525b)
      m.beam(q(k,6.5,.03),q(k,9,.03),.083,0x485261)
      m.beam(q(k,8.92,0),q(k,8.92,1.3),.095,0x4e565b)
      m.beam(q(k,8.92,1.29),q(k+1,8.92,1.29),.084,0x565859)
    }
    // Wet lining on the inside of the existing channel parapet.
    for(let k=0;k<13;k++){
      const wall=(n:number,y:number):XYZ=>[sign*5.985,-17-21.06*n/13+y,-456-49*n/13]
      m.quad(wall(k,0),wall(k+1,0),wall(k+1,1.22),wall(k,1.22),k%2?0x29313a:0x252e37)
      m.beam(wall(k,.04),wall(k,1.22),.09,0x47515b)
      m.beam(wall(k,.78),wall(k+1,.78),.068,0x786753)
    }
    m.beam([sign*6.17,-15.78,-456],[sign*6.17,-36.84,-505],.43,0x414d55)
    m.beam([sign*6.17,-15.55,-456],[sign*6.17,-36.61,-505],.083,0x727b78)
  }
}

function skin(){
  // Бесшовный лист литья: раковины, тёмный сток по шву, прожилки извести и локальная коррозия.
  // Генерируется один раз; у полного шейдера затем только одна выборка на пиксель.
  const n=192, data=new Uint8Array(n*n*4)
  const hash=(x:number,y:number)=>{
    let v=Math.imul(x+1663,0x45d9f3b)^Math.imul(y+557,0x27d4eb2d)
    v=Math.imul(v^(v>>>15),0x2c1b3c6d)
    return ((v^(v>>>12))>>>0)/4294967296
  }
  const lattice=(u:number,v:number,cols:number,rows:number)=>{
    const x=u*cols,y=v*rows,ix=Math.floor(x),iy=Math.floor(y)
    const fx=x-ix,fy=y-iy,tx=fx*fx*(3-2*fx),ty=fy*fy*(3-2*fy)
    const h=(dx:number,dy:number)=>hash(((ix+dx)%cols+cols)%cols,((iy+dy)%rows+rows)%rows)
    return (h(0,0)*(1-tx)+h(1,0)*tx)*(1-ty)+(h(0,1)*(1-tx)+h(1,1)*tx)*ty
  }
  for(let y=0;y<n;y++) for(let x=0;x<n;x++){
    const u=x/n,v=y/n
    const spots=lattice(u,v,10,7), grain=hash(x,y), pit=lattice(u,v,41,26)
    const striation=lattice(u+spots*.025,v,45,4)
    const rust=Math.max(0,(lattice(u,v,5,3)+.36*spots+.15*grain-.84)*1.75)
    const lime=Math.min(.65,Math.max(0,(striation-.64)*2.1)*(.35+spots))
    const pore=pit>.68 && grain>.58 ? -20 : 0
    const b=54+29*spots+11*striation+13*(grain-.5)+pore
    const i=4*(y*n+x)
    data[i]=b+43*rust+32*lime
    data[i+1]=b+7+3*rust+25*lime
    data[i+2]=b+6-15*rust+21*lime
    data[i+3]=255
  }
  const tex=new DataTexture(data,n,n)
  tex.wrapS=tex.wrapT=RepeatWrapping
  tex.minFilter=LinearMipmapLinearFilter; tex.magFilter=LinearFilter
  tex.generateMipmaps=true; tex.needsUpdate=true
  return tex
}

function shellGeometry(station:Station,start:number){
  const faces=32, rings=66
  const p:number[]=[],uv:number[]=[],indices:number[]=[]
  let distance=0
  let prev=new Vector3(...station(start).point(0,0))
  for(let i=0;i<=rings;i++){
    const s=start+(574.1-start)*i/rings,section=station(s)
    const center=new Vector3(...section.point(0,0))
    distance+=center.distanceTo(prev)
    prev=center
    for(let j=0;j<=faces;j++){
      p.push(...section.point(tau*j/faces))
      uv.push(j/faces,distance)
      if(i && j) {
        const d=i*(faces+1)+j,a=d-faces-2,b=a+1,c=d-1
        indices.push(a,b,d,a,d,c)
      }
    }
  }
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(p,3))
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  geo.computeBoundingSphere()
  return geo
}

function addStatic(root:Group,name:string,b:Batch,m:Material){
  b.attach(root,m)
  const mesh=root.children[root.children.length-1]
  mesh.name=name
}

// Уплотнительное кольцо и коническая фаска отлиты вместе. Оси всех фланцев
// повторяют изгиб водовода, а не остаются вертикальными при падении.
type Station=(s:number)=>ReturnType<typeof pipeSection>
function flange(station:Station,batch:Batch,s:number,width:number,proud:number,main:number,bolts:boolean){
  const a=station(s-width*.5),b=station(s+width*.5),c=station(s),n=32
  const lip=c.r-proud
  for(let j=0;j<n;j++){
    const ang=j/n*tau,next=(j+1)/n*tau
    const aa=a.point(ang,a.r+.09),ab=a.point(next,a.r+.09)
    const ba=b.point(ang,b.r+.09),bb=b.point(next,b.r+.09)
    const ca=c.point(ang,lip),cb=c.point(next,lip)
    batch.quad(aa,ab,cb,ca,main)
    batch.quad(ca,cb,bb,ba,j%11===2?0x493e37:0x273b4b)
    if(bolts && j%2===0){
      const k=c.point(ang,lip-.015)
      batch.box(...k,.084,.085,.098,j%6===0?0x6a513e:0x405266)
    }
  }
}

// Полукруглая задвижка. Неровный эмалевый кант, заклёпки и рёбра жёсткости
// едут вместе с каждой половиной в боковой карман. Вода проходит в открытый просвет.
function shutter(side:-1|1,material:Material){
  const g=new Group(),sheet=new Batch(),r=2.90
  const start=side<0 ? Math.PI/2 : -Math.PI/2
  const point=(a:number,radius:number,z:number):XYZ=>[radius*Math.cos(a),radius*Math.sin(a),z]
  for(let j=0;j<20;j++){
    const a=start+Math.PI*j/20,b=start+Math.PI*(j+1)/20
    const face=j%6===1?0x354854:0x32424e
    sheet.quad([0,0,.115],point(a,r-.38,.115),point(b,r-.38,.115),[0,0,.115],face)
    sheet.quad(point(a,r-.38,.115),point(a,r-.25,.23),point(b,r-.25,.23),point(b,r-.38,.115),0x465b63)
    sheet.quad(point(a,r-.25,.23),point(a,r-.10,.23),point(b,r-.10,.23),point(b,r-.25,.23),j%3===0?0x56493d:0x3c5059)
    sheet.quad(point(a,r-.10,.23),point(a,r,.095),point(b,r,.095),point(b,r-.10,.23),0x253339)
    sheet.quad(point(a,r,.095),point(a,r,-.16),point(b,r,-.16),point(b,r,.095),0x15242c)
    sheet.quad([0,0,-.16],point(b,r,-.16),point(a,r,-.16),[0,0,-.16],face)
    if(j%2===0)sheet.box(...point((a+b)*.5,r-.18,.241),.102,.095,.044,0x697176)
  }
  sheet.box(side*.044,0,.117,.088,5.70,.22,side<0?0x202c33:0x41545d)
  for(const yy of [-1.57,0,1.57]){
    const end=Math.sqrt((r-.58)**2-yy*yy)
    sheet.beam([side*.20,yy,.17],[side*end,yy,.17],.12,0x52636c)
    sheet.beam([side*.21,yy-.105,.17],[side*end,yy-.105,.17],.045,0x222f3b)
  }
  for(const sign of [-1,1]){
    sheet.beam([side*.26,sign*.84,.14],[side*1.72,sign*1.45,.14],.09,0x42545b)
    sheet.box(side*.29,sign*.82,.23,.21,.23,.09,0x685544)
    sheet.box(side*1.83,sign*.42,.16,.29,.12,.19,0x43515e)
  }
  addStatic(g,'gate-plating',sheet,material)
  g.name='intake-shutter-'+(side<0?'left':'right')
  return g
}

export function createPoolIntake(through=false) {
  const root=new Group()
  root.name='water-intake'
  root.visible=false
  const texture=skin()
  const clock={value:0}
  const wall=new ShaderMaterial({
    side:DoubleSide, uniforms:{sheet:{value:texture},clock},
    vertexShader:`
      varying vec2 coord; varying vec3 worldPos;
      void main(){
        coord=uv; worldPos=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(worldPos,1.);
      }`,
    fragmentShader:`
      uniform sampler2D sheet; uniform float clock; varying vec2 coord; varying vec3 worldPos;
      void main(){
        float a=coord.x*6.2831853, d=coord.y;
        vec3 plate=texture2D(sheet,vec2(coord.x*4.,d*.183)).rgb;
        float seam=abs(fract(coord.x*8.+.5)-.5);
        float thread=smoothstep(.011,.026,seam);
        float blue=pow(max(0.,cos(a-.91)),5.);
        float joint=1.-.25*exp(-abs(fract(d*.23+.5)-.5)*26.);
        float roll=.78+.22*sin(d*.73+1.1*cos(a*3.));
        float shimmer=.024*sin(d*1.48+clock*.58+1.6*sin(a*7.+d*.44))
                     +.017*sin(d*2.7-clock*.47+a*12.);
        vec3 c=plate*vec3(.31,.43,.53)*mix(.56,1.,thread)*joint;
        c+=plate*vec3(.16,.76,1.38)*blue*roll;
        c+=vec3(.03,.16,.24)*(shimmer+max(0.,shimmer))*blue;
        float range=length(cameraPosition-worldPos);
        c=mix(c,vec3(.026,.054,.083),smoothstep(8.,45.,range)*.83);
        gl_FragColor=vec4(c,1.);
      }`,
  })
  const steel=new MeshBasicMaterial({vertexColors:true,side:DoubleSide})
  const glass=new MeshBasicMaterial({vertexColors:true,toneMapped:false})
  const glow=new MeshBasicMaterial({color:new Color('#3476bc'),transparent:true,opacity:.13,
    blending:AdditiveBlending,depthWrite:false,side:DoubleSide})
  const station:Station=s=>pipeSection(s,through)
  const tube=new Mesh(shellGeometry(station,through?521:519),wall)
  tube.name='intake-shell'
  root.add(tube)
  const hardware=new Batch(), light=new Batch(), haze=new Batch()
  catchBasin(hardware)
  // Горловина под воронкой: массивный раструб со сменными секторами и стяжками.
  if(through)inletFloor(hardware,station(521))
  else flange(station,hardware,519.3,.85,.25,0x566064,true)
  flange(station,hardware,521.5,.57,.21,0x424e57,true)
  for(const s of [525,529.4,534,538.3,542.8,547.5,552,556.6,561.2,565.8,568.53,569.55,573.78]){
    flange(station,hardware,s,s>568?.32:.20,s>568?.22:.12,s>568?0x4c5c61:0x384a54,true)
  }
  const hpos=(s:number,da=0,dr=0)=>{
    const st=station(s),a=.91+da+.035*Math.sin((s-529)*.41)
    const sag=.051*(1-Math.cos((s-529)*1.65))
    return st.point(a,st.r-.15-sag+dr)
  }
  for(let i=0;i<78;i++){
    const s=523+i*.655, e=s+.655, p=hpos(s),q=hpos(e)
    hardware.beam(hpos(s,.027,.028),hpos(e,.027,.028),.068,0x28313c)
    light.beam(p,q,.045,i%17===2?0x95c6f4:0xa8d8ff)
    haze.beam(p,q,.086,0x65b5ff)
    if(i%4===0){
      hardware.beam(hpos(s,-.043,.03),hpos(s,.052,.03),.048,0x48515a)
      hardware.beam(hpos(s,.05,.03),hpos(s,.05,.17),.042,0x476075)
    }
    // Левый тёмный шов с редкими разгрузочными серьгами — ориентир в обратную сторону.
    if(i>10){
      const a=station(s),b=station(e)
      hardware.beam(a.point(3.30,a.r-.05),b.point(3.30,b.r-.05),.068,0x403b37)
      if(i%7===0)hardware.beam(a.point(3.26,a.r-.06),a.point(3.35,a.r-.06),.039,0x5c6166)
    }
  }
  if(!through){
    // Небольшой ответвитель от световода приходит именно в корпус кнопки.
    const ctrl=station(567.4),switchPos=ctrl.point(.023,2.60)
    for(let j=0;j<11;j++){
      const a=.91-j*.083,b=a-.083
      hardware.beam(ctrl.point(a,2.85),ctrl.point(b,2.85),.040,0x596573)
    }
    hardware.box(switchPos[0]+.15,switchPos[1],switchPos[2],.32,.68,.52,0x283b48)
    hardware.box(switchPos[0]-.025,switchPos[1],switchPos[2],.07,.54,.39,0x536575)
    for(const sign of [-1,1]) for(const dir of [-1,1])hardware.box(switchPos[0]-.072,switchPos[1]+sign*.22,switchPos[2]+dir*.15,.039,.037,.037,0x7994a2)
    const indicator=new Batch()
    indicator.box(switchPos[0]-.075,switchPos[1]-.015,switchPos[2],.085,.15,.15,0x89d7ff)
    indicator.box(switchPos[0]-.073,switchPos[1]+.14,switchPos[2],.044,.027,.16,0x477f9b)
    addStatic(root,'intake-call-button',indicator,glass)
  }
  const frame=station(hatchS),rho=frame.r-.07
  for(let j=0;j<32;j++){
    const a=j*tau/32,b=(j+1)*tau/32
    hardware.quad(frame.point(a,rho+.19),frame.point(b,rho+.19),frame.point(b,rho-.17),frame.point(a,rho-.17),j%4===0?0x59626a:0x3e505e)
  }
  addStatic(root,'intake-ironwork',hardware,steel)
  addStatic(root,'intake-phosphor',light,glass)
  addStatic(root,'intake-hose-sheath',haze,glow)
  const hatch=routeAt(hatchS),leaves=through ? [] : [shutter(-1,steel),shutter(1,steel)]
  for(const leaf of leaves){leaf.position.set(hatch.x,hatch.y+1.7,-hatchS);root.add(leaf)}
  return {
    root,
    update(time:number,opening:number,s:number,reduced:boolean) {
      root.visible=s>=(through?454:481) && s<625
      if(!root.visible)return
      clock.value=reduced?0:time
      if(through){
        steel.color.setScalar(smooth(454,478,s))
        return
      }
      const t=Math.max(0,Math.min(1,opening)),shift=t*t*(3-2*t)*3.11
      leaves[0].position.x=hatch.x-shift
      leaves[1].position.x=hatch.x+shift
    },
    dispose(){
      root.traverse(o=>{if(o instanceof Mesh)o.geometry.dispose()})
      texture.dispose(); wall.dispose(); steel.dispose(); glass.dispose(); glow.dispose()
    },
  }
}
