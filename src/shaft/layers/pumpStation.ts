import {
  Color, DataTexture, DoubleSide, Group, InstancedMesh, LinearFilter, LinearMipmapLinearFilter,
  Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, RepeatWrapping, Sphere,
  SRGBColorSpace, TextureLoader, Vector3, type BufferGeometry, type Texture,
} from 'three'
import { Batch, type XYZ } from '../batch.ts'
import { pumpStationPrint } from './pumpStationPrint.ts'
import { buildPumpInfrastructure } from './pumpStationInfrastructure.ts'
import { buildOutletBypass } from './pumpStationBypass.ts'

export type PumpStationPose = Readonly<{outer:number,inner:number,flood:number,outlet?:number}>
// Coordinates inside the miniature station: local +X goes through its two hatches,
// +Z faces the service bench, -Z the open transmission. X=0 is the outside hatch.
const hull=0x536568, oxid=0x815b48, dark=0x26373e, iron=0x536168, steel=0x9bada8
const cream=0xc4bda1, safety=0xb4a267, gasket=0x203034, turn=Math.PI*2
const floorY=-73.3
const from=(p:XYZ)=>new Vector3(...p)
const xyz=(v:Vector3)=>v.toArray() as XYZ

function tube(batch:Batch,a:XYZ,b:XYZ,r:number,colour:number,n=12,cap=true){
  const u=from(a),v=from(b),axis=v.clone().sub(u).normalize()
  const ref=Math.abs(axis.y)>.9?new Vector3(1,0,0):new Vector3(0,1,0)
  const right=ref.cross(axis).normalize(),up=axis.clone().cross(right)
  const corners=(k:number)=>{
    const t=k*turn/n,normal=right.clone().multiplyScalar(Math.cos(t)).addScaledVector(up,Math.sin(t))
    return {p:xyz(u.clone().addScaledVector(normal,r)),q:xyz(v.clone().addScaledVector(normal,r)),normal}
  }
  for(let i=0;i<n;i++){
    const c=corners(i),d=corners(i+1)
    const illumination=.79+.17*c.normal.y-.09*c.normal.x+.04*c.normal.z
    const tint=new Color(colour).multiplyScalar(illumination).getHex()
    batch.quad(c.p,d.p,d.q,c.q,tint)
    if(cap) {
      batch.quad(a,c.p,d.p,a,tint)
      batch.quad(b,d.q,c.q,b,tint)
    }
  }
}

function gasketLine(b:Batch,p:XYZ[],r:number,shade:number){
  for(let i=1;i<p.length;i++){
    tube(b,p[i-1],p[i],r,shade,9,false)
    if(i<p.length-1){
      const a=from(p[i-1]),v=from(p[i]),axis=v.clone().sub(a).normalize()
      tube(b,xyz(v.clone().addScaledVector(axis,-r*.68)),xyz(v.clone().addScaledVector(axis,r*.18)),r*1.1,iron,10)
    }
  }
}

// Baked broad wear and tiny stippling shared by the shell, machinery and leaves.
function patina(){
  const n=96,rgba=new Uint8Array(n*n*4)
  let seed=9103
  for(let y=0;y<n;y++) for(let x=0;x<n;x++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const grit=seed/4294967296
    const streak=Math.max(0,Math.sin(x*turn/n*7+Math.sin(y*turn/n)*.65)-.72)
    const k=232+grit*20-streak*40
    rgba.set([k,k-streak*12,k-streak*14,255],(y*n+x)*4)
  }
  const tex=new DataTexture(rgba,n,n)
  tex.magFilter=LinearFilter;tex.minFilter=LinearMipmapLinearFilter;tex.generateMipmaps=true
  tex.wrapS=tex.wrapT=RepeatWrapping;tex.needsUpdate=true
  return tex
}

function pressureHull(b:Batch,bright:Batch){
  // Wet lock and larger dry sidecar are separately sealed. No sill above floor level.
  b.box(2.78,-.16,0,5.75,.32,6.12,hull)
  b.box(9.26,-.17,-1.5,7.76,.34,23.0,iron)
  b.box(2.78,6.25,0,5.85,.30,6.15,hull)
  b.box(9.27,6.27,-1.50,7.76,.34,23.1,hull)
  for(const z of [-3.04,3.04]) b.box(2.76,3.03,z,5.68,6.06,.16,hull)
  b.box(13.02,3.05,-1.5,.20,6.10,23.02,0x71817c)
  for(const z of [-13.03,10.03]) b.box(9.26,3.05,z,7.72,6.10,.20,hull)
  // Outer and inner wall have actual through-holes, not a hatch drawn on an unbroken wall.
  for(const [x,lo,hi] of [[0,-3.04,3.04],[5.5,-13.02,10.02]]){
    b.box(x,3.05,(lo-2.04)/2,.18,6.10,-2.04-lo,hull)
    b.box(x,3.05,(hi+2.04)/2,.18,6.10,hi-2.04,hull)
    b.box(x,5.98,0,.20,.25,4.18,hull)
    for(const z of [-2.08,2.08]){
      b.box(x,2.91,z,.44,5.83,.12,iron)
      b.box(x-.15,2.9,z,.20,5.78,.07,gasket)
      for(let y=.32;y<5.85;y+=.55) b.box(x-.234,y,z,.045,.09,.11,steel)
    }
    b.box(x,5.84,0,.5,.13,4.33,steel)
    b.box(x,6.04,0,.84,.18,5.3,dark)
    bright.box(x-.441,6.02,0,.04,.055,3.30,0x91c8d3)
  }
  // Deck plate joints with a low sawtooth texture. Lock drains flank the route.
  for(let z=-12.0;z<=9.4;z+=1.36) b.box(9.25,.004,z,7.52,.008,.023,0x424e50)
  for(const z of [-2.49,2.49]){
    b.box(2.78,.015,z,5.17,.03,.35,dark)
    for(let x=.32;x<5.32;x+=.23)b.box(x,.042,z,.046,.026,.29,steel)
  }
  for(let y=1.5;y<=5.2;y+=1.43) {
    b.box(2.74,y,-2.941,5.15,.023,.016,0x87938b)
    b.box(2.74,y,2.941,5.15,.023,.016,0x87938b)
  }
  // Longitudinal ribs give the welded shell scale when approached across the pool.
  for(let z=-12.0;z<=9.7;z+=2.9){
    for(const x of [5.36,12.93]){
      if(x<6 && Math.abs(z)<3.15)continue
      b.box(x,3.11,z,.13,6.29,.17,iron)
      b.box(x,3.34,z,.18,.12,.33,oxid)
      b.box(x,1.34,z,.18,.12,.33,oxid)
    }
    b.box(9.25,6.51,z,7.62,.18,.20,iron)
  }
  for(const z of [-12.7,-8,-4.5,4.3,9.5]) for(const x of [5.8,11.67]){
    b.box(x,-1.00,z,.37,1.6,.38,iron)
    b.box(x,-1.84,z,.85,.14,.83,hull)
  }
  for (const z of [-11.2,-4.7,4.8,9.1]){
    b.box(8.65,5.98,z,1.85,.15,.61,iron)
    bright.box(8.65,5.88,z,1.64,.045,.38,0xe3c996)
  }
  b.box(2.75,5.92,-1.65,1.8,.17,.37,iron)
  bright.box(2.75,5.81,-1.65,1.62,.06,.24,0xa9dce1)
  for(const z of [-8.0,4.7]){
    b.box(12.89,3.30,z,.09,1.05,4.82,0x3e585e)
    for(let i=0;i<7;i++) b.box(12.83,2.96+i*.105,z,.08,.048,4.56,0x829392)
  }
}

function manifold(b:Batch,glow:Batch){
  // A manifold with three branch stations looms ABOVE and behind the habitation,
  // so looking into the aqua lock does not mean looking through a decor pipe.
  const col=0x597475
  tube(b,[9.85,9.45,-13.5],[9.85,9.45,12.2],1.29,col,20)
  for(let z=-12.5;z<=12;z+=2.67){
    tube(b,[9.85,9.45,z-.13],[9.85,9.45,z+.13],1.42,iron,18)
    for(let i=0;i<8;i++){
      const a=i*turn/8
      b.box(9.85+1.32*Math.cos(a),9.45+1.32*Math.sin(a),z-.17,.13,.13,.09,steel)
    }
  }
  for(const [i,z] of [-9.7,-1.1,7.6].entries()){
    const x=6.9+i*.12,y=10.4+.85*i
    tube(b,[x,9.53,z],[10.45,9.53,z],.71,col,14)
    tube(b,[x,8.48,z],[x,y+2.0,z],.55,iron,14)
    tube(b,[x,10.48+i*.13,z],[x,10.72+i*.13,z],.75,oxid,14)
    tube(b,[x,11.12+i*.24,z],[x,11.26+i*.24,z],.62,safety,12)
    b.box(x,7.32,z,1.21,1.62,1.28,dark)
    b.box(x-.63,7.74,z,.13,.34,.73,0x859e9e)
    glow.box(x-.71,7.75,z,.025,.095,.35,i===1?0xc38647:0x84b7b2)
    for(const k of [-.38,.38]) b.beam([x+k,6.57,z],[x+k,8.20,z],.067,steel)
    const side=z<0?-1:1
    gasketLine(b,[[x,y+2.08,z],[x+.56,y+2.73,z+side*.4],[10.8,y+3.06,z+side*.8],[12.35,y+3.45,z+side*1.6]],.50,0x637b7b)
  }
  // Main branches continue into the service bay's swept risers. The middle
  // capped port is the isolated drive, kept visible beside the live bypass.
  tube(b,[9.85,8.13,-1.1],[9.85,9.45,-1.1],.91,col,18)
  tube(b,[9.85,8.09,-1.1],[9.85,8.34,-1.1],1.09,oxid,18)
  tube(b,[9.85,7.82,-1.1],[9.85,8.085,-1.1],1.06,cream,18)
  for(let j=0;j<4;j++) {
    const z=4.5+.43*j
    gasketLine(b,[[8.2,8.68,z],[7.25,8.16,z],[6.02,7.77,z+.3],[4.92,7.02,z+.9],[4.78,5.35,z+1.35],[5.36,4.45,z+1.52]],.068+.015*(j%2),j===2?0x927c62:dark)
  }
  for(const x of [6.8,10.1]) for(const z of [-10.3,7.8]) {
    b.box(x,7.24,z,.27,1.38,.28,iron)
    b.beam([x-.8,6.55,z],[x,8.0,z],.17,iron)
  }
}

function openDrive(b:Batch){
  // Open end faces the service aisle: the upper guard has been lifted away;
  // the exposed broken coupling and the gear teeth are not a closed cylinder.
  const x=9.6,y=1.94,z=-7.65
  b.box(x,.20,z-.47,3.68,.37,3.97,iron)
  for(const dx of [-1.57,1.57]) for(const dz of [-1.57,1.52]){
    b.box(x+dx,.41,z+dz-.49,.48,.12,.49,0x92745b)
    b.box(x+dx,.55,z+dz-.49,.27,.25,.28,steel)
  }
  b.box(x,1.01,z-.6,2.89,1.43,2.95,0x4f706b)
  for(let i=0;i<24;i++){
    // The lower half of the split casing still supports both bearing shells.
    const a=turn*i/48+Math.PI,beta=turn*(i+1)/48+Math.PI
    const p=(angle:number,r:number,d:number):XYZ=>[x+Math.cos(angle)*r,y+Math.sin(angle)*r,z+d]
    b.quad(p(a,1.56,1.13),p(beta,1.56,1.13),p(beta,1.28,1.13),p(a,1.28,1.13),i%4?0x829087:oxid)
    b.quad(p(a,1.56,1.13),p(beta,1.56,1.13),p(beta,1.56,-1.62),p(a,1.56,-1.62),0x526962)
  }
  const gear=(cx:number,cy:number,cz:number,r:number,teeth:number,missing:boolean)=>{
    tube(b,[cx,cy,cz-.15],[cx,cy,cz+.15],r*.85,0x928568,24)
    tube(b,[cx,cy,cz+.16],[cx,cy,cz+.29],r*.29,0x555f58,16)
    const circle=(a:number,s:number,depth:number):XYZ=>[cx+Math.cos(a)*r*s,cy+Math.sin(a)*r*s,cz+depth]
    for(let i=0;i<32;i++){
      const a=i*turn/32,d=(i+1)*turn/32
      // Grease grooves and the polished, turn-cut outside face have actual ridges.
      for(const [a0,a1,depth,col] of [
        [.30,.355,.183,0xac9f76],[.355,.377,.179,0x686b55],[.378,.56,.170,0x79745c],
        [.68,.702,.163,0x514b3d],[.703,.795,.178,0xb6a67d],[.795,.82,.162,0x776b56],
      ]){
        b.quad(circle(a,a0,depth),circle(d,a0,depth),circle(d,a1,depth),circle(a,a1,depth),i%7===1&&a0>.68?0x92745b:col)
      }
    }
    const studs=missing?8:5
    for(let i=0;i<studs;i++){
      const a=i*turn/studs+.2
      tube(b,circle(a,.602,.154),circle(a,.602,.160),.081*r,0x504840,12)
      tube(b,circle(a,.602,.164),circle(a,.602,.195),.047*r,0x969184,6)
      const [x0,y0,z0]=circle(a,.602,.197)
      b.box(x0,y0,z0,.060*r,.013,.008,0x504b3a)
    }
    for(let j=0;j<teeth;j++){
      if(missing && j>=3 && j<=5)continue
      const aa=j*turn/teeth,h=turn/teeth
      const point=(k:number,rr:number,zz:number):XYZ=>[cx+Math.cos(aa+h*k)*rr,cy+Math.sin(aa+h*k)*rr,zz]
      const tip=missing&&j===2?r*.88:r
      const sides=[[0,r*.81],[.14,tip],[.62,tip],[.83,r*.81]]
      for(let f=0;f<3;f++){
        const [u,v]=sides[f],[us,vs]=sides[f+1]
        b.quad(point(u,v,cz+.147),point(us,vs,cz+.147),point(us,vs,cz-.147),point(u,v,cz-.147),j%4?0x8e8d7e:oxid)
      }
      b.quad(point(0,r*.81,cz+.151),point(.14,tip,cz+.151),point(.62,tip,cz+.151),point(.83,r*.81,cz+.151),0x9c927b)
    }
  }
  gear(x+.52,y+.18,z+.5,1.04,21,true)
  gear(x-.81,y+.01,z+.50,.52,12,false)
  for (const dx of [-.81,.52]){
    tube(b,[x+dx,y+.03,z-1.42],[x+dx,y+.03,z-.30],.19,steel,12)
    tube(b,[x+dx,y+.03,z-.24],[x+dx,y+.09,z+.88],.189,steel,12)
  }
  b.box(x,.94,z+1.61,1.38,.14,.72,iron)
  for(let j=0;j<5;j++){
    const dx=x-.45+j*.209,dz=z+1.69+Math.sin(j*1.7)*.18
    b.rotatedY(dx,dz,j*.54,()=>{
      b.box(dx,1.055,dz,.085+j%3*.033,.069,.11,0x776b56)
      b.box(dx-.036,1.097,dz,.059,.037,.081,j===2?0xa48959:0x9b8e73)
    })
  }
  // Old oil channel and a loose grease-supply fitting along the casting.
  gasketLine(b,[[x-1.42,.97,z+.97],[x-1.62,1.31,z+.66],[x-1.62,1.77,z+.04],[x-1.47,1.78,z-.44]],.038,0x3f4540)
  for(const s of [-1,1]){
    b.box(x+s*1.4,1.26,z+1.139,.083,.50,.040,0x768378)
    b.box(x+s*1.3,1.10,z+1.164,.125,.061,.079,0x99917a)
  }
  // Removed cover rests along the aft wall, no collision with the main aisle.
  for(let j=0;j<14;j++){
    const a=j*Math.PI/14,c=(j+1)*Math.PI/14
    const p=(ang:number,d:number):XYZ=>[x+1.24*Math.cos(ang),.22+1.11*Math.sin(ang),z-2.65+d]
    b.quad(p(a,0),p(c,0),p(c,-.91),p(a,-.91),j%5===1?oxid:0x68817b)
  }
}

function benchAndPanels(b:Batch,lamp:Batch,prints:Batch){
  const bx=9.15,bz=9.35
  b.box(bx,1.01,bz,3.72,.12,.92,0x989c8c)
  for(const dx of [-1.67,1.67])for(const dz of [-.37,.37])b.box(bx+dx,.52,bz+dz,.09,.96,.08,iron)
  b.box(bx,.49,bz+.19,3.46,.06,.42,iron)
  b.box(bx+.83,1.45,bz+.07,1.43,.68,.37,0x4c5d5f)
  for(let k=0;k<4;k++){
    const xx=bx+.34+.29*k
    b.box(xx,1.6,bz-.134,.16,.13,.027,cream)
    b.box(xx,1.30,bz-.134,.08,.06,.04,k===2?safety:gasket)
  }
  for(let i=0;i<3;i++){
    const z=bz+i*.14
    b.beam([bx-1.45,1.088,z],[bx-.86,1.088,z-.16],.046,steel)
    b.box(bx-1.42,1.12,z,.15,.059,.12,iron)
  }
  b.box(bx-.55,1.10,bz+.18,.50,.06,.41,cream)
  for(let j=0;j<3;j++) b.box(bx-.75+j*.12,1.14,bz+.16,.017,.024,.17,dark)
  b.box(8.35,2.85,9.897,2.78,1.5,.06,dark)
  prints.patch([8.35,2.85,9.850],[-2.65,0,0],[0,1.36,0],[2,517,509,1015])
  // A wall-size relay diagram, wound cable, analogue instrumentation and repair light.
  for(let j=0;j<2;j++) {
    const x=10.33+j*.55
    tube(b,[x,3.05,9.86],[x,3.05,9.74],.22,gasket,16)
    tube(b,[x,3.05,9.77],[x,3.05,9.72],.18,cream,16)
    b.beam([x,3.05,9.709],[x-.054+.07*j,3.177,9.709],.012,0x322c21)
  }
  // Label faces along -X (approach from the hall); clear service panel in lock.
  b.box(-.20,6.12,0,.25,.69,3.54,gasket)
  // The illuminated enamel sign remains readable a useful distance into the tank.
  prints.patch([-.334,6.12,0],[0,0,3.41],[0,.61,0],[3,4,507,242])
  b.box(-.27,6.53,0,.36,.15,3.82,iron)
  lamp.box(-.371,6.453,0,.12,.028,2.97,0xe6c6a0)
  for(const z of [-2.49,2.49]){
    b.box(-.23,3.85,z,.32,1.57,.29,dark)
    lamp.box(-.406,3.85,z,.067,1.25,.126,0xe2c69a)
  }
  b.box(5.37,4.20,5.4,.15,1.15,3.65,iron)
  prints.patch([5.286,4.20,5.4],[0,0,3.54],[0,1.04,0],[3,4,507,242])
  b.box(2.75,1.86,-2.85,1.02,1.05,.21,iron)
  b.box(2.75,1.89,-2.727,.90,.93,.045,0x88918a)
  prints.patch([2.75,2.15,-2.697],[.82,0,0],[0,.27,0],[3,263,508,503])
  tube(b,[2.68,1.78,-2.69],[2.68,1.78,-2.61],.15,gasket,14)
  tube(lamp,[2.68,1.78,-2.635],[2.68,1.78,-2.584],.105,0xcac582,14)
  b.box(2.99,1.7,-2.68,.10,.26,.04,0x354c49)
  for(let j=0;j<6;j++) b.box(3.43,.40+j*.77,-2.91,.13+(j%2)*.07,.035,.044,cream)
  for(const z of [-2.84,2.84])gasketLine(b,[[.25,1.15,z],[.65,1.20,z],[4.74,1.20,z],[5.18,1.15,z]],.049,steel)
}

function leafRig(name:string,x:number,mat:MeshBasicMaterial,group:Group){
  const b=new Batch(),width=.53
  b.box(0,2.91,0,.12,5.80,width,0x617675)
  b.box(-.07,2.94,-.182,.035,5.69,.062,steel)
  for(const y of [.42,1.48,2.88,4.25,5.31]) b.box(-.075,y,0,.047,.094,width-.02,0x434f51)
  for(const y of [2.41,2.59]) b.box(-.089,y,0,.02,.08,.33,safety)
  const tmp=new Group();b.attach(tmp,mat)
  const geo=(tmp.children[0] as Mesh).geometry
  const mesh=new InstancedMesh(geo,mat,8)
  mesh.name=name+' leaf bank';mesh.position.x=x
  mesh.boundingSphere=new Sphere(new Vector3(0,2.9,0),5)
  group.add(mesh)
  const matrix=new Matrix4()
  let previous=-1
  const place=(value:number)=>{
    const q=Math.min(1,Math.max(0,value))
    if(q===previous)return
    previous=q
    for(let j=0;j<8;j++){
      const side=j<4?-1:1,k=j%4
      const closed=.255+k*.505, open=2.34+k*.050
      matrix.makeTranslation(-.055*k,0,side*(closed+(open-closed)*q))
      mesh.setMatrixAt(j,matrix)
    }
    mesh.instanceMatrix.needsUpdate=true
  }
  return {place,mesh}
}

// Water absorption is local to the camera. The open drive must still look like
// dry metal when the airlock is drained; a permanently blue material loses that contrast.
type SurfaceKind='steel'|'concrete'|'print'|'lamp'|'surface'
function stationAtmosphere(mat:MeshBasicMaterial,clock:{value:number},level:{value:number},kind:SurfaceKind){
  mat.onBeforeCompile=shader=>{
    shader.uniforms.stationClock=clock;shader.uniforms.stationFlood=level
    shader.vertexShader='varying vec3 vStation;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec4 stationVertex=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        stationVertex=instanceMatrix*stationVertex;
      #endif
      vStation=(modelMatrix*stationVertex).xyz;
    `)
    shader.fragmentShader='varying vec3 vStation; uniform float stationFlood, stationClock;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',kind==='steel'||kind==='concrete' ? `{
        vec3 p=vStation;
        vec3 w=abs(cross(dFdx(p),dFdy(p)));
        w/=max(w.x+w.y+w.z,1e-10);
        w=max(w-vec3(.18),0.);
        w/=max(w.x+w.y+w.z,1e-6);
        float spacing=${kind==='concrete'?'.265':'.72'};
        vec3 pat=texture2D(map,p.zy*spacing).rgb*w.x
          +texture2D(map,p.xz*spacing).rgb*w.y+texture2D(map,p.xy*spacing).rgb*w.z;
        ${kind==='concrete'?`
          float ridge=pow(abs(sin(p.z*1.65+p.x*.47)),19.);
          float streak=smoothstep(.72,.93,sin(p.z*2.83+p.x*.31+.601*sin(p.y*.52)));
          float chalk=max(.0,sin(p.z*.71)*cos(p.y*.61-p.x*.37));
          float d=.63+.28*dot(pat,vec3(.31,.44,.25))+.18*chalk-.13*ridge;
          diffuseColor.rgb*=mix(vec3(d*.8,d*.97,d),vec3(d,d*.72,d*.53),streak*.32);
        `:`
          float l=dot(pat,vec3(.2126,.7152,.0722));
          float corrosion=clamp(2.8*(pat.r-pat.b),0.,1.);
          vec3 wear=(.56+.61*pow(l,.68))*mix(vec3(1.),vec3(1.11,.82,.65),corrosion*.66);
          diffuseColor.rgb*=wear*1.12;
        `}
      }`:'#include <map_fragment>')
      .replace('#include <colorspace_fragment>',`
      #include <colorspace_fragment>
      vec3 p=vStation;
      float s=-cameraPosition.z;
      float room=step(34.48,cameraPosition.x)*step(cameraPosition.x,42.01)*step(750.96,s)*step(s,774.04);
      float lock=step(28.98,cameraPosition.x)*(1.-step(34.48,cameraPosition.x))*step(757.98,s)*step(s,764.02);
      float admissible=step(-73.32,cameraPosition.y)*step(cameraPosition.y,-67.18);
      float air=admissible*(room+lock*smoothstep(-.13,.13,cameraPosition.y+73.3-6.15*stationFlood));
      float dist=length(p-cameraPosition);
      vec3 col=gl_FragColor.rgb;
      ${kind==='lamp'?'col*=vec3(.95,1.,1.02);':`
        float lampZ=abs(mod(p.z+761.+2.65,5.3)-2.65);
        float fill=.77+.23/(1.+.21*lampZ*lampZ+.13*(p.x-37.65)*(p.x-37.65));
        vec3 approach=vec3((p.x-28.68)*.59,(p.y+68.2)*.34,(p.z+761.)*.33);
        float accessLight=max(0.,1./(1.+dot(approach,approach))-.18);
        col*=mix(vec3(.53,.77,.88)+accessLight*vec3(.35,.25,.16),vec3(1.,.96,.86)*fill,air);
      `}
      ${kind==='surface'?`
        float wave=sin(p.x*3.1+stationClock*.9+sin(p.z*2.7))+
                   cos(p.z*4.2-stationClock*.7+sin(p.x*2.2));
        col+=vec3(.06,.12,.12)*pow(max(0.,1.-abs(wave)*2.1),3.);
      `:''}
      float haze=(1.-exp(-dist*dist*.000073))*(1.-air)*.97;
      gl_FragColor.rgb=mix(col,vec3(.031,.103,.159),haze);
    `)
  }
  mat.customProgramCacheKey=()=>'pump-atmosphere-v2/'+kind
}

// Wait until the player approaches the pool. Leave a procedural fallback in
// place until the licensed image has actually been decoded (and for SSR/tests).
function metalPhoto(shell:MeshBasicMaterial){
  let started=false,dead=false,photo:Texture|null=null
  return {
    preload(){
      if(started || dead || typeof document==='undefined')return
      started=true
      const base=import.meta.env?.BASE_URL??'/'
      new TextureLoader().load(base+'pump-metal-photo.webp',texture=>{
        if(dead){texture.dispose();return}
        texture.wrapS=texture.wrapT=RepeatWrapping
        texture.magFilter=LinearFilter;texture.minFilter=LinearMipmapLinearFilter
        texture.colorSpace=SRGBColorSpace;texture.anisotropy=4;texture.name='pump-metal-photo'
        photo=texture;shell.map=texture;shell.needsUpdate=true
      },undefined,()=>{})
    },
    dispose(){dead=true;photo?.dispose()},
  }
}

export function createPumpStation(){
  const root=new Group()
  root.name='Distribution station 03';root.position.set(29,floorY,-761)
  const tex=patina(), sheet=pumpStationPrint()
  const shell=new MeshBasicMaterial({map:tex,vertexColors:true,side:DoubleSide})
  const concrete=new MeshBasicMaterial({map:tex,vertexColors:true,side:DoubleSide})
  const photo=metalPhoto(shell)
  const bright=new MeshBasicMaterial({vertexColors:true,toneMapped:false,side:DoubleSide})
  const decals=new MeshBasicMaterial({map:sheet,side:DoubleSide,vertexColors:true})
  const steelBatch=new Batch(), lamps=new Batch(), signs=new Batch()
  pressureHull(steelBatch,lamps);manifold(steelBatch,lamps);benchAndPanels(steelBatch,lamps,signs)
  steelBatch.attach(root,shell);lamps.attach(root,bright)
  if(sheet)signs.attach(root,decals)
  buildPumpInfrastructure(root,{steel:shell,concrete,light:bright})
  const updateBypass=buildOutletBypass(root,{metal:shell,print:decals,light:bright},Boolean(sheet))
  const drive=new Group(),g=new Batch()
  drive.name='Open drive train';openDrive(g);g.attach(drive,shell);root.add(drive)
  const outer=leafRig('Outer',0,shell,root),inner=leafRig('Inner',5.50,shell,root)
  const wet=new MeshBasicMaterial({color:0x5798a3,transparent:true,opacity:.43,side:DoubleSide,depthWrite:false})
  const clock={value:0}, flood={value:1}
  stationAtmosphere(shell,clock,flood,'steel');stationAtmosphere(bright,clock,flood,'lamp')
  stationAtmosphere(concrete,clock,flood,'concrete')
  stationAtmosphere(decals,clock,flood,'print');stationAtmosphere(wet,clock,flood,'surface')
  const surface=new Mesh(new PlaneGeometry(5.16,5.84),wet)
  surface.name='Lock waterline';surface.rotation.x=-Math.PI/2;surface.position.set(2.75,5.9,0)
  surface.renderOrder=3;root.add(surface)
  // The travelling pale meniscus is visible even looking horizontally at the steel walls.
  const tide=new Group(),band=new Batch()
  for(const z of [-2.932,2.932])band.box(2.75,0,z,5.15,.037,.018,0xa0c0b9)
  band.attach(tide,bright);root.add(tide)
  outer.place(1);inner.place(0)
  let disposed=false
  return {
    root,
    update(time:number,state:PumpStationPose,s:number,reduced:boolean){
      root.visible=s>=620&&s<=870
      if(!root.visible)return
      photo.preload()
      outer.place(state.outer);inner.place(state.inner);updateBypass(state.outlet??0)
      const water=Math.max(0,Math.min(1,state.flood))
      flood.value=water;clock.value=reduced?0:time
      surface.visible=water>.004&&water<.998
      tide.visible=surface.visible
      const h=.025+6.01*water+(reduced?0:.013*Math.sin(time*1.9))
      surface.position.y=h;tide.position.y=h
    },
    dispose(){
      if(disposed)return
      disposed=true
      const shapes=new Set<BufferGeometry>()
      root.traverse(o=>{if(o instanceof Mesh)shapes.add(o.geometry)})
      for(const shape of shapes)shape.dispose()
      outer.mesh.dispose();inner.mesh.dispose()
      photo.dispose()
      shell.dispose();concrete.dispose();bright.dispose();wet.dispose();decals.dispose();tex.dispose();sheet?.dispose()
    },
  }
}
