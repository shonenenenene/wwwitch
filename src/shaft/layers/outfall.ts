import { BufferGeometry, Float32BufferAttribute, Mesh, ShaderMaterial } from 'three'
import { dawnDamSpills } from './dawnDam.ts'
import { noise } from '../waterShaders.ts'

// Each nozzle feeds a single closed cross-section. Flight time is linear in
// horizontal distance, so the surface markings accelerate with the falling jet.
export function jetsGeometry(){
  const xyz:number[]=[],uv:number[]=[],indices:number[]=[]
  const sides=44,rows=64
  for(const flow of dawnDamSpills){
    for(let i=0;i<=rows;i++){
      const t=i/rows*1.0625
      const slope=2*t*(flow.y-flow.bottom)/flow.reach,ny=1/Math.hypot(1,slope)
      const width=flow.width*.5*(1-.19*Math.sin(2.6*t)+t*t*.37)
      // Leave the rider just clear of the crest as the tangent pitches
      // downward. Otherwise a centreline eye crosses inside the water.
      const thickness=2.31*Math.sqrt(ny)+.37*t*t
      const off=thickness+.74-2.95*ny
      for(let j=0;j<sides;j++){
        const a=Math.PI*2*j/sides,q=Math.sin(a)*thickness-off
        const k=xyz.length/3
        xyz.push(flow.x+width*Math.cos(a),flow.y+(flow.bottom-flow.y)*t*t+q*ny,
          flow.z-flow.reach*t-q*ny*slope)
        uv.push(a,t)
        if(i){
          const next=j===sides-1?k-j:k+1
          indices.push(k-sides,k,next,next,next-sides,k-sides)
        }
      }
    }
  }
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(xyz,3))
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  return geo
}

export function outfallJets(seconds:{value:number}){
  const jet=new Mesh(jetsGeometry(),new ShaderMaterial({
    uniforms:{seconds},
    vertexShader:`
      uniform float seconds;
      varying vec3 flow,wp;
      void main(){
        float a=uv.x,t=uv.y;
        float u=t*3.09-seconds;
        vec2 side=vec2(cos(a),sin(a));
        flow=vec3(side,u);
        float ripple=sin(a*9.+u*9.+sin(a*4.+u*3.))+.6*sin(a*14.-u*6.);
        float h=.103*ripple*smoothstep(.0,.17,t);
        wp=position+vec3(side.x,side.y,-side.y*t*1.8)*h;
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
    fragmentShader:`
      ${noise}
      varying vec3 flow,wp;
      void main(){
        vec3 eye=normalize(cameraPosition-wp);
        vec3 N=normalize(cross(dFdx(wp),dFdy(wp)));
        float edge=1.-abs(dot(N,eye));
        float across=flow.x*12.+flow.y*2.;
        float t=flow.z*3.6;
        float roll=n(vec2(across*.68,t*.84));
        float curl=n(vec2(across*2.+roll*1.7,t*1.9+roll));
        float filaments=n(vec2(across*10.+roll*5.+curl*4.,t*2.4));
        float fizz=n(vec2(across*41.+curl*7.,t*19.));
        float spray=.29*(1.-smoothstep(-37.,17.,wp.y));
        float crest=smoothstep(.45,.89,.31*roll+.26*curl+.30*filaments+.13*fizz+spray+.17*edge);
        vec3 aqua=mix(vec3(.016,.125,.15),vec3(.077,.45,.45),.23+.49*curl+.27*edge);
        vec3 c=mix(aqua,vec3(.77,.94,.90),crest*(.64+.36*fizz));
        c+=vec3(.22,.37,.34)*pow(max(0.,dot(N,normalize(vec3(.4,.79,-.32)))),8.)*filaments;
        float range=length(wp-cameraPosition);
        c=mix(c,vec3(.33,.54,.57),.41*smoothstep(26.,100.,range));
        gl_FragColor=vec4(palette(c),1.);
      }`,
  }))
  jet.name='Pressure jets'
  return jet
}
