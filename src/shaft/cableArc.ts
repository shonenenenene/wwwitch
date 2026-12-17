import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, Points, ShaderMaterial, type Vector4 } from 'three'
import { faults } from './layers/blackShaft.ts'
import { smooth } from './route.ts'

// Раз в одиннадцать секунд пробой уходит по линии вперёд. Между волнами
// два слабых одиночных разряда. Только один локальный источник и один draw.
const beats=[0,.60,1.22,1.83,4.76,8.07]
const period=11.4

export function createArc(light:Vector4){
  const u={age:{value:0},height:{value:0},power:{value:0}}
  const geometry=new BufferGeometry()
  const data=[]
  // У основания — ореол, вдоль воздушного зазора — ломаная белая нить.
  // Остальные точки летят вниз короткими раскалёнными штрихами.
  data.push(0,0,0)
  for(let i=1;i<=26;i++)data.push(0,-i/26,0)
  for(let i=1;i<=32;i++)data.push(Math.sin(i*2.39),i/32,Math.cos(i*2.39))
  geometry.setAttribute('position',new Float32BufferAttribute(data,3))
  const mesh=new Points(geometry,new ShaderMaterial({
    transparent:true,blending:AdditiveBlending,depthWrite:false,uniforms:u,
    vertexShader:`
      uniform float age,height,power;
      varying vec3 tint;
      void main(){
        vec3 p=vec3(0.);
        float d;
        float core=(1.-smoothstep(.06,.38,age))*power;
        float k=position.y;
        if(k==0.){
          d=1.48;
          tint=vec3(.41,.70,1.)*core;
        }else if(k<0.){
          // Вторая жила заканчивается на 65 см выше первой.
          p=vec3(.11,.65,.33)*(-k);
          p.x+=sin(k*3.14159)*(.06*sin(k*31.+age*29.)+.027*sin(k*72.));
          d=.065;
          tint=vec3(.49,.81,1.)*core;
        }else{
          float delay=fract(k*13.7)*.15;
          float t=max(0.,age-delay);
          p=vec3(position.x*(.72+2.*k),1.37-2.8*k-9.2*t,position.z*1.65)*t;
          d=.048+.039*k;
          tint=mix(vec3(.74,.87,1.),vec3(1.,.34,.08),smoothstep(.02,.31,t))
              *power*smoothstep(0.,.022,t)*(1.-smoothstep(.28,.56,age));
        }
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(height*d/max(.2,-mv.z),k==0. ? 10. : 1.65,98.);
      }`,
    fragmentShader:`
      varying vec3 tint;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float r=dot(p,p);
        gl_FragColor=vec4(tint,exp(-7.*r)+.24*max(0.,1.-r));
      }`,
  }))
  mesh.visible=mesh.frustumCulled=false
  let start=NaN,lastTime=0,lastS=0,lastBeat=-1,first=0
  function update(s:number,time:number,height:number,enabled:boolean){
    mesh.visible=false
    light.w=0
    if(!enabled){
      start=NaN
      return
    }
    // Не переносим хвост старой волны за игроком при рестарте с чекпойнта.
    if(!Number.isFinite(start) || time<lastTime || Math.abs(s-lastS)>10){
      start=time
      lastBeat=-1
    }
    lastTime=time
    lastS=s
    const elapsed=time-start
    const cycle=Math.floor(elapsed/period)
    const phase=elapsed-cycle*period
    let beat=0
    while(beat+1<beats.length && phase>=beats[beat+1])beat++
    const age=phase-beats[beat]
    const id=cycle*beats.length+beat
    const fresh=id!==lastBeat
    const wave=beat<4
    // Зафиксировать начало цепочки один раз: даже на бегу ни один
    // провод не пропускается и пятно не перескакивает между стойками.
    if(fresh && (!wave || Math.floor(lastBeat/beats.length)!==cycle)){
      first=0
      while(first<faults.length-1 && -faults[first].z<s+3)first++
    }
    lastBeat=id
    if(age>=.56)return
    const offset=wave ? beat : (beat+cycle)%2
    const f=faults[first+offset] ?? (wave ? undefined : faults[first])
    if(!f)return
    const distance=Math.abs(s+f.z)
    const power=wave ? .88+.52*smooth(14,58,distance) : .48
    mesh.position.set(f.x,f.y,f.z)
    mesh.visible=true
    u.age.value=age
    u.height.value=height
    u.power.value=power
    light.set(f.x,f.y,f.z,power*smooth(0,.047,age)*(1-smooth(.11,.52,age)))
    if(fresh && age<.15 && distance<=45)return f
  }
  return {mesh,update}
}
