import {
  AdditiveBlending, SphereGeometry, MeshBasicMaterial, Vector2, BufferGeometry, CanvasTexture, Float32BufferAttribute, Mesh, Points, PointsMaterial,
  type Group,
} from 'three'
import { facadeLamps, practicalLens } from './yardPracticals.ts'
import { Batch, type XYZ } from '../batch.ts'
import { addRecordFloorLamp, recordCorner } from './recordFloorLamp.ts'
import { addRecordDeskLamp, recordDeskLightGLSL, recordDeskSource } from './recordDeskLamp.ts'
import { benchDust } from './benchDust.ts'
import { print } from './garagePrints.ts'
import { recordDisplay } from './recordPrint.ts'
import type { RecordMotion } from '../turntable.ts'
import { deckMechanism, woofer, wooferZ } from './turntable.ts'
import type { VinylRecord } from '../vinyl.ts'
import { dark, iron, steel, wire } from './machinery.ts'
import { garageTaskLights, garageWorktops, lightVector, practicalHousing, taskConeAt, taskLightGLSL } from './taskLights.ts'

// Лампы остаются в системе координат мастерской при её повороте.
// Свет считаем только на четырёх материалах гаража, без дополнительных проходов теней.
export function garageLight(garage:Group,bulbs:XYZ[],indicator:XYZ,posters:MeshBasicMaterial,finish:MeshBasicMaterial) {
  const hardware=new Batch(),glass=new Batch()
  addRecordFloorLamp(hardware,glass)
  addRecordDeskLamp(hardware,glass)
  const [main,side]=garageTaskLights
  const [bench,press]=garageWorktops
  const [x,y,z]=main.at,[u,h,v]=side.at
  practicalHousing(hardware,glass,main,1.58,.36)
  practicalHousing(hardware,glass,side,.82,.258,true)
  for(const s of [-1,1]){
    hardware.box(x+s*.63,y+.198,z,.15,.043,.194,steel)
    hardware.beam([x+s*.63,y+.198,z],[x+s*.63,2.582,z+.112],.027,iron)
    hardware.box(-1.91,h+.194,v+s*.29,.065,.187,.075,steel)
    hardware.beam([-1.9,h+.209,v+s*.29],[u,h+.13,v+s*.29],.026,iron)
  }
  wire(hardware,[[x+.947,y+.165,z],[x+1.037,2.584,z],[1.84,2.585,z],[1.92,2.515,1.94]],.011)
  wire(hardware,[[u+.03,h+.17,v-.571],[u-.472,h+.216,v-.571],[-1.88,h+.259,v-.71],
    [-1.88,2.41,1.97],[-1.879,2.291,1.97]],.009,dark)
  hardware.box(-1.88,2.228,1.97,.112,.171,.143,iron)
  hardware.attach(garage,finish)
  const lens=finish.clone()
  lens.onBeforeCompile=finish.onBeforeCompile
  lens.customProgramCacheKey=finish.customProgramCacheKey.bind(finish)
  const mechanism=deckMechanism()
  const spin={value:new Vector2(1,0)}
  const display=recordDisplay(posters.map)
  const [l,t,r,b]=print.vinyl
  let phase=0, last:number|undefined
  const strands={value:new Vector2(1,1)}, bus={value:1}
  for(const item of garage.children) {
    if(!(item instanceof Mesh)) continue
    const base:MeshBasicMaterial=item.material
    const mat=base.clone()
    const moving=item.geometry.hasAttribute('_actuator')
    mat.customProgramCacheKey=()=>moving ? 'ps1-workshop-deck' : base===posters ? 'ps1-workshop-vinyl' : 'ps1-workshop'
    mat.onBeforeCompile=(shader,renderer)=>{
      base.onBeforeCompile(shader,renderer)
      shader.uniforms.strands=strands;shader.uniforms.bayVoltage=bus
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
      shader.fragmentShader='uniform vec2 strands; uniform float bayVoltage; varying vec3 vBay;\n'+taskLightGLSL+recordDeskLightGLSL+shader.fragmentShader.replace(
        '#include <colorspace_fragment>',
        `#include <colorspace_fragment>
        {
        vec3 q=vBay;
        float inside=(1.-smoothstep(2.04,2.18,max(abs(q.z),abs(q.x))))*(1.-smoothstep(2.78,2.86,q.y+.11*q.z));
        float work=${taskConeAt(main,'q')}*practicalFace(q,${lightVector(main.at)}-q)*
          worktopShade(q,${lightVector(main.at)},${lightVector(bench.center)},${lightVector(bench.half)});
        float sideLight=${taskConeAt(side,'q')}*practicalFace(q,${lightVector(side.at)}-q)*
          worktopShade(q,${lightVector(side.at)},${lightVector(press.center)},${lightVector(press.half)});
        float edge=min(2.08-abs(q.x),2.09-q.z);
        float contact=min(edge,q.y);
        float shade=.68+.32*smoothstep(-.06,.32,contact);
        float floorAo=smoothstep(.03,.34,q.y);
        shade*=mix(.45+.55*smoothstep(.13,.96,edge),1.,floorAo);
        float value=dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722));
        vec3 metal=mix(vec3(value),gl_FragColor.rgb,.76);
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
        gl_FragColor.rgb=mix(mix(gl_FragColor.rgb,metal,.51),ambient+key,inside);
        // Local masks follow the sagging cables. The glass itself emits light.
        float cableZ=q.z-.087*sin(6.28*(q.x+2.)*.25);
        float stringLamp=1.-smoothstep(.045,.065,min(abs(cableZ+1.77),abs(cableZ-.70)));
        float strand=bayVoltage*mix(strands.x,strands.y,step(0.,q.z));
        float socket=abs(fract((q.x+2.)*3.)-.5)/3.;
        stringLamp*=(1.-smoothstep(.045,.065,socket))*smoothstep(2.22,2.28,q.y)*smoothstep(.30,.64,value);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.19,.16,.12)+strand*vec3(1.,.79,.49),stringLamp);
        float backLight=practicalCone(q,vec3(.095,2.271,2.467),vec2(0.,.14),vec2(.31,.1),vec2(.52,.38),2.65)*
          smoothstep(2.13,2.32,q.z);
        gl_FragColor.rgb+=vec3(.33,.222,.102)*backLight*bayVoltage;
        if(q.z < -2.18){
          vec3 a=q-${lightVector(facadeLamps[0])}, b=q-${lightVector(facadeLamps[1])};
          vec3 da=abs(a)/vec3(.199,.027,.075), db=abs(b)/vec3(.055,.090,.035);
          float lamp=1.-smoothstep(.98,1.08,min(max(da.x,max(da.y,da.z)),max(db.x,max(db.y,db.z))));
          float spill=1.-smoothstep(.035,1.,min(length((a+vec3(0.,.32,0.))*vec3(1.55,.97,2.3)),length((b+vec3(0.,.23,0.))*vec3(1.73,1.23,2.5))));
          gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.14,.155,.14),lamp*(1.-bayVoltage)*.85);
          gl_FragColor.rgb+=vec3(1.,.70,.34)*bayVoltage*(.31*spill*spill+.43*lamp);
        }
        }`)
    }
    item.material=mat
  }
  glass.attach(garage,lens)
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
    vertexColors:true,map:new CanvasTexture(canvas),size:.48,transparent:true,opacity:.85,
    depthWrite:false,blending:AdditiveBlending,toneMapped:false,
  }))
  const dust=benchDust()
  const dial=new Mesh(new SphereGeometry(.009,10,6),new MeshBasicMaterial({color:0xff9d36,toneMapped:false}))
  dial.position.set(...indicator)
  dial.visible=false
  garage.add(points,dust,dial)

  return (time:number,reduced:boolean,record:VinylRecord|null,motion?:RecordMotion,volts=1,lampLevel=volts)=>{
    bus.value=lampLevel;points.visible=lampLevel>.03;points.material.opacity=.93*lampLevel
    lens.color.setScalar(practicalLens(lampLevel))
    display(mechanism.update(time,reduced,record,motion))
    const playing=record!==null
    dust.visible=!reduced&&volts>.3
    dust.material.uniforms.seconds.value=time
    dial.visible=playing&&volts>.8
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
