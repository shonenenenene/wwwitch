import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, Points, ShaderMaterial, type Vector4 } from 'three'
import { tripContacts } from '../gridTimeline.ts'
import { randomSequence } from '../random.ts'
import { deckHeight } from '../starter.ts'

// One burst per fitting. The first point stays on the contact while the
// remaining filings fan into the room and cool on their downward arcs.
export function cabinTrip(flash:Vector4){
  const rand=randomSequence(8131),positions:number[]=[],velocity:number[]=[],timing:number[]=[]
  for(const {at,x,y,z} of tripContacts){
    const ceiling=y>2
    for(let i=0;i<48;i++){
      const speed=.7+rand()*2.2,a=rand()*Math.PI*2
      positions.push(x,y,z)
      velocity.push(Math.cos(a)*speed,ceiling?-.4-rand()*2:.3+rand()*2.6,
        ceiling?Math.sin(a)*speed:-Math.sign(z)*speed*.76)
      timing.push(at+(i?rand()*.125:0),i?.22+rand()*.39:.26,i?0:1)
    }
  }
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3))
  geometry.setAttribute('velocity',new Float32BufferAttribute(velocity,3))
  geometry.setAttribute('timing',new Float32BufferAttribute(timing,3))
  const uniforms={age:{value:0},height:{value:640},soft:{value:0}}
  const mesh=new Points(geometry,new ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:AdditiveBlending,
    vertexShader:`
      attribute vec3 velocity, timing;
      uniform float age,height,soft;
      varying vec2 direction;
      varying float heat,core;
      void main(){
        float t=age-timing.x, life=clamp(t/timing.y,0.,1.);
        core=timing.z;
        heat=smoothstep(0.,.015,t)*(1.-smoothstep(.12,1.,life));
        float flight=max(t,0.)*(1.-core)*(1.-.72*soft);
        vec3 pos=position+velocity*flight-vec3(0.,4.9*flight*flight,0.);
        heat*=smoothstep(.02,.15,pos.y)*(1.-.72*soft);
        vec4 eye=modelViewMatrix*vec4(pos,1.);
        vec3 tangent=mat3(modelViewMatrix)*(velocity-vec3(0.,9.8*flight,0.));
        direction=normalize(vec2(tangent.x,-tangent.y)+.0001);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(height*mix(.125,.82,core)/max(.4,-eye.z),5.,mix(22.,135.,core));
      }`,
    fragmentShader:`
      varying vec2 direction;
      varying float heat,core;
      void main(){
        vec2 uv=gl_PointCoord*2.-1.;
        float r=dot(uv,uv),across=dot(uv,vec2(direction.y,-direction.x));
        float streak=exp(-3.3*r-44.*across*across);
        float glow=.52*exp(-5.*r)+exp(-68.*r);
        vec3 ember=mix(vec3(1.,.26,.04),vec3(1.,.92,.59),heat);
        gl_FragColor=vec4(mix(ember,vec3(.66,.84,1.),core),heat*mix(streak,glow,core));
      }`,
  }))
  mesh.name='Trailer | breaker discharge'
  mesh.frustumCulled=false
  mesh.visible=false
  return {mesh,update(age:number|null,reduced:boolean,height:number){
    flash.w=0
    mesh.visible=age!==null
    if(age===null)return
    uniforms.age.value=age
    uniforms.height.value=height
    uniforms.soft.value=Number(reduced)
    if(reduced)return
    for(const {at,x,y,z} of tripContacts){
      const t=age-at
      if(t>=0 && t<.24)flash.set(x,y+deckHeight,z,(1-t/.24)**2)
    }
  }}
}
