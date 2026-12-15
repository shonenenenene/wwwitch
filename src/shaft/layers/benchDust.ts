import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, Points, ShaderMaterial } from 'three'
import { randomSequence } from '../random.ts'
import { repairShedSite as shop } from '../repairYard.ts'

// Частицы в локальных координатах гаража. Свет заметнее прямо под плафоном.
export function benchDust() {
  const rand=randomSequence(82)
  const seeds=Array.from({length:272},()=>[(rand()-.5)*3.24,rand(),rand()*1.68])
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(seeds.flat(),3))
  const material=new ShaderMaterial({
    transparent:true,depthWrite:false,blending:AdditiveBlending,
    uniforms:{seconds:{value:0}},
    vertexShader:`
      uniform float seconds;
      varying float strength;
      void main(){
        float phase=position.y*61.+position.x*5.;
        float t=seconds*(.53+.22*sin(phase));
        float drop=fract(position.y-.043*t);
        vec3 p=vec3(position.x+.14*sin(t+phase),.87+1.49*drop,position.z+.12*cos(t+phase));
        float cone=1.-smoothstep(.21,.98+(1.-drop)*.61,length(vec2(p.x*.72,p.z-1.42)));
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        float d=-mv.z;
        gl_PointSize=clamp(9./max(.2,d),1.45,3.5);
        strength=.74*cone*smoothstep(0.,.14,drop)*(1.-smoothstep(.9,1.,drop))
          *smoothstep(.17,.61,d)*(1.-smoothstep(4.,8.,d))*(.6+.4*sin(phase+2.7*t));
      }`,
    fragmentShader:`
      varying float strength;
      void main(){
        float rim=1.-smoothstep(.08,.51,length(gl_PointCoord-.5));
        gl_FragColor=vec4(1.,.79,.44,strength*rim);
      }`,
  })
  const dust=new Points(geometry,material)
  dust.position.set(shop.x,0,shop.z)
  geometry.computeBoundingSphere()
  geometry.boundingSphere!.radius+=2
  return dust
}
