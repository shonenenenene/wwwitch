import {
  AdditiveBlending, SphereGeometry, MeshBasicMaterial, Vector2, BufferGeometry, CanvasTexture, Float32BufferAttribute, Mesh, Points, PointsMaterial,
  type Group,
} from 'three'
import type { XYZ } from '../batch'
import { benchDust } from './benchDust'
import { receiver, repairShedSite as shop } from '../repairYard'

// Лампы остаются в системе координат мастерской при её повороте.
// Свет считаем только на четырёх материалах гаража, без дополнительных проходов теней.
export function garageLight(garage:Group,bulbs:XYZ[]) {
  const strands={value:new Vector2(1,1)}
  for(const item of garage.children) {
    if(!(item instanceof Mesh)) continue
    const base:MeshBasicMaterial=item.material
    const mat=base.clone()
    mat.customProgramCacheKey=()=> 'ps1-workshop'
    mat.onBeforeCompile=(shader,renderer)=>{
      base.onBeforeCompile(shader,renderer)
      shader.uniforms.strands=strands
      shader.vertexShader='varying vec3 vBay;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vBay=position-vec3(${shop.x},0.,${shop.z});`)
      shader.fragmentShader='uniform vec2 strands; varying vec3 vBay;\n'+shader.fragmentShader.replace(
        '#include <colorspace_fragment>',
        `#include <colorspace_fragment>
        {
        vec3 q=vBay;
        float inside=(1.-smoothstep(2.04,2.18,max(abs(q.z),abs(q.x))))*(1.-smoothstep(2.78,2.86,q.y+.11*q.z));
        float work=length((q-vec3(0.,2.15,1.56))*vec3(.69,.76,.98));
        float sideLight=length((vec3(abs(q.x),q.yz)-vec3(1.65,1.96,-.24))*vec3(1.,.75,.65));
        float edge=min(2.08-abs(q.x),2.09-q.z);
        float contact=min(edge,q.y);
        float shade=.68+.32*smoothstep(-.06,.32,contact);
        float floorAo=smoothstep(.03,.34,q.y);
        shade*=mix(.45+.55*smoothstep(.13,.96,edge),1.,floorAo);
        float amber=1.28/(1.+work*work)+.87/(1.+sideLight*sideLight);
        amber*=.78+.22*mix(strands.x,strands.y,smoothstep(-1.6,.6,q.z));
        vec3 lamp=gl_FragColor.rgb*(vec3(.65,.61,.55)+amber*vec3(.91,.67,.40))*shade;
        gl_FragColor.rgb=mix(gl_FragColor.rgb,lamp,inside);
        if(q.y>2.21 && q.z<1. && gl_FragColor.r>.93){
          gl_FragColor.rgb*=q.z<0. ? strands.x : strands.y;
        }
        float backLight=max(0.,1.-length((q-vec3(.095,2.28,2.42))*vec3(.7,.74,2.)));
        gl_FragColor.rgb+=vec3(.41,.231,.087)*backLight*backLight;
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
    vertexColors:true,map:new CanvasTexture(canvas),size:.42,transparent:true,opacity:.76,
    depthWrite:false,blending:AdditiveBlending,toneMapped:false,
  }))
  const dust=benchDust()
  const dial=new Mesh(new SphereGeometry(.016,10,6),new MeshBasicMaterial({color:0xff9d36,toneMapped:false}))
  dial.position.set(receiver.x-.137,1.121,receiver.z+.214)
  dial.visible=false
  garage.add(points,dust,dial)

  return (time:number,reduced:boolean,radio:boolean)=>{
    dust.visible=!reduced
    dust.material.uniforms.seconds.value=time
    dial.visible=radio
    // Две нити дышат вразнобой. Основная лампа над мотором горит ровно.
    const voltage=(t:number)=>.938+.06*Math.sin(t*2.7)-.42*Math.max(0,Math.sin(.91*t))**26
    const a=reduced ? 1 : voltage(time)
    const b=reduced ? 1 : voltage(time+3.12)
    if(strands.value.x===a && strands.value.y===b)return
    strands.value.set(a,b)
    for(let i=0;i<bulbs.length;i++){
      const dz=bulbs[i][2]-shop.z
      if(dz>1)continue
      const power=(dz<0 ? a : b)**2
      colors.setXYZ(i,power,power,power)
    }
    colors.needsUpdate=true
  }
}
