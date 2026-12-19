import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, ShaderMaterial } from 'three'
import { overcastGLSL } from '../../components/Scene/overcast.ts'
import type { lightingUniforms } from '../../components/Scene/ps1.ts'
import type { XYZ } from '../batch.ts'
import { transformer } from '../starter.ts'

// Дальние балки тоньше пикселя. Вместо жёстких граней строим полосу вокруг
// каждой оси в 3D. У всех пролётов одна геометрия, туман не размывает сам двор.
export function lineInMist(){
  const positions:number[]=[],axes:number[]=[],profile:number[]=[],indices:number[]=[]
  function beam(a:XYZ,b:XYZ,radius:number){
    const i=positions.length/3
    positions.push(...a,...a,...b,...b)
    for(let k=0;k<4;k++)axes.push(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    profile.push(-1,radius,1,radius,1,radius,-1,radius)
    indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number){
    beam([x,y-h/2,z],[x,y+h/2,z],Math.max(w,d)/2)
  }
  function mesh(lighting:ReturnType<typeof lightingUniforms>){
    const geometry=new BufferGeometry()
    geometry.setAttribute('position',new Float32BufferAttribute(positions,3))
    geometry.setAttribute('axis',new Float32BufferAttribute(axes,3))
    geometry.setAttribute('profile',new Float32BufferAttribute(profile,2))
    geometry.setIndex(indices)
    const material=new ShaderMaterial({
      uniforms:lighting, transparent:true, depthWrite:false, side:DoubleSide, forceSinglePass:true,
      vertexShader:`
        attribute vec3 axis;
        attribute vec2 profile;
        varying vec3 vLine;
        varying vec4 vHaze;
        void main(){
          vec3 point=(modelViewMatrix*vec4(position,1.)).xyz;
          vec3 normalView=cross(point,mat3(modelViewMatrix)*axis);
          float span=distance(position.xz,vec2(${transformer.x},${transformer.z}));
          float depth=smoothstep(12.,105.,span);
          float radius=profile.y;
          float spread=.054+.65*depth*depth;
          float offset=profile.x*(radius+spread*2.7);
          point+=normalView*(offset/max(.0001,length(normalView)));
          gl_Position=projectionMatrix*vec4(point,1.);
          vLine=(modelMatrix*vec4(position,1.)).xyz;
          vHaze=vec4(offset,radius,spread,depth);
        }`,
      fragmentShader:`
        uniform float seconds;
        uniform vec4 climate;
        ${overcastGLSL}
        varying vec3 vLine;
        varying vec4 vHaze;
        void main(){
          float offset=abs(vHaze.x),radius=vHaze.y,spread=vHaze.z,depth=vHaze.w;
          float k=max(0.,offset-radius*.61)/spread;
          float edge=exp(-.65*k*k);
          vec3 ray=vLine-cameraPosition;
          vec2 uv=vec2(.014*vLine.x+.009*vLine.z,.028*vLine.y);
          vec2 cloud=texture2D(overcast,uv+seconds*vec2(-.013,.003)).rg;
          float veil=smoothstep(.22,.79,.64*cloud.r+.36*cloud.g);
          // Сохраняем просветы в местах наложения раскосов. Верхушка тонет в облаках.
          float silhouette=mix(.43,.18,depth)*mix(1.,.62,veil);
          float low=smoothstep(-6.,13.,vLine.y+7.*(cloud.g-.5));
          float crown=1.-smoothstep(47.,86.,vLine.y+12.*(cloud.r-.5));
          // Передние и задние раскосы накладываются друг на друга. Затуманиваем
          // цвет стали, а не только альфу: даже пересечения не чернее дальнего силуэта.
          float dist=max(.001,length(ray));
          vec3 dir=ray/dist;
          float haze=gardenDensity(vLine,dir,dist);
          float transmission=max(mix(.29,.175,depth),exp(-pow(haze*.90,1.54)));
          float glow=pow(max(0.,dot(dir,normalize(vec3(.32,.54,-1.)))),8.);
          vec3 steel=mix(gardenHorizon(dir,glow),vec3(.083,.112,.104),transmission);
          float width=clamp(radius/.19,.24,1.);
          float alpha=edge*silhouette*width*low*crown*smoothstep(0.,.045,transmission)*climate.x;
          gl_FragColor=vec4(steel,alpha);
        }`,
    })
    return new Mesh(geometry,material)
  }
  return {beam,box,mesh}
}
