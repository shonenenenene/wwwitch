import type { MeshBasicMaterial } from 'three'
import { homeX, spineZ } from '../starter.ts'
import { repairShedSite as shed } from '../repairYard.ts'
import { gridJunctionAges } from './gridPower.ts'

const z=spineZ+4.38
export const archLamps=[[homeX-1.87,4.99,z],[homeX+2.04,4.99,z]] as const
const half=shed.opening/2, face=-shed.depth/2
export const facadeLamps=[[-half-.505,2.18,face-.256],[half+.24,2.135,face-.26]] as const
export const practicalLens=(v:number)=>.035+1.12*v
export function archVoltage(age:number,bus:number){
  if(age<0)return bus
  const t=Math.max(0,Math.min(1,(age-gridJunctionAges.gantry-.04)/.5))
  return t*t*(3-2*t)
}

// Two fixed footprints, evaluated on the *real* treads, risers and metal rail.
// No transparent decal floating above the edge, realtime lights or shadow map.
export function archFinish(base:MeshBasicMaterial,power:{value:number}){
  const mat=base.clone()
  mat.customProgramCacheKey=()=>base.customProgramCacheKey()+'-gantry-pools'
  mat.onBeforeCompile=(shader,renderer)=>{
    base.onBeforeCompile(shader,renderer)
    shader.uniforms.apronLight=power
    shader.fragmentShader='uniform float apronLight;\n'+shader.fragmentShader.replace('#include <colorspace_fragment>',`#include <colorspace_fragment>
    if(apronLight>.002 && abs(vShaft.z-(${z}))<3.8 && abs(vShaft.x-${homeX}.)<5.4 && vShaft.y>-.11 && vShaft.y<4.96){
      vec2 p=(vShaft.xz-vec2(${homeX}.,${z}))/vec2(2.85,3.8);
      float a=1.-smoothstep(.0,1.,length(p-vec2(-1.87/2.85,0.)));
      float b=1.-smoothstep(.0,1.,length(p-vec2(2.04/2.85,0.)));
      float gantryPool=(a*a+b*b)*apronLight;
      gl_FragColor.rgb+=gantryPool*(.22+.78*gl_FragColor.rgb)*vec3(.69,.46,.21);
    }`)
  }
  return mat
}
