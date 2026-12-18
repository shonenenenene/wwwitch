import { Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from 'three'
import { deploymentCloud } from './flight.ts'

// One clipped, local volume for the drop only. Integrate along a handful of ray
// samples instead of spawning particles or enabling a per-scene postprocess.
export function createDeploymentMist(){
  const {x,y,z,radiusX,radiusY,radiusZ}=deploymentCloud
  const uniforms={
    strength:{value:0},elapsed:{value:0},
    cloudCenter:{value:new Vector3(x,y,z)},
    inverseRadii:{value:new Vector3(1/radiusX,1/radiusY,1/radiusZ)},
  }
  const geo=new PlaneGeometry(2,2)
  const material=new ShaderMaterial({
    transparent:true,depthTest:false,depthWrite:false,toneMapped:false,uniforms,
    vertexShader:`
      varying vec3 vRay;
      void main(){
        vec3 local = vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
        vRay = vec3(dot(viewMatrix[0].xyz,local),dot(viewMatrix[1].xyz,local),dot(viewMatrix[2].xyz,local));
        gl_Position = vec4(position.xy,0.,1.);
      }
    `,
    fragmentShader:`
      varying vec3 vRay;
      uniform float strength,elapsed;
      uniform vec3 cloudCenter,inverseRadii;
      float hash(vec2 p){
        vec3 q = fract(vec3(p.xyx)*.1031);
        q += dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),u=fract(p);
        u=u*u*(3.-2.*u);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);
      }
      void main(){
        vec3 v=normalize(vRay),p0=cameraPosition-cloudCenter;
        vec3 p=p0*inverseRadii,d=v*inverseRadii;
        float a=dot(d,d),b=dot(p,d),c=dot(p,p)-1.;
        float hit=b*b-a*c;
        if(hit<=0.)discard;
        float s=sqrt(hit);
        float enter=max(0.,(-b-s)/a), leave=min(26.,(-b+s)/a);
        float span=leave-enter;
        if(span<=0.)discard;
        float murk=0.;
        for(int i=0;i<5;i++){
          float t=enter+span*(float(i)+.5)/5.;
          vec3 q=p0+v*t;
          vec3 g=q*inverseRadii;
          float cloud=1.-smoothstep(.20,1.,dot(g,g));
          vec2 n=q.xz*vec2(.31,.22)+vec2(elapsed*.67+q.y*.37,-elapsed*.43-q.y*.29);
          float billow=.18+.64*noise(n)+.18*noise(n*2.35+13.);
          murk+=cloud*billow*billow;
        }
        float opacity=(1.-exp(-.235*murk*span/5.))*strength;
        vec3 haze=mix(vec3(.50,.559,.505),vec3(.62,.67,.59),smoothstep(.03,.72,opacity));
        gl_FragColor=vec4(haze,opacity*.92);
      }
    `,
  })
  const mesh=new Mesh(geo,material)
  mesh.name='Deployment cloud'
  mesh.frustumCulled=false
  mesh.renderOrder=912
  mesh.visible=false
  return {
    mesh,
    frame(age:number,strength:number){
      mesh.visible=strength>.001
      if(mesh.visible){
        uniforms.elapsed.value=age
        uniforms.strength.value=strength
      }
    },
    dispose(){geo.dispose();material.dispose()},
  }
}
