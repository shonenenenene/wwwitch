import type { Material } from 'three'
import { applyPS1Material, shaftMist, type lightingUniforms } from '../../components/Scene/ps1.ts'
import { homeX, homeZ } from '../starter.ts'
import { cabin } from '../home.ts'
import { computerX } from './electronics.ts'
import { deckHeight } from '../starter.ts'

const varyings = 'varying vec3 vCabinWorld; varying float vOutside;\n'

// Не освещаем вагончик вторично: лампы и тени мебели уже запечены.
// На удалении корпус и листы за окнами теряются в том же тумане, что и настил.
export function applyCabinGrade(material: Material, lighting: ReturnType<typeof lightingUniforms>) {
  applyPS1Material(material, { colorLevels: 46 })
  const basic = material.onBeforeCompile
  material.customProgramCacheKey = () => 'ps1-cabin'
  material.onBeforeCompile = (shader, renderer) => {
    basic(shader, renderer)
    Object.assign(shader.uniforms, lighting)
    // В GLB цвет закодирован как sqrt(linear / 2). Восстанавливаем до интерполяции.
    shader.vertexShader = varyings + shader.vertexShader.replace(
      '#include <color_vertex>',
      `#include <color_vertex>
       #ifdef USE_COLOR_ALPHA
         vColor.rgb = 2. * vColor.rgb * vColor.rgb;
       #endif`,
    ).replace(
      '#include <project_vertex>',
      `#include <project_vertex>
       vCabinWorld = (modelMatrix * vec4(transformed, 1.)).xyz;
       vOutside = (abs(position.x) > ${cabin.half} || position.z < ${cabin.front}
          || position.z > ${cabin.back} || position.y > ${cabin.height}) ? 1. : 0.;`,
    )
    shader.fragmentShader = varyings + 'uniform vec4 climate, cabinFlash; uniform float seconds, yardVoltage, homeLight;\n' +
      shaftMist + shader.fragmentShader.replace(
        '#include <colorspace_fragment>',
        `#include <colorspace_fragment>
         vec3 base = gl_FragColor.rgb;
         float value = dot(base,vec3(.2126,.7152,.0722));
         vec3 room = mix(vec3(value),base,.77)*vec3(.99,.945,.902) + vec3(.03,.028,.027);
         vec3 siding = mix(vec3(value),base,.33)*vec3(.82,.89,.825)+vec3(.04,.044,.043);
         vec3 steel = vec3(.133,.178,.196)+value*vec3(.65,.75,.86);
         siding = mix(siding,steel,smoothstep(.07,.27,base.b-base.r));
         // Daylight from the doorway remains. The practicals and their baked bounce do not.
         float daylight=.21+.13*(1.-smoothstep(.2,2.1,abs(vCabinWorld.x-${homeX.toFixed(2)})));
         room=mix(room*vec3(daylight*.84,daylight,daylight*1.07),room,homeLight);
         vec3 surfaceColor = mix(room,siding,vOutside);
         vec3 local = vCabinWorld - vec3(${homeX.toFixed(2)},0.,${homeZ});
         if(cabinFlash.w>0. && vOutside<.5){
           vec3 offset=local-cabinFlash.xyz;
           surfaceColor+=vec3(.39,.61,.89)*cabinFlash.w/(1.+3.*dot(offset,offset));
         }
         // Из холодного двора свет сквозь оконные проёмы кажется теплее.
         float yard = smoothstep(.1,2.4,${homeZ + cabin.front}-cameraPosition.z);
         surfaceColor += vec3(.19,.109,.029) * yard * homeLight * (1.-vOutside) * smoothstep(0.,.54,value);
         vec2 facade = vec2(abs(local.x),local.y);
         float light = max(0.,1.-length((facade-vec2(3.99,2.11))*vec2(.8,.69)));
         light += max(0.,1.-length((facade-vec2(0.,2.14))*vec2(.66,.62)));
         float front = 1.-smoothstep(.17,.5,abs(local.z-(${cabin.front})));
         surfaceColor += vec3(.38,.206,.065)*light*light*front*vOutside*homeLight;
         float sideLens=(1.-smoothstep(.04,.17,abs(abs(local.x)-4.62)))*(1.-smoothstep(.03,.17,abs(local.y-2.96)))*(1.-smoothstep(.13,.25,abs(local.z-.55)));
         surfaceColor*=1.-.81*(1.-homeLight)*sideLens;
         // The small standby lamps are baked into the GLB and follow the same bus.
         vec3 monitorLED=abs(local-vec3(${computerX+.315},${deckHeight+1.04},-1.762));
         vec3 towerLED=abs(local-vec3(-3.166,${deckHeight+.947},-1.601));
         float standby=(1.-step(.017,max(monitorLED.x,max(monitorLED.y,monitorLED.z))))
             +(1.-step(.017,max(towerLED.x,max(towerLED.y,towerLED.z))));
         surfaceColor*=1.-.78*standby*(1.-yardVoltage);
         vec3 ray = vCabinWorld - cameraPosition;
         float dist = max(length(ray),.001);
         if (dist > 3.) {
           vec3 dir = ray / dist;
           float glow = pow(max(0.,dot(dir, normalize(vec3(.32,.54,-1.)))),8.);
           float haze = gardenDensity(vCabinWorld,dir,dist);
           vec3 horizon = mix(shaftHorizon(dir,glow),gardenHorizon(dir,glow),climate.x);
           surfaceColor = mix(surfaceColor,horizon,1.-exp(-pow(haze,1.54)));
         }
         gl_FragColor.rgb = surfaceColor;`,
      )
  }
}
