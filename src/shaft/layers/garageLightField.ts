import type { Material } from 'three'
import { deckHeight } from '../starter.ts'
import { repairShedSite as shed } from '../repairYard.ts'
import { recordCorner } from './recordFloorLamp.ts'
import { recordDeskLightGLSL, recordDeskSource } from './recordDeskLamp.ts'
import { garageTaskLights, garageWorktops, lightVector, taskConeAt, taskLightGLSL } from './taskLights.ts'

const [main,side]=garageTaskLights
const [bench,press]=garageWorktops

// Surface reflectance only. Emissive bulb and switch masks still belong to
// the garage mesh, not to objects carried or blown into it.
export const garageLightFieldGLSL=taskLightGLSL+recordDeskLightGLSL+`
  vec3 garageField(vec3 q,vec3 rgb,float bayVoltage){
    float work=${taskConeAt(main,'q')}*practicalFace(q,${lightVector(main.at)}-q)*
          worktopShade(q,${lightVector(main.at)},${lightVector(bench.center)},${lightVector(bench.half)});
        float sideLight=${taskConeAt(side,'q')}*practicalFace(q,${lightVector(side.at)}-q)*
          worktopShade(q,${lightVector(side.at)},${lightVector(press.center)},${lightVector(press.half)});
        float edge=min(2.08-abs(q.x),2.09-q.z);
        float contact=min(edge,q.y);
        float shade=.68+.32*smoothstep(-.06,.32,contact);
        float floorAo=smoothstep(.03,.34,q.y);
        shade*=mix(.45+.55*smoothstep(.13,.96,edge),1.,floorAo);
        float value=dot(rgb,vec3(.2126,.7152,.0722));
        vec3 metal=mix(vec3(value),rgb,.76);
        vec3 ambient=metal*mix(vec3(.26,.31,.32),vec3(.58,.61,.59),bayVoltage)*shade;
        vec3 key=bayVoltage*(metal+.11)*(work*vec3(1.63,1.31,.86)+sideLight*vec3(1.08,1.03,.86));
        // Local bounce on the stool, wall and floor. Only the powered shed material receives it.
        vec3 fromShade=vec3(${recordCorner.x},${recordCorner.bulbY},${recordCorner.z})-q;
        vec3 dShade=fromShade*vec3(.69,.64,.69);
        float warmth=clamp(1.-dot(dShade,dShade),0.,1.);
        warmth*=warmth*bayVoltage*(1.-smoothstep(2.035,2.088,max(abs(q.x),abs(q.z))));
        key+=warmth*(metal+.15)*vec3(.92,.398,.121)*practicalFace(q,fromShade);
        float deskBeam=recordDeskFalloff(q)*practicalFace(q,${lightVector(recordDeskSource)}-q);
        key+=deskBeam*bayVoltage*(metal+.12)*vec3(.56,.36,.15);
    return ambient+key;
  }
`

const f=(n:number)=>n.toFixed(7)
const c=f(Math.cos(shed.yaw)),s=f(Math.sin(shed.yaw))

export function garageLitterFinish(base:Material,homeLight:{value:number}){
  const finish=base.clone()
  finish.customProgramCacheKey=()=>base.customProgramCacheKey()+'-garage-litter-field'
  finish.onBeforeCompile=(shader,renderer)=>{
    base.onBeforeCompile(shader,renderer)
    shader.uniforms.litterBayVoltage=homeLight
    shader.fragmentShader=garageLightFieldGLSL+`
      uniform float litterBayVoltage;
      vec3 yardGarageLocal(vec3 world){
        vec2 d=world.xz-vec2(${f(shed.x)},${f(shed.z)});
        return vec3(d.x*${c} - d.y*(${s}),world.y-${f(deckHeight)},d.x*(${s}) + d.y*${c});
      }
    `+shader.fragmentShader.replace('#include <colorspace_fragment>',`
      #include <colorspace_fragment>
      {
        vec3 q=yardGarageLocal(vShaft);
        // Shade each fragment according to where it is now, not where the
        // wrapper spawned; blend over the doorway to avoid an abrupt pop.
        float bay=(1.-smoothstep(2.07,2.185,abs(q.x)))*
          smoothstep(-2.39,-2.01,q.z)*(1.-smoothstep(2.04,2.18,q.z))*
          smoothstep(-.16,-.035,q.y)*(1.-smoothstep(2.53,2.84,q.y));
        if(bay>.0001){
          vec3 shaded=garageField(q,gl_FragColor.rgb,litterBayVoltage);
          gl_FragColor.rgb=mix(gl_FragColor.rgb,shaded,bay);
        }
      }`)
  }
  return finish
}
