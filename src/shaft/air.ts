import {
  AdditiveBlending, BackSide, BufferGeometry, Float32BufferAttribute, Mesh, Points, ShaderMaterial,
  SphereGeometry,
} from 'three'
import { randomSequence } from './materials'
import type { XYZ } from './batch'

export function makeSky() {
  const sky = new Mesh(new SphereGeometry(480, 32, 18), new ShaderMaterial({
    side: BackSide, depthWrite: false,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
      }
    `,
    fragmentShader: `
      varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(mod(p, 91.), vec2(23.17, 74.73))) * 4584.32); }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 t = smoothstep(0.,1.,fract(p));
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),t.x),
                   mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),t.x),t.y);
      }
      void main() {
        vec3 dir = normalize(vDir);
        vec3 sun = normalize(vec3(.055,.36,-1.));
        vec2 p = dir.xz / (max(dir.y,0.) + .13);
        p.y *= 2.8;
        float clouds = noise(p*1.6)*.52 + noise(p*4.4)*.26 + noise(p*11.)*.14 + noise(p*27.)*.08;
        float d = length(dir-sun);
        vec3 sky = mix(vec3(.69,.7,.65),vec3(.32,.365,.36), smoothstep(.05,.87,dir.y));
        sky += (clouds-.5) * .32;
        sky += vec3(.34,.26,.18)*exp(-d*d*3.1);
        sky += vec3(.21,.045,.009)*exp(-d*6.);
        sky = mix(sky, vec3(1.,.255,.093) + clouds*vec3(0.,.26,.19), 1.-smoothstep(.119,.121,d));
        sky += (hash(gl_FragCoord.xy)-.5)*.069;
        gl_FragColor = vec4(floor(sky * 47.) / 47.,1.);
      }
    `,
  }))
  sky.frustumCulled = false
  sky.renderOrder = 10
  return sky
}

export function lights(positions: XYZ[]) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions.flat(), 3))
  const material = new ShaderMaterial({
    uniforms: { height: { value: 500 } },
    vertexShader: `
      uniform float height;
      varying float power;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position,1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(height*1.9/max(-mv.z,.1), 3., 220.);
        power = 1.-smoothstep(4., 120., -mv.z);
      }
    `,
    fragmentShader: `
      varying float power;
      void main() {
        float r = length(gl_PointCoord-.5)*2.;
        float halo = pow(max(1.-r,0.),4.);
        gl_FragColor = vec4(vec3(1.,.115,.018),power*(halo*.95+1.-smoothstep(.05,.12,r)));
      }
    `,
    transparent: true, depthWrite: false, blending: AdditiveBlending,
  })
  return new Points(geometry, material)
}

export function dust() {
  const rand = randomSequence(1134)
  const geometry = new BufferGeometry()
  const points = Array.from({ length: 420 }, () => [(rand() - .5) * 32, rand() * 18, rand() * 36])
  geometry.setAttribute('position', new Float32BufferAttribute(points.flat(), 3))
  const material = new ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: `
      uniform float time;
      varying float alpha;
      void main() {
        vec3 pos = vec3(mod(position.x+time*.45,32.)-16.,mod(position.y-time*.24,18.)-6.,
                        mod(position.z-cameraPosition.z,36.)-18.);
        vec4 mv = viewMatrix*vec4(pos+cameraPosition,1.);
        gl_Position = projectionMatrix*mv;
        gl_PointSize = 1.+step(-4.,mv.z);
        alpha = (1.-smoothstep(3.,16.,length(pos)))*smoothstep(.2,1.3,-mv.z);
      }
    `,
    fragmentShader: `varying float alpha; void main(){gl_FragColor=vec4(.95,.86,.73,alpha*.68);}`,
    transparent: true, depthWrite: false,
  })
  const mesh = new Points(geometry, material)
  mesh.frustumCulled = false
  return mesh
}
