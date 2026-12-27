import type { Material } from 'three'
import { dawnSkyGLSL } from './dawnSky.ts'

const damMistGLSL = `
  vec4 dawnDamMist(vec3 point) {
    vec3 ray = point - cameraPosition;
    float distanceToWall = max(length(ray), .001);
    float elevation = point.y;
    #ifdef DAWN_TOWERS
      float envelope = smoothstep(78., 330., elevation);
      float range = .68 * smoothstep(180., 820., distanceToWall);
    #else
      float side = abs(point.x);
      float envelope = max(smoothstep(18., 238., elevation),
                           smoothstep(128., 342., side));
      float range = smoothstep(250., 440., distanceToWall);
    #endif
    float veil = 1. - (1. - envelope) * (1. - range);
    if (veil <= 0.) return vec4(0.);
    // The broken edge of the fog layer is broad; avoid noisy individual texels.
    vec2 uv = point.xy * vec2(.0036, .0045) + seconds * vec2(-.001, .00032);
    float scud = texture2D(overcast, uv).r - .5;
    veil = clamp(veil + .42 * scud * 4. * veil * (1. - veil), 0., 1.);
    vec3 weather = dawnStormSky(ray / distanceToWall);
    return vec4(floor(weather * 47.) / 47., veil * smoothstep(.3, .95, climate.z));
  }
`

// Share the distant sky's color, but keep the wall opaque so transparent
// outflow and reflected foreground objects retain ordinary depth ordering.
export function applyDawnDamMist(material: Material, skyline=false): void {
  const basic = material.onBeforeCompile
  material.onBeforeCompile = function (shader, renderer) {
    basic.call(this, shader, renderer)
    const defines=skyline?'#define DAWN_MASS\n#define DAWN_TOWERS':'#define DAWN_MASS'
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>',
      `#include <common>\n${defines}\n${dawnSkyGLSL}\n${damMistGLSL}`)
    shader.fragmentShader = shader.fragmentShader.replace(
      '/ uPsxLevels;',
      `/ uPsxLevels;
       vec4 damWeather = dawnDamMist(vShaft);
       gl_FragColor.rgb = mix(gl_FragColor.rgb * mix(vec3(1.), vec3(.70,.77,.80), climate.z), damWeather.rgb, damWeather.a);`,
    )
  }
  material.customProgramCacheKey = () => skyline?'ps1-shaft-dawn-towers':'ps1-shaft-dawn-dam'
}
