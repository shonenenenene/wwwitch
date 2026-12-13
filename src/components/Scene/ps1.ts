import { NearestFilter, type Material, type Texture } from 'three'

export type PS1MaterialOptions = {
  /** Размер NDC-сетки, к которой прилипают вершины. Меньше — грубее «дрожание». */
  grid?: number
  /** Число уровней на цветовой канал после квантования (имитация 15-битного цвета PS1). */
  colorLevels?: number
  /** Для длинных пролётов достаточно небольшой доли аффинного искажения. */
  affine?: number
  /** Туман шахты зависит от глубины и высоты относительно настила. */
  shaft?: boolean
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
        'uniform float uPsxLevels;\nvarying float vPsxW;\nvarying vec3 vShaft;\nvoid main() {',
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
  float dist = length(ray);
  vec3 dir = ray / dist;
  float lit = pow(max(dot(dir, normalize(vec3(0.055, 0.36, -1.0))), 0.0), 9.);
  float depth = max(-vShaft.y, 0.);
  float haze = max(dist - 11., 0.) * 0.011 + depth * 0.029;
  float f = 1. - exp(-pow(haze, 1.52));
  vec3 mist = mix(vec3(0.48, 0.52, 0.515), vec3(.98, .86, .70), lit);
  mist = mix(mist, vec3(0.37, 0.395, 0.38), smoothstep(0., 95., depth));
  // Полосы тени от верхних эстакад остаются на месте при поворотах камеры.
  float band = fract((vShaft.y + .54 * vShaft.x - .27 * vShaft.z) / 26.);
  float shadow = smoothstep(.48,.49,band) * (1.-smoothstep(.87,.89,band));
  float inLight = smoothstep(.45, .88, gl_FragColor.r);
  vec3 shade = mix(vec3(.86,.91,.94), vec3(.48,.52,.57), shadow);
  gl_FragColor.rgb *= mix(shade, vec3(1.), inLight);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, mist, f);
  float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711, .005837))));
  gl_FragColor.rgb += (grain - .5) * .043;
`

/** Без фильтрации и мип-мапов — на PS1 текстуры сэмплились «в упор», без сглаживания. */
export function applyPS1TextureFiltering(texture: Texture | null | undefined): void {
  if (!texture) return
  texture.magFilter = NearestFilter
  texture.minFilter = NearestFilter
  texture.generateMipmaps = false
  texture.needsUpdate = true
}
