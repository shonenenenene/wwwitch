import { dawnSkyGLSL } from './layers/dawnSky.ts'
import { industrialHaze } from './layers/industrialHaze.ts'
import {
  AdditiveBlending, BackSide, BufferGeometry, Float32BufferAttribute, Mesh, Points, ShaderMaterial,
  SphereGeometry, Vector2,
} from 'three'
import { randomSequence } from './random.ts'
import type { XYZ } from './batch'
import { cabin } from './home.ts'
import { repairShedSite as shop } from './repairYard.ts'
import { homeX, homeZ, transformer, lift } from './starter.ts'
import { shaftMist, type lightingUniforms } from '../components/Scene/ps1.ts'

export function makeSky(lighting: ReturnType<typeof lightingUniforms>) {
  const sky = new Mesh(new SphereGeometry(480, 32, 18), new ShaderMaterial({
    side: BackSide, depthWrite: false, uniforms: { ...lighting, stormBolt: { value: new Vector2() } },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
        gl_Position.z = gl_Position.w;
      }
    `,
    fragmentShader: `
      varying vec3 vDir;
      uniform vec4 climate; uniform float seconds; uniform vec2 stormBolt;
      ${shaftMist}
      ${industrialHaze}
      ${dawnSkyGLSL}
      float strand(float x,float h,float start,float width,float seed) {
        float stage=h*10.;
        float index=floor(stage);
        float a=(hash(vec2(index,seed))-.5)*.032;
        float b=(hash(vec2(index+1.,seed))-.5)*.032;
        float shift=mix(a,b,fract(stage))+.021*sin(h*6.+seed);
        float edge=abs(x - (start+shift));
        return exp(-edge*edge/(width*width));
      }
      vec3 distantBolt(vec3 dir,float clouds) {
        if (stormBolt.x < .005 || dir.z > -.4 || dir.y < .27 || dir.y > .85) return vec3(0.);
        float x=atan(dir.x,-dir.z)-stormBolt.y;
        float h=atan(dir.y,length(dir.xz))-.25;
        float taper=smoothstep(.04,.10,h)*(1.-smoothstep(.48,.65,h));
        float seed=floor(seconds / 16. + .175);
        float stroke=strand(x,h,0.,.0028,seed);
        float forkTaper=smoothstep(.16,.27,h)*(1.-smoothstep(.318,.36,h));
        float forkA=strand(x,h,(.34-h)*.57,.002,seed+7.)*forkTaper;
        float forkB=strand(x,h,(h-.44)*.42,.0018,seed+2.)
          *smoothstep(.23,.30,h)*(1.-smoothstep(.39,.443,h));
        float halo=strand(x,h,0.,.015,seed)*.24;
        return vec3(.54,.67,.95)*stormBolt.x*taper*(.51+.33*clouds)*
          (stroke*1.35+forkA*.59+forkB*.52+halo);
      }
      void main() {
        vec3 dir = normalize(vDir);
        vec3 sun = normalize(vec3(.32,.54,-1.));
        float horizonGlow = pow(max(dot(dir,sun),0.),8.);
        if (climate.x >= 1.) {
          vec3 overcastSky = gardenHorizon(dir,horizonGlow);
          gl_FragColor = vec4(floor(overcastSky*46.+.5)/46.,1.);
          return;
        }
        float clouds = skyCloudCover(dir);
        float d = length(dir-sun);
        float glow = exp(-d*d*4.);
        float night = max(0., 1.-climate.x-climate.y-climate.z);
        float above = smoothstep(-.55,.7,dir.y);
        vec3 daylight = climate.z>0.?dawnStormSky(dir,clouds,d,glow):vec3(0.);
        vec3 sky = climate.x * gardenHorizon(dir,horizonGlow)
          + climate.y * mix(vec3(.026,.139,.21),vec3(.41,.78,.96),above*above)
          + climate.z * daylight
          + night*blackFalloff()*mix((vec3(.025,.032,.04)+vec3(.16,.18,.22)*glow+climate.w*.56)*(.5+clouds),
                      shaftHorizon(dir,horizonGlow),openShaft())
          + climate.w*shaftBlackout()*vec3(.085,.108,.146)*(.65+.45*clouds+.2*above);
        float bay=smoothstep(563.,596.,-cameraPosition.z)*(1.-smoothstep(789.,815.,-cameraPosition.z));
        sky=mix(sky,millSky(dir.y),bay);
        if(cameraPosition.z < -850.)
          sky=mix(sky,mix(vec3(.006,.026,.043),vec3(.034,.12,.166),smoothstep(-.7,.12,dir.y)),
            climate.y*(1.-smoothstep(.0,.28,dir.y)));
        sky += distantBolt(dir,clouds);
        // Наверху квантуем так же, как бетон: без контура на границе тумана.
        float levels = mix(47.,46.,climate.x);
        gl_FragColor = vec4(floor(sky * levels + .5*climate.x) / levels,1.);
      }
    `,
  }))
  sky.material.addEventListener('dispose', () => lighting.overcast.value.dispose())
  sky.frustumCulled = false
  sky.renderOrder = 10
  return sky
}

export function lights(positions: XYZ[], red: boolean, amber: XYZ[] = []) {
  const geometry = new BufferGeometry()
  // Сигнальные фонари опор и красные огни шахты — один пакет точек.
  const points = positions.concat(amber)
  geometry.setAttribute('position', new Float32BufferAttribute(points.flat(), 3))
  // Для янтарных линз атрибут задаёт пик яркости; ноль оставляет обычный огонь шахты.
  geometry.setAttribute('amber', new Float32BufferAttribute(new Float32Array(points.length).fill(.57,positions.length), 1))
  const material = new ShaderMaterial({
    uniforms: { height: { value: 500 }, clock: { value: 0 }, yardVoltage: { value: 1 }, red: { value: red }, garden: { value: 1 } },
    vertexShader: `
      uniform float height, clock, garden, yardVoltage;
      uniform bool red;
      attribute float amber;
      varying float power, scatter;
      varying vec3 tint;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position,1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(height*1.9/max(-mv.z,.1), 3., 220.);
        scatter = 0.;
        power = (1.-smoothstep(4., 142., -mv.z));
        tint = red ? vec3(1.,.105,.018) : vec3(.8,.88,1.);
        if (amber > 0.) {
          float range = length(mv.xyz);
          scatter = smoothstep(30.,124.,range);
          // У линзы остаётся тёплый накал между импульсами. Вдали свет
          // переходит из точечного ядра в более широкий ореол в облаках.
          float phase = clock*1.07 + position.z*.084 + position.x*.021;
          float pulse = smoothstep(.62,.99,sin(phase));
          float idle = mix(.33,.61,scatter);
          power = garden*amber*mix(1.,.69,scatter)*mix(idle,1.,pulse)
                  *(1.-smoothstep(160.,224.,range));
          gl_PointSize = clamp(height*(2.45/max(range,1.)+.075*scatter),10.,180.);
          tint = mix(vec3(1.,.34,.04),vec3(1.,.46,.16),scatter);
          // The nearest three service lamps signal a local fault. The distant grid stays live.
          if(distance(position.xz,vec2(${transformer.x},${transformer.z}))<22.){
            tint=mix(vec3(1.,.014,.006),tint,yardVoltage);
            power=mix(garden*(.13+.84*smoothstep(-.26,.55,sin(clock*3.1+.4))),power,yardVoltage);
          }
        } else if(red) {
          power *= .17 + .83*smoothstep(-.12,.24,sin(position.z*14.+clock*2.7));
          if(abs(position.x)<.01 && abs(position.z-(${(-lift.entry+.41).toFixed(2)}))<.035) power*=yardVoltage;
        }
      }
    `,
    fragmentShader: `
      varying float power, scatter;
      varying vec3 tint;
      void main() {
        float r = length(gl_PointCoord-.5)*2.;
        float halo = pow(max(1.-r,0.),4.);
        float lamp = halo*.95+1.-smoothstep(.05,.12,r);
        if (scatter > 0.) {
          float fog = 1.05*exp(-44.*r*r)+.34*exp(-6.8*r*r);
          lamp = mix(lamp,fog,scatter);
        }
        gl_FragColor = vec4(tint,power*lamp);
      }
    `,
    transparent: true, depthWrite: false, blending: AdditiveBlending,
  })
  return new Points(geometry, material)
}

export function dust(lighting: ReturnType<typeof lightingUniforms>) {
  const rand = randomSequence(1134)
  const geometry = new BufferGeometry()
  // Первые 420 точек — прежняя пыль нижней шахты. Второй поток гаснет при спуске.
  const points = Array.from({ length: 420 }, () => [(rand() - .5) * 32, rand() * 18, rand() * 36])
  const flutter = new Float32Array((points.length+1080)*2)
  for (let i=0; i<1080; i++) {
    flutter[points.length*2] = .12+.88*rand()
    flutter[points.length*2+1] = rand()*6.283
    points.push([rand()*30,rand()*13,rand()*30])
  }
  geometry.setAttribute('position', new Float32BufferAttribute(points.flat(), 3))
  geometry.setAttribute('flutter', new Float32BufferAttribute(flutter, 2))
  const material = new ShaderMaterial({
    uniforms: { time: { value: 0 }, climate: lighting.climate },
    vertexShader: `
      uniform float time;
      uniform vec4 climate;
      attribute vec2 flutter;
      varying float alpha, flake, tilt;
      void main() {
        flake = flutter.x;
        tilt = 0.;
        if ((flake > 0. && climate.x == 0.) || (flake == 0. && climate.x == 1.)) {
          gl_Position = vec4(3.,3.,1.,1.);
          gl_PointSize = 1.;
          alpha = 0.;
          return;
        }
        if (flake == 0.) {
          vec3 pos = vec3(mod(position.x-cameraPosition.x+time*.22,32.)-16.,mod(position.y-cameraPosition.y-time*.1,18.)-6.,
                          mod(position.z-cameraPosition.z,36.)-18.);
          vec4 mv = viewMatrix*vec4(pos+cameraPosition,1.);
          gl_Position = projectionMatrix*mv;
          gl_PointSize = 1.+step(-4.,mv.z);
          alpha = (1.-smoothstep(3.,16.,length(pos)))*smoothstep(.2,1.3,-mv.z)*.68*(1.-climate.x);
          return;
        }
        float motion = flutter.y + time*(.64+.47*flake);
        vec3 wind = vec3(.32+flake*.16,-.062-flake*.16,-.085)*time;
        wind += vec3(.29*sin(motion),.13*cos(motion),.31*sin(.47*motion));
        vec3 span = vec3(30.,13.,30.);
        vec3 pos = mod(position+wind-cameraPosition,span)-span*.5;
        vec3 world = pos+cameraPosition;
        vec4 mv = viewMatrix*vec4(world,1.);
        gl_Position = projectionMatrix*mv;
        gl_PointSize = clamp((7.+14.*flake)/max(-mv.z,.1),1.25,5.4);
        tilt = .75*sin(motion);
        float mask = smoothstep(.5,1.7,-mv.z)*(1.-smoothstep(6.,14.,length(pos)));
        mask *= 1.-smoothstep(5.,6.5,abs(pos.y));
        if (abs(world.x-${homeX.toFixed(2)})<${cabin.half} &&
            world.z>${homeZ+cabin.front} && world.z<${homeZ+cabin.back} && world.y<${cabin.height}) mask=0.;
        vec2 bay=world.xz-vec2(${shop.x},${shop.z});
        bay = mat2(${Math.cos(shop.yaw)},${Math.sin(shop.yaw)},${-Math.sin(shop.yaw)},${Math.cos(shop.yaw)})*bay;
        if(abs(bay.x)<${shop.width/2} && abs(bay.y)<${shop.depth/2} && world.y<3.) mask=0.;
        alpha = climate.x*mask*(.46+.33*flake+.13*sin(motion*1.5));
      }
    `,
    fragmentShader: `
      varying float alpha, flake, tilt;
      void main(){
        if (flake == 0.) {
          gl_FragColor = vec4(.95,.86,.73,alpha);
          return;
        }
        vec2 uv = gl_PointCoord-.5;
        uv.x = (uv.x+uv.y*tilt)*1.3;
        float edge = 1.-smoothstep(.18,.56,length(uv));
        vec3 tone = mix(vec3(.69,.77,.71),vec3(.94,.91,.77),flake);
        gl_FragColor = vec4(tone,alpha*edge);
      }`,
    transparent: true, depthWrite: false,
  })
  const mesh = new Points(geometry, material)
  mesh.frustumCulled = false
  return mesh
}
