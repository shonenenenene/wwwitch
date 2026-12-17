import {
  AdditiveBlending, SphereGeometry, MeshBasicMaterial, Vector2, BufferGeometry, CanvasTexture, Float32BufferAttribute, Mesh, Points, PointsMaterial,
  type Group,
} from 'three'
import type { XYZ } from '../batch'
import { benchDust } from './benchDust.ts'
import { print } from './garagePrints.ts'
import { recordDisplay } from './recordPrint.ts'
import type { RecordMotion } from '../turntable.ts'
import { deckMechanism, woofer, wooferZ } from './turntable.ts'
import type { VinylRecord } from '../vinyl.ts'

// Лампы остаются в системе координат мастерской при её повороте.
// Свет считаем только на четырёх материалах гаража, без дополнительных проходов теней.
export function garageLight(garage:Group,bulbs:XYZ[],indicator:XYZ,posters:MeshBasicMaterial) {
  const mechanism=deckMechanism()
  const spin={value:new Vector2(1,0)}
  const display=recordDisplay(posters.map)
  const [l,t,r,b]=print.vinyl
  let phase=0, last:number|undefined
  const strands={value:new Vector2(1,1)}
  for(const item of garage.children) {
    if(!(item instanceof Mesh)) continue
    const base:MeshBasicMaterial=item.material
    const mat=base.clone()
    const moving=item.geometry.hasAttribute('_actuator')
    mat.customProgramCacheKey=()=>moving ? 'ps1-workshop-deck' : base===posters ? 'ps1-workshop-vinyl' : 'ps1-workshop'
    mat.onBeforeCompile=(shader,renderer)=>{
      base.onBeforeCompile(shader,renderer)
      shader.uniforms.strands=strands
      // Отдельная маска привода на металле: шарнир и диффузоры, без копий в GLB.
      if(moving){
        shader.uniforms.armPose=mechanism.armPose
        shader.uniforms.coneTravel=mechanism.coneTravel
        shader.vertexShader='attribute float _actuator; uniform mat4 armPose; uniform float coneTravel;\n'+shader.vertexShader
      }
      // На атласе поворачиваем только круглую этикетку, без шпинделя и наклеек.
      if(base===posters){
        shader.uniforms.vinylSpin=spin
        shader.vertexShader='uniform vec2 vinylSpin;\n'+shader.vertexShader.replace(
          '#include <uv_vertex>',
          `#include <uv_vertex>
           vec2 hub=vec2(${(l+r)/2048},${1-(t+b)/2048});
           vec2 deltaUV=uv-hub;
           if(length(deltaUV)<${((r-l)/2+1)/1024}){
             vMapUv=hub+mat2(vinylSpin.x,vinylSpin.y,-vinylSpin.y,vinylSpin.x)*deltaUV;
           }`)
      }
      shader.vertexShader='varying vec3 vBay;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         ${moving ? `
           if(_actuator==1.)transformed=(armPose*vec4(transformed,1.)).xyz;
           if(_actuator==2.){
             vec2 r=vec2(position.y-${woofer.y},abs(position.z-${wooferZ.toFixed(5)})-${woofer.side});
             // Вершины на стыке с окантовкой остаются на месте даже после округления GLB.
             float weight=1.-smoothstep(.023,${woofer.seamRadius-.001},length(r));
             transformed.x+=coneTravel*weight;
           }
         ` : ''}
         vBay=transformed;`)
      shader.fragmentShader='uniform vec2 strands; varying vec3 vBay;\n'+shader.fragmentShader.replace(
        '#include <colorspace_fragment>',
        `#include <colorspace_fragment>
        {
        vec3 q=vBay;
        float inside=(1.-smoothstep(2.04,2.18,max(abs(q.z),abs(q.x))))*(1.-smoothstep(2.78,2.86,q.y+.11*q.z));
        float work=length((q-vec3(0.,1.77,1.56))*vec3(.69,.81,.98));
        float sideLight=length((vec3(abs(q.x),q.yz)-vec3(1.65,1.96,-.24))*vec3(1.,.75,.65));
        float edge=min(2.08-abs(q.x),2.09-q.z);
        float contact=min(edge,q.y);
        float shade=.68+.32*smoothstep(-.06,.32,contact);
        float floorAo=smoothstep(.03,.34,q.y);
        shade*=mix(.45+.55*smoothstep(.13,.96,edge),1.,floorAo);
        float amber=1.18/(1.+1.55*work*work)+.61/(1.+1.48*sideLight*sideLight);
        amber*=.78+.22*mix(strands.x,strands.y,smoothstep(-1.6,.6,q.z));
        float value=dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722));
        vec3 metal=mix(vec3(value),gl_FragColor.rgb,.64);
        vec3 lamp=metal*(vec3(.47,.52,.52)+amber*vec3(.82,.59,.32))*shade;
        gl_FragColor.rgb=mix(mix(gl_FragColor.rgb,metal,.51),lamp,inside);
        if(q.y>2.21 && q.z>-2. && q.z<1. && value>.55){
          gl_FragColor.rgb*=q.z<0. ? strands.x : strands.y;
        }
        float backLight=max(0.,1.-length((q-vec3(.095,2.28,2.42))*vec3(.7,.74,2.)));
        gl_FragColor.rgb+=vec3(.29,.191,.081)*backLight*backLight;
        if(q.z < -2.18){
          float bulb = length((q-vec3(-1.78,2.18,-2.41))*vec3(1.7,1.,2.));
          float warm = 1.-smoothstep(.04,.89,bulb);
          gl_FragColor.rgb+=vec3(1.,.72,.38)*(.19*warm*warm+.24*(1.-smoothstep(.03,.16,bulb)));
        }
        }`)
    }
    item.material=mat
  }
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=64
  const c=canvas.getContext('2d')!
  const g=c.createRadialGradient(32,32,0,32,32,32)
  g.addColorStop(0,'rgba(255,244,189,1)')
  g.addColorStop(.21,'rgba(255,170,70,.53)')
  g.addColorStop(.52,'rgba(255,134,48,.15)')
  g.addColorStop(1,'rgba(255,120,30,0)')
  c.fillStyle=g
  c.fillRect(0,0,64,64)
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(bulbs.flat(),3))
  const colors=new Float32BufferAttribute(new Float32Array(bulbs.length*3).fill(1),3)
  geometry.setAttribute('color',colors)
  const points=new Points(geometry,new PointsMaterial({
    vertexColors:true,map:new CanvasTexture(canvas),size:.31,transparent:true,opacity:.48,
    depthWrite:false,blending:AdditiveBlending,toneMapped:false,
  }))
  const dust=benchDust()
  const dial=new Mesh(new SphereGeometry(.009,10,6),new MeshBasicMaterial({color:0xff9d36,toneMapped:false}))
  dial.position.set(...indicator)
  dial.visible=false
  garage.add(points,dust,dial)

  return (time:number,reduced:boolean,record:VinylRecord|null,motion?:RecordMotion)=>{
    display(mechanism.update(time,reduced,record,motion))
    const playing=record!==null
    dust.visible=!reduced
    dust.material.uniforms.seconds.value=time
    dial.visible=playing
    if(playing && !reduced){
      // 33⅓ об/мин, без скачка при выходе из паузы.
      phase=(phase+Math.max(0,time-(last??time))*Math.PI*2/1.8)%(Math.PI*2)
      spin.value.set(Math.cos(phase),Math.sin(phase))
      last=time
    }else last=undefined
    // Две нити дышат вразнобой. Основная лампа над мотором горит ровно.
    const voltage=(t:number)=>.938+.06*Math.sin(t*2.7)-.42*Math.max(0,Math.sin(.91*t))**26
    const a=reduced ? 1 : voltage(time)
    const b=reduced ? 1 : voltage(time+3.12)
    if(strands.value.x===a && strands.value.y===b)return
    strands.value.set(a,b)
    for(let i=0;i<bulbs.length;i++){
      const dz=bulbs[i][2]
      if(dz>1)continue
      const power=(dz<0 ? a : b)**2
      colors.setXYZ(i,power,power,power)
    }
    colors.needsUpdate=true
  }
}
