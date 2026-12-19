import {
  AdditiveBlending, BoxGeometry, Color, Group, Mesh,
  MeshBasicMaterial, PlaneGeometry, ShaderMaterial, type Material,
} from 'three'
import { dollSite, lanternSite, panelSite, servicePanelPoint } from '../serviceWalk.ts'
import { createServiceMist } from './serviceMist.ts'
import { buildPlatformDoll } from './platformDoll.ts'
import { buildDollRadio } from './dollRadio.ts'
import { mountTowerLantern } from './serviceLantern.ts'
import type { BlowerJet } from '../blowerAir.ts'

export function mountServiceLanding(parent:Group,finish?:Material,porcelain=finish){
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
  const fog=createServiceMist();root.add(fog.mesh)
  const lantern=mountTowerLantern(root,lanternSite,finish)
  const lens=new MeshBasicMaterial({color:0x626959,toneMapped:false})
  const pilot=new MeshBasicMaterial({color:0x784c35,toneMapped:false})
  const fixture=(v:number,h:number,d:number,w:number,t:number,l:number,m:MeshBasicMaterial,name:string)=>{
    const mesh=new Mesh(new BoxGeometry(w,t,l),m);mesh.name=name
    mesh.position.set(...servicePanelPoint(v,h,d));mesh.rotation.y=panelSite.yaw;root.add(mesh);return mesh
  }
  fixture(0,2.038,.079,.45,.048,.185,lens,'Inspection lamp lens')
  fixture(.12,1.24,.226,.061,.079,.031,pilot,'Panel pilot lamp')
  const material=new ShaderMaterial({
    transparent:true,depthWrite:false,blending:AdditiveBlending,uniforms:{tint:{value:new Color(0xf1c187)}},
    vertexShader:`varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform vec3 tint; varying vec2 q;void main(){float a=1.-smoothstep(.03,1.,dot(q,q));gl_FragColor=vec4(tint,a*.24);
      #include <colorspace_fragment>
    }`,
  })
  const spill=new Mesh(new PlaneGeometry(3.55,3.54),material);spill.name='Inspection lamp floor spill'
  spill.rotation.order='YXZ';spill.rotation.set(-Math.PI/2,panelSite.yaw,0,'YXZ')
  spill.position.set(...servicePanelPoint(0,.017,.89));spill.visible=false;root.add(spill)
  return {update(time:number,reduced:boolean,on=false,jet?:BlowerJet|null){
    fog.update(time,reduced,jet)
    lantern.update(time,reduced,on)
    if(on===spill.visible)return
    spill.visible=on;lens.color.setHex(on?0xffdda4:0x626959);pilot.color.setHex(on?0xb7d79d:0x784c35)
  }}
}
