import {
  BufferGeometry, CylinderGeometry, InstancedMesh, Matrix4, DoubleSide, Float32BufferAttribute, Group, Mesh, Points, ShaderMaterial,
} from 'three'
import { randomSequence } from '../random.ts'
import { smooth } from '../route.ts'
import { dawnSkyGLSL } from './dawnSky.ts'
import { industrialHaze } from './industrialHaze.ts'

export type StoneModels={head:BufferGeometry,memorial:BufferGeometry}

// Distances along the glass run, not wall time. Seeking, pausing and the
// guided tour all use the same phase. Each release takes up a little slack.
const slips=[646,678,723,754]
export function stoneMotion(s:number,reduced:boolean){
  if(reduced)return {yaw:-1.36,pitch:.2,lift:0,shake:0,dust:0}
  let travel=0,shake=0,dust=0
  for(const [i,start] of slips.entries()){
    const d=s-start
    travel+=smooth(0,5,d)*.047
    if(d<0||d>33)continue
    const force=i===0?1:.54
    shake+=force*Math.sin(d*2.38)*Math.exp(-d*.34)
    dust+=force*smooth(0,2,d)*(1-smooth(7,32,d))
  }
  const turn=travel+.812*smooth(656,766,s)
  return {yaw:-.58-1.42*turn,pitch:.48-.58*turn,lift:6*turn,shake,dust}
}

const steady={yaw:0,pitch:0,shake:0}
export function glassView(s:number,reduced:boolean){
  if(reduced || s<=574 || s>=806)return steady
  const board=smooth(574,610,s)*(1-smooth(619,655,s))
  const bust=smooth(616,659,s)*(1-smooth(752,806,s))
  const shake=bust?stoneMotion(s,reduced).shake:0
  return {yaw:board*.89-bust*(Math.atan2(111,711-s)+.116*(1-smooth(665,720,s))),
    pitch:-board*.39+bust*(.23-.29*smooth(650,750,s)),shake}
}

function stoneFinish(){
  return new ShaderMaterial({
    side:DoubleSide,uniforms:{wear:{value:0}},
    vertexShader:`
      varying vec3 wp,local,n;
      void main(){
        local=position;
        n=normalize(mat3(modelMatrix)*normal);
        vec4 p=vec4(position,1.);
        #ifdef USE_INSTANCING
          p=instanceMatrix*p;
        #endif
        wp=(modelMatrix*p).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
    fragmentShader:`
      ${industrialHaze}
      varying vec3 wp,local,n;
      uniform float wear;
      void main(){
        vec3 v=wp-cameraPosition;
        float d=length(v);
        vec3 N=normalize(n);
        float diffuse=max(dot(N,normalize(vec3(-.52,.74,.52))),0.);
        float rim=pow(1.-abs(dot(N,normalize(v))),3.);
        float grain=fract(52.982*fract(dot(floor((local.xy+local.z*.35)*1470.),vec2(.06711,.00583))));
        float bedding=sin(local.y*154.+local.x*12.+sin(local.z*41.))*sin(local.y*196.+local.x*11.);
        float soot=smoothstep(.34,.91,sin(57.*local.x+sin(local.z*55.))*sin(23.*local.z+local.x*12.));
        vec3 rock=vec3(.058,.078,.097)+vec3(.47,.525,.54)*pow(diffuse,1.55);
        rock+=vec3(.21,.32,.41)*rim*max(.08,N.y+.29);
        rock*=.97+.095*grain+.043*bedding-.15*soot;
        // Recessed pupils carved into the stationary limestone lids. Both eyes
        // are part of the same scan and turn only with the neck.
        if(local.z>.045 && wear<.1){
          vec2 eye=local.xy-(local.x<0.?vec2(-.076,.021):vec2(.099,.024));
          float r=length(eye*vec2(.91,1.));
          float lid=1.-smoothstep(.014,.023,abs(eye.y-.002)+eye.x*eye.x*6.);
          rock+=vec3(.071,.094,.11)*lid*(1.-smoothstep(.026,.056,r));
          rock*=1.-.66*(1.-smoothstep(.008,.014,r))*lid;
          rock+=vec3(.09,.128,.14)*exp(-abs(r-.018)*640.)*lid;
        }
        float density=.0027*d+.76*(1.-smoothstep(-82.,15.,v.y))+.47*smoothstep(30.,91.,v.y);
        vec3 c=mix(rock*(1.-wear*.59),millSky(v.y/d),1.-exp(-density));
        gl_FragColor=vec4(c,1.);
      }`,
  })
}

function grit(geometry:BufferGeometry){
  const seed=randomSequence(211),p:number[]=[],a:number[]=[]
  const surface=geometry.getAttribute('position')
  for(let i=0;i<1900;i++){
    const joint=i%3!==0
    if(joint){
      const angle=seed()*Math.PI*2
      p.push(Math.sin(angle)*39,-34+seed()*5,Math.cos(angle)*39-7)
    }else{
      let k=Math.floor(surface.count*seed())
      for(let j=0;j<14 && surface.getY(k)<.12;j++)k=Math.floor(surface.count*seed())
      p.push(154*surface.getX(k),31+154*surface.getY(k),154*surface.getZ(k))
    }
    a.push(seed(),seed(),joint?1:0)
  }
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(p,3))
  geo.setAttribute('seed',new Float32BufferAttribute(a,3))
  const mat=new ShaderMaterial({uniforms:{phase:{value:0},release:{value:0},screen:{value:0}},
    transparent:true,depthWrite:false,
    vertexShader:`
      uniform float phase,release,screen;
      attribute vec3 seed;
      varying float opacity,fine;
      void main(){
        float t=fract(seed.x+phase*(.29+seed.y*.23));
        fine=step(.27,seed.y);
        vec3 start=(modelMatrix*vec4(position,1.)).xyz;
        start.y-=t*t*83.+4.*t;
        start.x-=t*(9.+seed.y*16.);
        start.z+=t*(seed.x-.5)*32.;
        vec4 v=viewMatrix*vec4(start,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(screen*mix(13.+18.*t,.78,fine)/max(1.,-v.z),1.,138.);
        opacity=mix(.049,.58,fine)*smoothstep(0.,.14,t)*(1.-smoothstep(.39,1.,t))*
          (release+.27*seed.z);
      }`,
    fragmentShader:`
      varying float opacity,fine;
      void main(){
        float d=length(gl_PointCoord-.5);
        gl_FragColor=vec4(mix(vec3(.45,.51,.52),vec3(.73,.69,.55),fine),opacity*(1.-smoothstep(.04,.5,d)));
      }`,
  })
  const dust=new Points(geo,mat)
  dust.name='Joint sand and limestone dust'
  dust.frustumCulled=false
  return dust
}

export function stoneGuardian(head:BufferGeometry){
  const root=new Group(),pivot=new Group()
  root.name='Cyprus | gate guardian'
  root.position.set(117,-57,-711)
  root.add(pivot)
  pivot.name='Stone swivel'
  const limestone=stoneFinish(),iron=stoneFinish()
  iron.uniforms.wear.value=1
  const face=new Mesh(head,limestone)
  face.scale.setScalar(150)
  face.position.y=31
  pivot.add(face)
  // Elliptical shoulders and a recessed, toothed collar. The bottom of the
  // beard travels in front of the neck rather than through the breastplate.
  function tier(top:number,bottom:number,y:number,h:number,depth=1,metal=false,spin=false){
    const band=new Mesh(new CylinderGeometry(top,bottom,h,56),metal?iron:limestone)
    band.position.set(0,y,-7)
    band.scale.z=depth
    const parent=spin?pivot:root
    parent.add(band)
  }
  tier(48,138,-68,48,.64)
  tier(138,128,-169,154,.64,true)
  tier(43,46,-42,6,1,true)
  tier(42,44,-38,1.4)
  tier(32,32,-26,24,1,true)
  tier(40,41,-32,4,1,false,true)
  tier(24,30,-13,34,.72,true,true)
  const shoes=new InstancedMesh(new CylinderGeometry(2,2.6,9,5),iron,28)
  for(let i=0;i<28;i++){
    const a=i*Math.PI/14
    shoes.setMatrixAt(i,new Matrix4().makeTranslation(38*Math.sin(a),-33,38*Math.cos(a)-7))
  }
  pivot.add(shoes)
  const dust=grit(head)
  pivot.add(dust)
  return {root,update(s:number,height:number,reduced:boolean){
    const m=stoneMotion(s,reduced)
    pivot.position.y=m.lift
    pivot.rotation.set(m.pitch,m.yaw,0,'YXZ')
    dust.visible=!reduced && s>646 && s<795
    const u=dust.material.uniforms
    u.phase.value=(s-646)/15
    u.release.value=m.dust
    u.screen.value=height
  }}
}

export function motherland(geometry:BufferGeometry,seconds:{value:number}){
  const mat=new ShaderMaterial({
    side:DoubleSide,vertexColors:true,uniforms:{seconds},
    vertexShader:`
      varying float value;
      varying vec3 wp;
      void main(){
        wp=(modelMatrix*vec4(position,1.)).xyz;
        value=color.r;
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
    fragmentShader:`
      uniform float seconds;
      varying float value;
      varying vec3 wp;
      ${dawnSkyGLSL}
      void main(){
        vec3 ray=normalize(wp-cameraPosition);
        vec2 p=wp.xy*.0016;
        float clouds=noise(p*vec2(2.,8.)+vec2(.016*seconds,0.));
        float altitude=wp.y+190.*(clouds-.5);
        float fog=.23+.19*clouds+.59*(1.-smoothstep(-40.,830.,altitude));
        fog+=.07*smoothstep(1900.,3700.,altitude)+.24*exp(-abs(altitude-1260.)*.003);
        vec3 rock=mix(vec3(.063,.105,.145),vec3(.305,.352,.374),value);
        vec3 c=mix(rock,dawnStormSky(ray),min(1.,fog));
        gl_FragColor=vec4(floor(c*82.)/82.,1.);
      }`,
  })
  const mesh=new Mesh(geometry,mat)
  mesh.name='Volgograd | Motherland'
  mesh.scale.setScalar(3640)
  mesh.position.set(-693,-61,-3080)
  return mesh
}
