import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, Color, Group, Mesh,
  MeshBasicMaterial, PlaneGeometry, ShaderMaterial, type Material,
} from 'three'
import { apron, descent, dollSite, lanternSite, panelSite, servicePanelPoint, servicePoint } from '../serviceWalk.ts'
import { buildPlatformDoll } from './platformDoll.ts'
import { mountTowerLantern } from './serviceLantern.ts'

// Broad banks over the deck and thinner wisps above them share one draw.
function lowMist(){
  const geometry=new BufferGeometry(),pos:number[]=[],uv:number[]=[],dims:number[]=[],phase:number[]=[],index:number[]=[]
  for(let i=0;i<36;i++){
    const high=i>=24, cols=high?4:6, rows=high?3:4, k=high?i-24:i
    const u=(k%cols+.5+.22*Math.sin(7*i))/cols, v=(Math.floor(k/cols)+.5+.23*Math.cos(4*i))/rows
    const w=2.9+.58*Math.sin(i*1.6),h=high?.73:.51+.14*Math.cos(i)
    const at=servicePoint(apron.right+(apron.left-apron.right)*u,
      (high?.78:.36)+.12*Math.sin(i*4.8),apron.front+(apron.back-apron.front)*v)
    const off=pos.length/3
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      pos.push(...at);uv.push(u,v);dims.push(w,h);phase.push(i*1.72)
    }
    index.push(off,off+1,off+2,off,off+2,off+3)
  }
  geometry.setAttribute('position',new BufferAttribute(new Float32Array(pos),3))
  geometry.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2))
  geometry.setAttribute('extent',new BufferAttribute(new Float32Array(dims),2))
  geometry.setAttribute('phase',new BufferAttribute(new Float32Array(phase),1))
  geometry.setIndex(index);geometry.computeBoundingSphere()
  if(geometry.boundingSphere)geometry.boundingSphere.radius+=4.2
  const material=new ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock:{value:0}},vertexShader:`
    attribute vec2 extent;attribute float phase;uniform float clock;varying vec2 vUV;varying float seed;
    varying float density;varying float height;
    void main(){vUV=uv;seed=phase;vec4 p=modelViewMatrix*vec4(position,1.);
      density=smoothstep(.5,3.35,-p.z)*(extent.y>.7?.52:1.);
      vec2 offset=(uv-.5)*extent*2.+vec2(sin(clock*.18+phase)*.5,sin(clock*.13+phase)*.076);
      height=position.y-(${descent.bottom})+offset.y*viewMatrix[1][1];
      p.xy+=offset;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying vec2 vUV;varying float seed;varying float density;varying float height;uniform float clock;
    float hash(vec2 p){return fract(sin(dot(p,vec2(12.71,97.33)))*4375.61);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
    void main(){vec2 p=vUV*2.-1.;
      vec2 q=vUV*vec2(5.,3.)+seed+vec2(clock*.085,0.);
      float n=.66*noise(q)+.34*noise(q*2.35-vec2(clock*.12,clock*.04));
      p.y+=.32*(n-.5);
      float soft=(1.-smoothstep(.01,.96,dot(p,p)))*smoothstep(.0,.21,height);
      gl_FragColor=vec4(.39,.48,.45,density*soft*(.10+.37*n));
      #include <colorspace_fragment>
    }`})
  const haze=new Mesh(geometry,material)
  haze.name='Under-pylon ground mist'
  haze.renderOrder=2
  return haze
}

export function mountServiceLanding(parent:Group,finish?:Material,porcelain=finish){
  const root=new Group();root.name='Pylon service landing';parent.add(root)
  const doll=buildPlatformDoll(porcelain)
  doll.position.set(dollSite.x,dollSite.y,dollSite.z);doll.rotation.y=dollSite.yaw;root.add(doll)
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
  const fog=lowMist();root.add(fog)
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
  return {update(time:number,reduced:boolean,on=false){
    fog.material.uniforms.clock.value=reduced?0:time
    lantern.update(time,reduced,on)
    if(on===spill.visible)return
    spill.visible=on;lens.color.setHex(on?0xffdda4:0x626959);pilot.color.setHex(on?0xb7d79d:0x784c35)
  }}
}
