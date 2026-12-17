import type { Material } from 'three'
import { dawnSkyGLSL } from './dawnSky.ts'

const damMistGLSL = `
  vec4 dawnDamMist(vec3 point) {
    vec3 ray = point - cameraPosition;
    float distanceToWall = max(length(ray), .001);
    float elevation = point.y;
    float side = abs(point.x);
    float envelope = max(smoothstep(18., 238., elevation),
                         smoothstep(128., 342., side));
    float range = smoothstep(250., 440., distanceToWall);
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
export function applyDawnDamMist(material: Material): void {
  const basic = material.onBeforeCompile
  material.onBeforeCompile = function (shader, renderer) {
    basic.call(this, shader, renderer)
    // Unlike the terrace, the face below the storm is in broad overcast,
    // not in the repeating shafts of direct sunlight.
    shader.fragmentShader = shader.fragmentShader.replace(
      'day * mix(vec3(.76,.86,.92), vec3(1.67,1.56,1.24), shade)',
      'day * vec3(.75,.83,.86)',
    )
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>',
      `#include <common>\n${dawnSkyGLSL}\n${damMistGLSL}`)
    shader.fragmentShader = shader.fragmentShader.replace(
      '/ uPsxLevels;',
      `/ uPsxLevels;
       vec4 damWeather = dawnDamMist(vShaft);
       gl_FragColor.rgb = mix(gl_FragColor.rgb * mix(vec3(1.), vec3(.70,.77,.80), climate.z), damWeather.rgb, damWeather.a);`,
    )
  }
  material.customProgramCacheKey = () => 'ps1-shaft-dawn-dam'
}
