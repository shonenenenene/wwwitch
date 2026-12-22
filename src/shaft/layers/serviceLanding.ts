import {
  AdditiveBlending, Color, Float32BufferAttribute, SphereGeometry, Group, Mesh,
  MeshBasicMaterial, PlaneGeometry, ShaderMaterial, type Material,
} from 'three'
import { Batch } from '../batch.ts'
import { buildLampMetal } from './lanternMetal.ts'
import { dollLampSite, dollSite, lanternSite, panelSite, servicePanelPoint } from '../serviceWalk.ts'
import { createServiceMist } from './serviceMist.ts'
import { buildPlatformDoll } from './platformDoll.ts'
import { buildDollRadio } from './dollRadio.ts'
import { mountTowerLantern } from './serviceLantern.ts'
import type { BlowerJet } from '../blowerAir.ts'

export function mountServiceLanding(parent:Group,finish?:Material,porcelain=finish,lanternFinish=finish){
  const root=new Group();root.name='Pylon service landing';parent.add(root)
  const doll=buildPlatformDoll(porcelain)
  doll.position.set(dollSite.x,dollSite.y,dollSite.z);doll.rotation.y=dollSite.yaw
  root.add(doll,buildDollRadio(finish))
  const shadow=new Mesh(new PlaneGeometry(1.34,1.58),new ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;void main(){
      float chest=length(max(abs(p-vec2(0.,.20))-vec2(.21,.158),0.));
      float boots=length(max(abs(p-vec2(0.,-.31))-vec2(.145,.065),0.));
      float shade=.68*(1.-smoothstep(.0,.37,chest))+.56*(1.-smoothstep(.0,.25,boots));
      gl_FragColor=vec4(.023,.018,.028,shade);
    }`,
  }))
  shadow.rotation.order='YXZ'
  shadow.rotation.set(-Math.PI/2,dollSite.yaw,0)
  shadow.position.copy(doll.position)
  shadow.translateY(-.13);shadow.position.y+=.012
  root.add(shadow)
  const cord=new Batch(),{x,y,z}=dollLampSite
  const plug=servicePanelPoint(.36,.19,.27)
  let last=plug
  for(let i=0;i<=36;i++){
    const t=i/36
    const next:[number,number,number]=[plug[0]+(x-plug[0])*t+.16*Math.sin(t*4*Math.PI),y+.025,plug[2]+(z-plug[2])*t+.22*Math.sin(t*3*Math.PI)]
    cord.beam(last,next,.018,0x28211e);last=next
  }
  cord.attach(root,finish??new MeshBasicMaterial({vertexColors:true}))
  const metal=lanternFinish??new MeshBasicMaterial({vertexColors:true,toneMapped:false})
  const floorLamp=mountTowerLantern(root,{...dollLampSite,yaw:dollSite.yaw},metal,true)
  const fog=createServiceMist();root.add(fog.mesh)
  const lantern=mountTowerLantern(root,lanternSite,metal)
  const lens=new MeshBasicMaterial({vertexColors:true,toneMapped:false})
  const pilot=new MeshBasicMaterial({color:0x784c35,toneMapped:false})
  const shade=new Group()
  shade.position.set(...servicePanelPoint(0,2.12,.04));shade.rotation.y=panelSite.yaw;root.add(shade)
  buildLampMetal(shade,metal,'panel')
  const diffuser=new SphereGeometry(.161,32,12)
  const normals=diffuser.attributes.normal,shades=[]
  for(let i=0;i<normals.count;i++){
    const radial=Math.atan2(normals.getZ(i),normals.getX(i))
    const heat=.45+.65*Math.max(0,-normals.getY(i))+.084*Math.cos(16*radial)
    shades.push(heat,heat,heat)
  }
  diffuser.setAttribute('color',new Float32BufferAttribute(shades,3))
  const lensMesh=new Mesh(diffuser,lens)
  lensMesh.position.y=-.052;lensMesh.scale.y=.64;lensMesh.name='Inspection lamp lens';shade.add(lensMesh)
  const indicator=new Mesh(new SphereGeometry(.033,12,8),pilot)
  indicator.position.set(...servicePanelPoint(.12,1.24,.226));indicator.rotation.y=panelSite.yaw
  indicator.scale.z=.55;indicator.name='Panel pilot lamp';root.add(indicator)
  const material=new ShaderMaterial({
    transparent:true,depthWrite:false,blending:AdditiveBlending,uniforms:{power:{value:0},tint:{value:new Color(0xf1c187)}},
    vertexShader:`varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float power;uniform vec3 tint; varying vec2 q;void main(){float a=1.-smoothstep(.03,1.,dot(q,q));gl_FragColor=vec4(tint,power*a*.24);
      #include <colorspace_fragment>
    }`,
  })
  const spill=new Mesh(new PlaneGeometry(3.55,3.54),material);spill.name='Inspection lamp floor spill'
  spill.rotation.order='YXZ';spill.rotation.set(-Math.PI/2,panelSite.yaw,0,'YXZ')
  spill.position.set(...servicePanelPoint(0,.017,.89));spill.visible=false;root.add(spill)
  return {update(time:number,reduced:boolean,on=false,jet?:BlowerJet|null,voltage=1){
    const light=on?voltage:0
    fog.update(time,reduced,jet,light)
    lantern.update(time,reduced,on,light,fog.density)
    floorLamp.update(time,reduced,on,light,fog.density)
    spill.visible=light>0;material.uniforms.power.value=light
    lens.color.setRGB(.026+light,.033+.71*light,.026+.36*light)
    pilot.color.setHex(light>.35?0xb7d79d:0x784c35)
  }}
}
