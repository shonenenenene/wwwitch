import {
  AdditiveBlending, BackSide, BufferGeometry, Float32BufferAttribute, Mesh, Points, ShaderMaterial,
  SphereGeometry,
} from 'three'
import { randomSequence } from './random'
import type { XYZ } from './batch'

import { shaftMist, type lightingUniforms } from '@/components/Scene/ps1'

export function makeSky(lighting: ReturnType<typeof lightingUniforms>) {
  const sky = new Mesh(new SphereGeometry(480, 32, 18), new ShaderMaterial({
    side: BackSide, depthWrite: false, uniforms: lighting,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
      }
    `,
    fragmentShader: `
      varying vec3 vDir;
      uniform vec4 climate; uniform float seconds;
      ${shaftMist}
      float hash(vec2 p) { return fract(sin(dot(mod(p, 91.), vec2(23.17, 74.73))) * 4584.32); }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 t = smoothstep(0.,1.,fract(p));
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),t.x),
                   mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),t.x),t.y);
      }
      void main() {
        vec3 dir = normalize(vDir);
        vec3 sun = normalize(vec3(.32,.54,-1.));
        vec2 p = dir.xz / (max(dir.y,0.) + .13);
        p.y *= 2.8; p.x += seconds*.009;
        float clouds = noise(p*1.6)*.52 + noise(p*4.4)*.26 + noise(p*11.)*.14 + noise(p*27.)*.08;
        float d = length(dir-sun);
        float glow = exp(-d*d*4.);
        float night = max(0., 1.-climate.x-climate.y-climate.z);
        float above = smoothstep(-.55,.7,dir.y);
        vec3 daylight = mix(vec3(.85,.89,.87), vec3(.24,.34,.44), smoothstep(.025,.7,dir.y));
        daylight += (clouds-.5)*smoothstep(.0,.24,dir.y)*1.13;
        daylight += vec3(.48,.4,.29)*glow + .58*exp(-d*d*36.);
        vec3 sky = climate.x * mix(vec3(.53,.61,.52),vec3(.99,.93,.7),.55*above+.45*glow)
          + climate.y * mix(vec3(.026,.139,.21),vec3(.41,.78,.96),above*above)
          + climate.z * daylight
          + night*mix((vec3(.025,.032,.04)+vec3(.16,.18,.22)*glow+climate.w*.56)*(.5+clouds),
                      shaftHorizon(dir,pow(max(dot(dir,sun),0.),8.)),openShaft());
        sky += (hash(gl_FragCoord.xy)-.5)*.045;
        gl_FragColor = vec4(floor(sky * 47.) / 47.,1.);
      }
    `,
  }))
  sky.frustumCulled = false
  sky.renderOrder = 10
  return sky
}

export function lights(positions: XYZ[], red: boolean) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions.flat(), 3))
  const material = new ShaderMaterial({
    uniforms: { height: { value: 500 }, clock: { value: 0 }, red: { value: red } },
    vertexShader: `
      uniform float height, clock;
      uniform bool red;
      varying float power;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position,1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(height*1.9/max(-mv.z,.1), 3., 220.);
        power = (1.-smoothstep(4., 142., -mv.z));
        if(red) power *= .17 + .83*smoothstep(-.12,.24,sin(position.z*14.+clock*2.7));
      }
    `,
    fragmentShader: `
      varying float power;
      uniform bool red;
      void main() {
        float r = length(gl_PointCoord-.5)*2.;
        float halo = pow(max(1.-r,0.),4.);
        gl_FragColor = vec4(red ? vec3(1.,.105,.018) : vec3(.8,.88,1.),power*(halo*.95+1.-smoothstep(.05,.12,r)));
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
        vec3 pos = vec3(mod(position.x-cameraPosition.x+time*.22,32.)-16.,mod(position.y-cameraPosition.y-time*.1,18.)-6.,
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
