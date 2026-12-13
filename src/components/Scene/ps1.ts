import { Vector4, NearestFilter, type Material, type Texture } from 'three'

export type PS1MaterialOptions = {
  /** Размер NDC-сетки, к которой прилипают вершины. Меньше — грубее «дрожание». */
  grid?: number
  /** Число уровней на цветовой канал после квантования (имитация 15-битного цвета PS1). */
  colorLevels?: number
  /** Для длинных пролётов достаточно небольшой доли аффинного искажения. */
  affine?: number
  /** Туман шахты зависит от глубины и высоты относительно настила. */
  shaft?: boolean
  lighting?: ReturnType<typeof lightingUniforms>
}

export function lightingUniforms() {
  return { climate: { value: new Vector4(1, 0, 0, 0) }, seconds: { value: 0 }, shadowX: { value: 0 } }
}

const DEFAULT_GRID = 96
const DEFAULT_COLOR_LEVELS = 24

/**
 * Патчит материал под эстетику PS1 поверх штатного шейдера (через onBeforeCompile),
 * не трогая PBR-освещение, скиннинг и остальные карты — так делаются все три
 * характерных приёма:
 *
 * 1. Vertex snapping: у PS1 не было чисел с плавающей точкой, вершины «прилипали»
 *    к грубой пиксельной сетке — отсюда фирменное дрожание полигонов.
 * 2. Affine texture mapping: GPU консоли не умел perspective-correct интерполяцию UV,
 *    поэтому текстуры «плывут» на наклонных поверхностях. Трюк: домножить UV на w
 *    в вершинном шейдере — аппаратная perspective-correct интерполяция варьинга потом
 *    сама поделит на w, и в фрагментном шейдере достаточно поделить обратно на
 *    интерполированный w, чтобы получить чисто аффинную (экранно-линейную) интерполяцию.
 * 3. Квантование итогового цвета — имитация ограниченной цветовой глубины консоли.
 */
export function applyPS1Material(material: Material, options: PS1MaterialOptions = {}): void {
  const grid = options.grid ?? DEFAULT_GRID
  const colorLevels = options.colorLevels ?? DEFAULT_COLOR_LEVELS
  const { affine = 1, shaft = false } = options

  const previousOnBeforeCompile = material.onBeforeCompile
  material.onBeforeCompile = (shader, renderer) => {
    previousOnBeforeCompile?.(shader, renderer)

    if (shaft) Object.assign(shader.uniforms, options.lighting)
    shader.uniforms.uPsxGrid = { value: grid }
    shader.uniforms.uPsxLevels = { value: colorLevels }
    shader.uniforms.uAffinity = { value: affine }

    shader.vertexShader = shader.vertexShader
      .replace(
        'void main() {',
        'uniform float uPsxGrid;\nuniform float uAffinity;\nvarying float vPsxW;\nvarying vec3 vShaft;\nvoid main() {',
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
	vShaft = (modelMatrix * vec4(transformed, 1.)).xyz;
	if (gl_Position.w > 0.01) {
		gl_Position.xy = floor(gl_Position.xy / gl_Position.w * uPsxGrid + 0.5) / uPsxGrid * gl_Position.w;
	}
	vPsxW = pow(max(gl_Position.w, 0.01), uAffinity);
	#ifdef USE_MAP
		vMapUv *= vPsxW;
	#endif
	`,
      )

    shader.fragmentShader = shader.fragmentShader
      .replace(
        'void main() {',
        'uniform vec4 climate; uniform float seconds, shadowX; uniform float uPsxLevels;\nvarying float vPsxW;\nvarying vec3 vShaft;\nvoid main() {',
      )
      .replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv / vPsxW );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,
      )
      .replace(
        '#include <colorspace_fragment>',
        `#include <colorspace_fragment>
	${shaft ? atmosphere : ''}
	gl_FragColor.rgb = floor( gl_FragColor.rgb * uPsxLevels + 0.5 ) / uPsxLevels;`,
      )
  }

  material.customProgramCacheKey = () => shaft ? 'ps1-shaft' : 'ps1'
  material.needsUpdate = true
}

const atmosphere = `
  vec3 ray = vShaft - cameraPosition;
  float dist = max(length(ray), 0.001);
  vec3 dir = ray / dist;
  float garden = climate.x * (1.-.94*smoothstep(21.,43.,-vShaft.z));
  float wet = climate.y, day = climate.z, flash = climate.w;
  float night = max(0., 1. - garden - day - wet);
  float depth = max(cameraPosition.y - vShaft.y - 2., 0.);
  vec3 lightDir = normalize(vec3(.32,.54,-1.));
  float sun = max(0., dot(lightDir, dir));
  float glow = pow(sun, 8.);
  float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711, .005837))));
  vec3 p = vShaft;
  float band = p.y + .69*p.x - .43*p.z;
  float arch = fract(band/32.);
  float shade = smoothstep(.44,.45,arch) * (1.-smoothstep(.76,.79,arch));
  float dapple = sin(6.*band) * sin(p.x*3. + p.z*4.) + .3*sin(band*21.);
  float lit = smoothstep(2.4, 3.1, band + dapple*.37) * (1.-smoothstep(10.,11.,band));
  float patio = 1.-smoothstep(8.,13.,-p.z);
  float pool = .5+.5*sin(p.z*1.6+p.x*.72+seconds*.8+sin(p.x)) * cos(p.x*1.15+seconds*.4+p.y*.76+sin(p.z));
  float shadow = 1.-smoothstep(.65,1.3,length(vec2((p.x-shadowX)/34.,(p.z+647.)/10.)));
  float deep = smoothstep(0.,48.,-p.y-36.);
  vec3 rgb = gl_FragColor.rgb;
  float signal = smoothstep(.91,1.,max(rgb.r,rgb.b));
  vec3 tint = garden * mix(vec3(.58,.65,.58),vec3(1.48,1.34,.98), lit*patio+.27*(1.-patio))
            + night * vec3(.51,.542,.55) * (1. - shade*.58 + flash*1.55)
            + wet * vec3(.21,.56,.72) * (.44+.4*pool+.4*(1.-deep))
            + day * mix(vec3(.76,.86,.92), vec3(1.67,1.56,1.24), shade);
  vec3 shaded = rgb * mix(tint, vec3(1.), signal*.9);
  // У подножия стен свет гаснет. У воды по ним идут слабые блики.
  float ao = clamp((p.y+.2)*.7,.0,1.);
  shaded *= mix(1.,.75+ao*.25, garden * smoothstep(1.8,4.,abs(p.x)));
  shaded += vec3(.28,.49,.5)*pow(pool, 5.)*(wet*.21 + garden*(1.-ao)*.24);
  shaded *= 1. - .82 * shadow * wet;
  // Блики на мокром настиле сразу после всплытия.
  float slick = smoothstep(.08,.58,-dir.y)*smoothstep(875.,904.,-p.z);
  float sheen = pow(max(dot(dir,normalize(vec3(.12,-.28,-1.))),0.),14.);
  shaded += vec3(.71,.81,.82)*day*sheen*slick*(.09+.52*pool);
  float haze = max(dist - 3., 0.) * (garden*.031 + night*.014 + wet*.018 + day*.009)
             + depth * (.036+.056*day);
  float f = 1.-exp(-pow(haze,1.54));
  f = mix(f, f*.44, wet*(1.-smoothstep(20.,59.,dist)));
  float top = smoothstep(-.55,.7,dir.y);
  vec3 mist = garden * mix(vec3(.46,.51,.42),vec3(1.,.94,.72),.4*top+glow*.6)
            + night * (vec3(.026,.034,.047) + vec3(.19,.21,.23)*glow + flash*.56)
            + wet * mix(vec3(.026,.139,.21),vec3(.41,.78,.96),top*top)
            + day * mix(vec3(.74,.82,.83),vec3(1.,.975,.88),glow+.2);
  // Лучи под единым углом на ближнем и дальнем планах.
  float axis = (dir.x - .6*dir.y)/(abs(dir.z)+.32);
  float shafts = .48 + .26*sin(axis*78.+sin(axis*36.)) + .08*cos(axis*270.) + .18*sin(axis*21.);
  float base = smoothstep(.1,.77,dir.y);
  vec3 veil = vec3(1.,.89,.59)*glow*(.09+.23*shafts)*(garden+day)
            + vec3(.28,.77,1.)*wet*shafts*(.14*base+.03);
  gl_FragColor.rgb = mix(shaded, mist, f) + veil*smoothstep(.8,13.,dist);
  gl_FragColor.rgb += (grain - .5)*.045;
`

/** Без фильтрации и мип-мапов — на PS1 текстуры сэмплились «в упор», без сглаживания. */
export function applyPS1TextureFiltering(texture: Texture | null | undefined): void {
  if (!texture) return
  texture.magFilter = NearestFilter
  texture.minFilter = NearestFilter
  texture.generateMipmaps = false
  texture.needsUpdate = true
}
