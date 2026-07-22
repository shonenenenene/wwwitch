import { NearestFilter, type Material, type Texture } from 'three'

export type PS1MaterialOptions = {
  /** Размер NDC-сетки, к которой прилипают вершины. Меньше — грубее «дрожание». */
  grid?: number
  /** Число уровней на цветовой канал после квантования (имитация 15-битного цвета PS1). */
  colorLevels?: number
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

  const previousOnBeforeCompile = material.onBeforeCompile
  material.onBeforeCompile = (shader, renderer) => {
    previousOnBeforeCompile?.(shader, renderer)

    shader.uniforms.uPsxGrid = { value: grid }
    shader.uniforms.uPsxLevels = { value: colorLevels }

    shader.vertexShader = shader.vertexShader
      .replace(
        'void main() {',
        'uniform float uPsxGrid;\nvarying float vPsxW;\nvoid main() {',
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
	gl_Position.xy /= gl_Position.w;
	gl_Position.xy = floor( gl_Position.xy * uPsxGrid ) / uPsxGrid * gl_Position.w;
	#ifdef USE_MAP
		vMapUv *= gl_Position.w;
	#endif
	vPsxW = gl_Position.w;`,
      )

    shader.fragmentShader = shader.fragmentShader
      .replace(
        'void main() {',
        'uniform float uPsxLevels;\nvarying float vPsxW;\nvoid main() {',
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
	gl_FragColor.rgb = floor( gl_FragColor.rgb * uPsxLevels + 0.5 ) / uPsxLevels;`,
      )
  }

  // Инжектируемый код всегда один и тот же текст — отличаются только значения
  // юниформов, поэтому все PS1-материалы могут смело делить одну программу.
  material.customProgramCacheKey = () => 'ps1'
  material.needsUpdate = true
}

/** Без фильтрации и мип-мапов — на PS1 текстуры сэмплились «в упор», без сглаживания. */
export function applyPS1TextureFiltering(texture: Texture | null | undefined): void {
  if (!texture) return
  texture.magFilter = NearestFilter
  texture.minFilter = NearestFilter
  texture.generateMipmaps = false
  texture.needsUpdate = true
}
