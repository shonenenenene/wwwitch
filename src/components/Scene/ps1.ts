import { Vector4, NearestFilter, type Material, type Texture } from 'three'
import { overcastGLSL, weatherMap } from './overcast.ts'

export type PS1MaterialOptions = {
  colorLevels?: number
  shaft?: boolean
  lighting?: ReturnType<typeof lightingUniforms>
}

export function lightingUniforms() {
  return {
    climate: { value: new Vector4(1, 0, 0, 0) }, seconds: { value: 0 }, shadowX: { value: 0 },
    overcast: { value: weatherMap() },
  }
}

// Оставляем перспективную интерполяцию UV и проекцию вершин Three.js.
// На длинных стенах даже небольшая поправка через clip.w сдвигает швы плит.
export function applyPS1Material(material: Material, options: PS1MaterialOptions = {}): void {
  const { colorLevels = 24, shaft = false } = options
  const previous = material.onBeforeCompile
  material.onBeforeCompile = (shader, renderer) => {
    previous?.(shader, renderer)
    shader.uniforms.uPsxLevels = { value: colorLevels }
    if (shaft) {
      Object.assign(shader.uniforms, options.lighting)
      shader.vertexShader = 'varying vec3 vShaft;\n' + shader.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
         vShaft = (modelMatrix * vec4(transformed, 1.)).xyz;`,
      )
      shader.fragmentShader = `uniform vec4 climate;
        uniform float seconds, shadowX;
        varying vec3 vShaft;
        ${shaftMist}
        ${shader.fragmentShader}`
    }
    shader.fragmentShader = 'uniform float uPsxLevels;\n' + shader.fragmentShader.replace(
      '#include <colorspace_fragment>',
      `#include <colorspace_fragment>
       ${shaft ? atmosphere : ''}
       gl_FragColor.rgb = floor(gl_FragColor.rgb * uPsxLevels + .5) / uPsxLevels;`,
    )
  }
  material.customProgramCacheKey = () => shaft ? 'ps1-shaft' : 'ps1'
  material.needsUpdate = true
}

// В открытых пролётах дальние стены должны растворяться в том же свете, что и небо.
export const shaftMist = `
  float openShaft() {
    return smoothstep(20.,32.,-cameraPosition.z) * (1.-smoothstep(288.,350.,-cameraPosition.z));
  }
  ${overcastGLSL}
  vec3 shaftHorizon(vec3 dir, float glow) {
    float edge = smoothstep(-.48,.15,dir.y) * (1.-smoothstep(.42,.93,dir.y));
    return vec3(.016,.022,.03) + vec3(.045,.055,.072)*edge + vec3(.21,.24,.27)*glow + climate.w*.56;
  }
`

const atmosphere = `
  vec3 ray = vShaft - cameraPosition;
  float dist = max(length(ray), 0.001);
  vec3 dir = ray / dist;
  float garden = climate.x; // Upper haze follows the lift, not the distant facade.
  float wet = climate.y, day = climate.z, flash = climate.w;
  float night = max(0., 1. - garden - day - wet);
  float depth = max(cameraPosition.y - vShaft.y - 2., 0.);
  vec3 lightDir = normalize(vec3(.32,.54,-1.));
  float sun = max(0., dot(lightDir, dir));
  float glow = pow(sun, 8.);
  vec3 p = vShaft;
  float band = p.y + .69*p.x - .43*p.z;
  float arch = fract(band/32.);
  float shade = smoothstep(.44,.45,arch) * (1.-smoothstep(.76,.79,arch));
  float dapple = sin(6.*band) * sin(p.x*3. + p.z*4.) + .3*sin(band*21.);
  float lit = smoothstep(2.4, 3.1, band + dapple*.37) * (1.-smoothstep(10.,11.,band));
  float patio = 1.-smoothstep(8.,13.,-p.z);
  // Отражённые волны проецируются и на вертикальные стены.
  vec2 waterUV = p.xz + p.y*vec2(.51,-.85);
  vec3 swell = vec3(waterUV, waterUV.x-waterUV.y*.75) * vec3(1.7,2.4,1.3);
  vec3 drift = seconds*vec3(.69,-.38,.42);
  vec3 warped = swell + sin(swell.yzx+drift)*.92 + sin(swell.zxy*1.7-drift)*.44;
  vec3 caustic = cos(warped+drift);
  float pool = .5+.5*caustic.x*caustic.y;
  float lace = 1.-smoothstep(.0,.32,abs(dot(caustic,vec3(.75,.91,1.))));
  float shadow = 1.-smoothstep(.65,1.3,length(vec2((p.x-shadowX)/34.,(p.z+647.)/10.)));
  float deep = smoothstep(0.,48.,-p.y-36.);
  vec3 rgb = gl_FragColor.rgb;
  float signal = smoothstep(.91,1.,max(rgb.r,rgb.b));
  vec3 tint = garden * mix(vec3(.58,.65,.58),vec3(1.23,1.24,1.06), lit*patio+.27*(1.-patio))
            + night * vec3(.51,.542,.55) * (1. - shade*.58 + flash*1.55)
            + wet * vec3(.21,.56,.72) * (.44+.4*pool+.4*(1.-deep))
            + day * mix(vec3(.76,.86,.92), vec3(1.67,1.56,1.24), shade);
  vec3 shaded = rgb * mix(tint, vec3(1.), signal*.9);
  // У подножия стен свет гаснет. У воды по ним идут слабые блики.
  float ao = clamp((p.y+.2)*.7,.0,1.);
  shaded *= mix(1.,.75+ao*.25, garden * smoothstep(1.8,4.,abs(p.x)));
  float flicker = wet*(.16+.21*(1.-deep));
  shaded += vec3(.21,.56,.64)*(pool*pool*pool+.53*lace*pool)*flicker;
  shaded *= 1. - .82 * shadow * wet;
  // Вода остаётся в выбоинах на настиле после грозы.
  float slick = smoothstep(.04,.31,-dir.y)*smoothstep(875.,899.,-p.z);
  float sheen = pow(max(dot(dir,normalize(vec3(.12,-.28,-1.))),0.),14.);
  float hollow = sin(p.x*2.6+sin(p.z*5.)) + cos(p.z*3.8+sin(p.x*4.3));
  float puddles = smoothstep(.49,1.1,hollow + .3*sin(p.z*37.+p.x*6.));
  float cloud = smoothstep(288.,342.,-p.z)*(1.-smoothstep(454.,469.,-p.z));
  float rain = night*cloud*smoothstep(.03,.24,-dir.y);
  shaded += vec3(.71,.81,.82)*sheen*(day*slick*(.16+.53*puddles)+rain*(.07+.15*puddles+.42*flash));
  float opening = openShaft();
  shaded *= 1. - night*opening*.78*smoothstep(22.,88.,dist);
  float haze = max(dist - 3., 0.) * (night*mix(.014,.009,opening) + wet*.018 + day*.009)
             + depth * (.036+.056*day);
  if (garden > 0.) {
    haze += garden * gardenDensity(p,dir,dist);
    float light = gardenLight(p);
    shaded += garden * (1.-signal) * light * (rgb*.46 + vec3(.063,.074,.058));
  }
  float f = 1.-exp(-pow(haze,1.54));
  f = mix(f, f*.44, wet*(1.-smoothstep(20.,59.,dist)));
  float top = smoothstep(-.55,.7,dir.y);
  vec3 mist = garden * gardenHorizon(dir,glow)
            + night * mix(vec3(.026,.034,.047) + vec3(.19,.21,.23)*glow + flash*.56, shaftHorizon(dir,glow), opening)
            + wet * mix(vec3(.026,.139,.21),vec3(.41,.78,.96),top*top)
            + day * mix(vec3(.74,.82,.83),vec3(1.,.975,.88),glow+.2);
  // Лучи под единым углом на ближнем и дальнем планах.
  float axis = (dir.x - .6*dir.y)/(abs(dir.z)+.32);
  float shafts = .48 + .26*sin(axis*78.+sin(axis*36.)) + .08*cos(axis*270.) + .18*sin(axis*21.);
  float base = smoothstep(.1,.77,dir.y);
  vec3 veil = glow*(.09+.23*shafts)*vec3(1.,.89,.59)*day
            + vec3(.28,.77,1.)*wet*shafts*(.14*base+.03);
  gl_FragColor.rgb = mix(shaded, mist, f) + veil*smoothstep(.8,13.,dist);
`

/** Без фильтрации и мип-мапов — на PS1 текстуры сэмплились «в упор», без сглаживания. */
export function applyPS1TextureFiltering(texture: Texture | null | undefined): void {
  if (!texture) return
  texture.magFilter = NearestFilter
  texture.minFilter = NearestFilter
  texture.generateMipmaps = false
  texture.needsUpdate = true
}
