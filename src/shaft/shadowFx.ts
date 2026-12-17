import {
  BackSide, SphereGeometry, Data3DTexture, LinearFilter, Mesh, PlaneGeometry, RepeatWrapping, ShaderMaterial,
  Vector3, type PerspectiveCamera,
} from 'three'
import { engulfAt, recoverAt, shade, type DarkGear } from './darkGear.ts'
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
  uniform vec3 lamp, ignition;

  float ember(vec3 ray,float side){
    vec3 coal=vec3(.39*side,.19+.045*side,2.38)-vEye;
    float depth=dot(coal,ray);
    float d=length(coal-ray*depth);
    float width=min(.065,fwidth(d));
    return (1.-smoothstep(.03-width,.085+width,d)+.22*exp(-16.*d*d))*step(.0,depth);
  }
  void main(){
    vec3 ray=normalize(vSurface-vEye);
    float eyes=ember(ray,-1.)+ember(ray,1.);
    float mid=-dot(vEye,ray);
    float halfChord=sqrt(max(0.,18.49-dot(vEye+ray*mid,vEye+ray*mid)));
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
    vec3 colour=vec3(0.);
    float opacity=0.;
    for(int i=0;i<steps;i++,p+=ray*stride){
      vec4 curl=texture(soot,(p*.91+wind)/32.)-.5;
      vec4 lace=texture(soot,(p*3.1+curl.xyz*2.7+wind*2.2)/32.)-.5;
      vec3 q=p+curl.xyz*.91+lace.zyw*.31;
      float shell=length(q*vec3(.95,1.04,1.))+curl.w*.93+lace.x*.47;
      float density=(1.-smoothstep(1.86,3.83,shell))*smoothstep(-2.87,-1.89,p.y);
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
      vec3 light=vec3(1.,.139,.058)*power*(.08+(.42+2.7*toward)/(1.+.098*d2));
      light+=vec3(.18,.22,.29)*(.44+storm*(1.71+.36*q.y));
      vec3 glow=mix(vec3(1.,.094,.009),vec3(1.,.86,.45),smoothstep(.48,1.42,fire));
      vec3 rgb=light*scatter+glow*fire*restraint;
      float a=1.-exp2(-2.4*density*stride);
      colour+=(1.-opacity)*a*rgb;
      opacity+=(1.-opacity)*a;
      if(opacity>.992)break;
    }
    eyes*=(1.-smoothstep(.04,1.98,radius))*smoothstep(.1,.78,vEye.z/max(.001,length(vEye)));
    colour+=vec3(1.,.65,.32)*eyes;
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

export function createShadowVisual(){
  const u={
    soot:{value:sootField()},time:{value:0},power:{value:0},storm:{value:0},
    lamp:{value:new Vector3()},ignition:{value:new Vector3()},
    visibility:{value:0},radius:{value:0},restraint:{value:1},
  }
  const material=new ShaderMaterial({
    uniforms:u,vertexShader,fragmentShader,side:BackSide,transparent:true,premultipliedAlpha:true,depthWrite:false,toneMapped:false,
  })
  const root=new Mesh(new SphereGeometry(4.38,22,16),material)
  root.name='AshShade'
  root.position.set(shade.x,shade.y,shade.z)
  root.visible=false
  const cover={soot:u.soot,amount:{value:0},curl:{value:0},aspect:{value:1}}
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
    const dist=root.position.distanceTo(camera.position)
    u.visibility.value=1-smooth(24,36,dist)
    root.visible=cover.amount.value<1 && u.visibility.value>0 && (!g.burn || g.burn.age<1.6)
    if(!root.visible)return
    if(!reduced)u.time.value+=dt
    u.storm.value=reduced ? 0 : storm
    u.restraint.value=reduced ? .46 : 1
    u.radius.value=g.burn ? 8.3*smooth(0,1.6,g.burn.age) : 0
    if(g.burn)u.ignition.value.set(g.burn.x,g.burn.y,g.burn.z)
    // Выбор источника один раз на кадр, не в каждом шаге луча.
    let best=0
    u.power.value=0
    for(let i=-1;i<lighting.lampCount.value;i++){
      const l=i<0 ? lighting.flare.value : lighting.lamps.value[i]
      const x=l.x-shade.x,y=l.y-shade.y,z=l.z-shade.z
      const weight=l.w/(1+x*x+y*y+z*z)
      if(weight<=best)continue
      best=weight
      u.lamp.value.set(x,y,z)
      u.power.value=l.w
    }
  }

  function dispose(){
    veil.removeFromParent()
    veil.geometry.dispose()
    veil.material.dispose()
    root.removeFromParent()
    root.geometry.dispose()
    material.dispose()
    u.soot.value.dispose()
  }
  return {root,veil,update,dispose}
}
