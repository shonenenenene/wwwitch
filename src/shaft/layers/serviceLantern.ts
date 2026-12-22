import {
  AdditiveBlending, Group, LatheGeometry, Mesh, MeshBasicMaterial, PlaneGeometry, ShaderMaterial,
  SphereGeometry, Vector2, type Material,
} from 'three'
import { buildLampMetal } from './lanternMetal.ts'

type Site = Readonly<{x:number;y:number;z:number;yaw:number}>

const centerVertex = `
  varying vec2 q;
  void main(){
    q=uv*2.-1.;
    vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
    p.xy+=position.xy;
    gl_Position=projectionMatrix*p;
  }
`
const floorVertex = `
  varying vec2 q;
  void main(){ q=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }
`
const poolFragment = `
  uniform float power; varying vec2 q;
  void main(){
    float d=dot(q,q);
    float field=(1.-smoothstep(.0,1.,d))*(1.-smoothstep(.06,1.,d));
    gl_FragColor=vec4(mix(vec3(.56,.27,.12),vec3(.98,.72,.48),1.-smoothstep(0.,.75,d)),power*field);
    #include <colorspace_fragment>
  }
`
// Light escapes between the metal ribs. Fade the long rays with the local mist.
const beamFragment = `
  uniform float power, mist;
  varying vec2 q;
  void main(){
    float r=length(q);
    float a=atan(q.y,q.x);
    float radial=exp(-r*3.3)*(1.-smoothstep(.48,.99,r));
    float lobe=pow(max(0.,cos(8.*a+.32)),4.);
    float streak=pow(max(0.,cos(16.*a-.54)),12.);
    float shade=1.-smoothstep(.42,.85,abs(q.y)/max(r,.001));
    float corona=exp(-r*r*50.)*.44+exp(-r*21.);
    float beams=mist*radial*shade*(.21+.53*lobe+.12*streak);
    gl_FragColor=vec4(vec3(1.,.57,.26),power*(corona+beams));
    #include <colorspace_fragment>
  }
`
function flarePlane(w:number,h:number,vertexShader:string,fragmentShader=poolFragment){
  return new Mesh(new PlaneGeometry(w,h),new ShaderMaterial({
    transparent:true,depthWrite:false,blending:AdditiveBlending,uniforms:{power:{value:0},mist:{value:0}},vertexShader,fragmentShader,
  }))
}

// A blown-glass chimney with shallow vertical flutes, trapped grit and a
// brighter fresnel edge. Its centre stays translucent over the hot core.
function chimney(amber:boolean){
  const profile=[[.132,-.154],[.144,-.138],[.151,-.11],[.157,-.045],[.158,.032],
    [.155,.079],[.147,.124],[.136,.153]].map(([r,h])=>new Vector2(r,h))
  const material=new ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{power:{value:0},amber:{value:Number(amber)}},
    vertexShader:`
      varying vec3 local; varying float facing;
      void main(){
        local=position;
        vec4 v=modelViewMatrix*vec4(position,1.);
        facing=max(0.,dot(normalize(normalMatrix*normal),normalize(-v.xyz)));
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying vec3 local; varying float facing;
      uniform float power,amber;
      void main(){
        float u=atan(local.z,local.x), h=local.y*6.5;
        float flute=sin(36.*u+.23*sin(19.*h+u*5.));
        vec2 cell=floor(local.xy*580.+local.z*265.);
        float grain=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.54);
        float edge=pow(1.-clamp(facing,0.,1.),2.);
        float band=smoothstep(.71,.99,abs(h));
        float hot=exp(-h*h*2.7)*(.48+.52*facing);
        vec3 tone=mix(vec3(1.,.51,.19),vec3(1.,.255,.033),amber);
        vec3 dark=vec3(.041,.062,.071)*(.45+.44*grain+.2*flute);
        vec3 lit=tone*(.29+hot+.078*flute+.08*grain)+vec3(1.,.84,.49)*pow(hot,4.)*.52;
        vec3 color=mix(dark,lit,power)*(1.-.77*band);
        color+=vec3(.16,.18,.19)*(edge+.38*smoothstep(.9,1.,flute))*(.3+.7*power);
        gl_FragColor=vec4(color,.52+.22*edge+.13*band+.08*grain);
        #include <colorspace_fragment>
      }`
  })
  return new Mesh(new LatheGeometry(profile,32),material)
}

export function mountTowerLantern(parent:Group,site:Site,finish?:Material,standing=false){
  const root=new Group()
  root.name=standing?'Doll floor lamp':'Central hunter-style lantern'
  root.position.set(site.x,site.y,site.z);root.rotation.y=site.yaw;parent.add(root)
  if(!standing)root.scale.set(.828,1,.828)
  buildLampMetal(root,finish??new MeshBasicMaterial({vertexColors:true,toneMapped:false}),standing?'standing':'hanging')
  const glass=chimney(standing)
  glass.position.set(standing?0:-.165,standing?1.29:1.17,0)
  glass.name='Smoked glass';glass.renderOrder=1
  const filament=new Mesh(new SphereGeometry(.047,12,8),new MeshBasicMaterial({toneMapped:false}))
  filament.scale.y=2.1;filament.position.copy(glass.position);filament.name='Lamp filament'
  const size=standing?2.45:5.8
  const halo=flarePlane(size,size,centerVertex,beamFragment)
  halo.position.copy(glass.position);halo.renderOrder=3;halo.name='Lamp haze bloom'
  const spread=standing?2.75:4.85
  const spill=flarePlane(spread,spread,floorVertex)
  spill.rotation.x=-Math.PI/2;spill.position.set(glass.position.x,.022,0);spill.renderOrder=1
  spill.name=standing?'Doll lamp light on floor':'Central lantern light on floor'
  root.add(glass,filament,halo,spill)
  function update(time:number,reduced:boolean,on:boolean,voltage=1,mist=.16){
    const light=reduced ? 1 : .97+.024*Math.sin(time*5.2)+.016*Math.sin(time*8.15)
    const power=on?light*voltage:0
    filament.visible=halo.visible=spill.visible=power>0
    glass.material.uniforms.power.value=power
    filament.material.color.setRGB(1.7*power,1.22*power,.73*power)
    halo.material.uniforms.power.value=power*(standing?.31:.48)
    halo.material.uniforms.mist.value=mist
    spill.material.uniforms.power.value=power*(standing?.32:.44)
  }
  update(0,true,false)
  return {root,update}
}
