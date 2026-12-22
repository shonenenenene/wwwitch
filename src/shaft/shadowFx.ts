import {
  BackSide, SphereGeometry, Data3DTexture, LinearFilter, Mesh, PlaneGeometry, RepeatWrapping, ShaderMaterial,
  Vector3, type PerspectiveCamera,
} from 'three'
import { engulfAt, recoverAt, type DarkGear } from './darkGear.ts'
import { makeShades, shadeBase, shadeBurnDuration, shadeCoreScale, shadeDriftDuration } from './shadeEncounters.ts'
import type { lightingUniforms } from '../components/Scene/ps1.ts'
import { smooth } from './route.ts'

// Одно бесшовное поле на весь объём, 128 КиБ, без внешнего файла.
// Трилинейная фильтрация смешивает соседние воксели прямо при проходе луча.
function sootField() {
  const size = 32
  const data = new Uint8Array(size ** 3 * 4)
  let seed = 0x94c27b3
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    data[i] = seed >>> 24
  }
  const field = new Data3DTexture(data, size, size, size)
  field.wrapS = field.wrapT = field.wrapR = RepeatWrapping
  field.minFilter = field.magFilter = LinearFilter
  field.needsUpdate = true
  return field
}

const vertexShader = `
  varying vec3 vSurface;
  varying vec3 vEye;
  void main() {
    vSurface = position;
    vEye = (cameraPosition - modelMatrix[3].xyz) * mat3(modelMatrix);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`

// Камера движется относительно фиксированного объёма. Разные слои сажи
// движутся с разной скоростью, огонь проходит сквозь них в мировых координатах.
const fragmentShader = `
  varying vec3 vSurface, vEye;
  uniform highp sampler3D soot;
  uniform mat4 projectionMatrix;
  uniform float time, power, storm, visibility, radius, restraint;
  uniform vec3 lamp, ignition, draft;
  uniform float shear, breakup, bodyScale;
  const vec3 base=vec3(0.,${shadeBase.toFixed(2)},0.);

  float ember(vec3 ray,float side){
    // Turn the face, leaving soot, wind and the flare's burn front in world space.
    vec3 front=normalize(vec3(vEye.x,clamp(vEye.y,-1.2,1.2),vEye.z+.0001));
    vec3 right=normalize(vec3(front.z,0.,-front.x));
    vec3 brow=front*2.15+right*(.44*side)+vec3(0.,.21+.035*side,0.);
    vec3 coal=base+(brow-base)*bodyScale-vEye;
    float depth=dot(coal,ray);
    float d=length(coal-ray*depth);
    float width=min(.065,fwidth(d));
    return (1.-smoothstep(.03*bodyScale-width,.104*bodyScale+width,d)+.32*exp(-13.*d*d/max(.15,bodyScale)))*step(.0,depth);
  }
  void main(){
    vec3 ray=normalize(vSurface-vEye);
    float eyes=ember(ray,-1.)+ember(ray,1.);
    float mid=-dot(vEye,ray);
    float halfChord=sqrt(max(0.,22.5625-dot(vEye+ray*mid,vEye+ray*mid)));
    // Рисуем дальнюю грань сферы даже изнутри; глубина и отсчёт — от ближней.
    float start=max(0.,mid-halfChord);
    float span=mid+halfChord-start;
    if(span<.01)discard;
    vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*ray*max(.001,start),1.);
    gl_FragDepth=max(0.,.5+.5*clip.z/clip.w);
    const int steps=12;
    float stride=span/float(steps);
    float jitter=.5+.24*(fract(dot(gl_FragCoord.xy,vec2(.75488,.56984)))-.5);
    vec3 p=vEye+ray*(start+jitter*stride);
    vec3 wind=vec3(.14,-.38,.22)*time;
    float erosion=clamp(breakup,0.,1.);
    float inverseScale=1./max(.17,bodyScale);
    vec3 axis=length(draft)>.01 ? normalize(draft) : vec3(0.,0.,1.);
    vec3 colour=vec3(0.);
    float opacity=0.;
    for(int i=0;i<steps;i++,p+=ray*stride){
      // Backtrace density through a non-uniform draft. The upper/front
      // billows pull out first; fast narrow streaks travel downstream.
      float along=dot(p,axis);
      vec3 crossflow=p-axis*along;
      float lift=smoothstep(-2.70,2.1,p.y);
      float streak=.48+.27*sin(crossflow.x*5.2+crossflow.y*4.1-time*8.)
        +.24*sin(crossflow.y*9.3+crossflow.z*6.4+time*5.5);
      vec3 swept=p-draft*(.27+.70*lift+.43*streak+max(0.,along)*.19);
      // The dense body actually gets smaller around its base. Sparse
      // filaments detach from the downstream edge instead of shrinking
      // along with it, then break up in the outside air.
      float streamers=shear*smoothstep(.03,2.1,along)*smoothstep(.48,.94,streak);
      vec3 contracted=base+(swept-base)*inverseScale;
      vec3 source=mix(contracted,swept,streamers*.89);
      vec4 curl=texture(soot,(source*.91+wind-axis*shear*time*1.6)/32.)-.5;
      vec4 lace=texture(soot,(source*3.1+curl.xyz*2.7+wind*2.2-axis*shear*(2.5*time+1.))/32.)-.5;
      vec3 q=source+curl.xyz*(.91+.25*shear)+lace.zyw*(.31+.46*shear);
      float shell=length(q*vec3(.95,1.04,1.))+curl.w*.93+lace.x*.47;
      float density=(1.-smoothstep(1.86,3.83,shell))*smoothstep(-2.87,-1.89,p.y);
      float shred=.62+.72*lace.r+.39*curl.z+.46*streak+.17*sin(along*6.4-time*8.6);
      float filament=smoothstep(.35,1.08,shred)*(.72+.28*streak);
      // Fray the silhouette early, but keep a readable little core until the final collapse.
      float outer=smoothstep(.92,3.35,shell);
      density*=mix(1.,filament,smoothstep(.08,.70,shear)*(.22+.78*outer));
      density*=1.-smoothstep(.17,.95,erosion*(.79+.31*outer+.12*(1.-streak)));
      if(density<.004)continue;
      float fire=0.;
      if(radius>0.){
        float front=length(p-ignition)+curl.z*.93+lace.y*.62-radius;
        density*=smoothstep(-.17,.08,front);
        if(density<.004)continue;
        fire=(1.-smoothstep(.0,.68,abs(front)))*(1.26+lace.z);
      }
      vec3 delta=lamp-p;
      float d2=max(.01,dot(delta,delta));
      float toward=max(.0,dot(q,delta)*inversesqrt(d2)*.34);
      float rim=.11+smoothstep(1.9,3.55,shell);
      float scatter=(.86+.71*curl.y+.57*lace.x)*rim;
      // A flare reddens the contours without turning black smoke into a red wall.
      vec3 light=vec3(.69,.139,.071)*power*(.038+(.28+1.53*toward)/(1.+.118*d2));
      light+=vec3(.18,.22,.29)*(.44+storm*(1.71+.36*q.y));
      vec3 glow=mix(vec3(1.,.094,.009),vec3(1.,.86,.45),smoothstep(.48,1.42,fire));
      vec3 draggedRim=vec3(.13,.15,.17)*shear*scatter*max(0.,streak-.32)*(1.-erosion*.76);
      vec3 rgb=light*scatter+glow*fire*restraint+draggedRim;
      float a=1.-exp2(-2.4*density*stride);
      colour+=(1.-opacity)*a*rgb;
      opacity+=(1.-opacity)*a;
      if(opacity>.992)break;
    }
    eyes*=(1.-smoothstep(.12,.9,erosion+shear*.55))*(1.-smoothstep(.04,1.98,radius));
    colour+=vec3(1.35,.73,.32)*eyes;
    gl_FragColor=vec4(colour,max(opacity,min(1.,eyes)))*visibility;
  }`

// Тот же шум сажи стягивается с краёв кадра и накрывает в том числе светоч.
// Только на время захвата: один проход без копирования кадрового буфера.
const veilShader=`
  varying vec2 edge;
  uniform highp sampler3D soot;
  uniform float amount, curl, aspect;
  void main(){
    if(curl==0. || amount>=.999){
      gl_FragColor=vec4(0.,0.,0.,amount);
      return;
    }
    vec2 p=edge*vec2(aspect,1.);
    vec3 field=vec3(p*(.19+.23*amount),.43*amount);
    vec3 wisps=texture(soot,field).rgb-.5;
    float fleck=texture(soot,field*3.1+wisps*.089).r-.5;
    float cloud=length(edge+wisps.xy*.28)*.69+wisps.z*.22+fleck*.13;
    float rim=cloud-1.19+amount*1.63;
    float cover=smoothstep(-.17,.09,rim);
    float sootRim=(1.-smoothstep(0.,.23,abs(rim)))*(.83+fleck);
    gl_FragColor=vec4(vec3(.061,.049,.063)*sootRim,cover);
  }`

const makeUniforms=(soot:ReturnType<typeof sootField>)=>({
  soot:{value:soot},time:{value:0},power:{value:0},storm:{value:0},lamp:{value:new Vector3()},ignition:{value:new Vector3()},
  visibility:{value:0},radius:{value:0},restraint:{value:1},draft:{value:new Vector3()},shear:{value:0},breakup:{value:0},
  bodyScale:{value:1},
})

export function createShadowVisual(){
  const soot=sootField(),geometry=new SphereGeometry(4.79,22,16)
  const draws=makeShades().map(a=>{
    const uniforms=makeUniforms(soot)
    const material=new ShaderMaterial({
      uniforms,vertexShader,fragmentShader,side:BackSide,transparent:true,premultipliedAlpha:true,depthWrite:false,toneMapped:false,
    })
    const mesh=new Mesh(geometry,material)
    mesh.name=a.id===0?'AshShade':'AshShade-'+(a.id+1)
    mesh.position.set(a.x,a.y,a.z)
    mesh.visible=false
    return {mesh,uniforms}
  })
  const nodes=draws.map(d=>d.mesh),root=nodes[0]
  const cover={soot:draws[0].uniforms.soot,amount:{value:0},curl:{value:0},aspect:{value:1}}
  const veil=new Mesh(new PlaneGeometry(2,2),new ShaderMaterial({
    uniforms:cover,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
    vertexShader:'varying vec2 edge; void main(){edge=position.xy;gl_Position=vec4(edge,0.,1.);}',
    fragmentShader:veilShader,
  }))
  veil.name='AshVeil'
  veil.visible=veil.frustumCulled=false
  veil.renderOrder=100

  function update(camera:PerspectiveCamera,dt:number,g:DarkGear,reduced:boolean,lighting:ReturnType<typeof lightingUniforms>,storm=0){
    const t=g.engulf
    veil.visible=t>0
    cover.amount.value=smooth(0,engulfAt-.1,t)*(1-smooth(engulfAt+.08,recoverAt,t))
    cover.curl.value=reduced || t>=engulfAt ? 0 : 1
    cover.aspect.value=camera.aspect
    const legacyBurn=!g.active ? g.burn : null
    for(let i=0;i<draws.length;i++){
      const {mesh,uniforms:u}=draws[i],a=g.shades[i],burn=a.burn??(i===0?legacyBurn:null)
      mesh.position.set(a.x,a.y,a.z)
      const dist=mesh.position.distanceTo(camera.position)
      const fade=1-smooth(23,33,dist)
      const awake=g.active ? smooth(.008,.94,a.activation) : fade
      const residue=a.dispersed?smooth(0,shadeDriftDuration,a.airAge):0
      u.visibility.value=fade*awake*(1-residue)
      u.bodyScale.value=burn?1:shadeCoreScale(a.air,residue)*(.36+.64*awake)
      mesh.visible=cover.amount.value<1&&u.visibility.value>.002&&(!burn||burn.age<shadeBurnDuration)
      if(!mesh.visible)continue
      if(!reduced)u.time.value+=dt
      u.storm.value=reduced ? 0 : storm
      u.restraint.value=reduced ? .46 : 1
      u.radius.value=burn ? 8.9*smooth(0,shadeBurnDuration,burn.age) : 0
      if(burn)u.ignition.value.set(burn.x,burn.y,burn.z)
      const stream=a.dispersed?.96+residue*1.32:a.air*.62+a.impulse*1.16
      const tail=reduced?0:stream
      u.draft.value.set(a.flowX*tail,a.flowY*tail,a.flowZ*tail)
      u.shear.value=reduced?0:a.dispersed?1-residue*.28:Math.min(1,.95*a.impulse+.61*a.air)
      u.breakup.value=a.dispersed?.74+.26*residue:.69*smooth(.36,1,a.air)
      let best=0
      u.power.value=0
      for(let j=-1;j<lighting.lampCount.value;j++){
        const l=j<0 ? lighting.flare.value : lighting.lamps.value[j]
        const x=l.x-a.x,y=l.y-a.y,z=l.z-a.z
        const score=l.w/(1+x*x+y*y+z*z)
        if(score<=best)continue
        best=score
        u.lamp.value.set(x,y,z)
        u.power.value=l.w
      }
    }
  }

  function dispose(){
    veil.removeFromParent()
    veil.geometry.dispose()
    veil.material.dispose()
    for(const node of nodes){
      node.removeFromParent()
      node.material.dispose()
    }
    geometry.dispose()
    soot.dispose()
  }
  return {root,nodes,veil,update,dispose}
}
