import {
  AdditiveBlending, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, ShaderMaterial,
  SphereGeometry, type Material,
} from 'three'
import { Batch, type XYZ } from '../batch.ts'

type Site = Readonly<{x:number;y:number;z:number;yaw:number}>
const black=0x323635, edge=0x65645f, gun=0x474c49, antique=0x887968, oxide=0x725441

function collar(b:Batch,x:number,z:number,profile:readonly [number,number][],sides:number,metal:number,trim=metal){
  const at=(i:number,[h,r]:[number,number]):XYZ=>[x+Math.cos(i/sides*Math.PI*2)*r,h,z+Math.sin(i/sides*Math.PI*2)*r]
  for(let n=1;n<profile.length;n++) for(let i=0;i<sides;i++){
    const a=profile[n-1], c=profile[n]
    b.quad(at(i,a),at(i,c),at(i+1,c),at(i+1,a),i%4===0 ? trim : metal)
  }
}

function frame(b:Batch,panes:Batch){
  // Riveted octagonal shoe, profiled cast post and curved, hanging checkpoint lamp.
  const upright=.21, shade=-.165
  collar(b,upright,0,[[.008,.315],[.043,.332],[.071,.298],[.09,.252],[.116,.245],[.127,.112]],8,gun,edge)
  collar(b,upright,0,[[.09,.115],[.15,.105],[.174,.084],[.211,.092],[.244,.057],
    [.57,.051],[.599,.072],[.63,.068],[.66,.044],[1.26,.033],[1.30,.060],[1.321,.063],
    [1.35,.034],[1.62,.029],[1.68,.041]],10,black,edge)
  for(let i=0;i<8;i++){
    const a=i/8*Math.PI*2
    b.box(upright+.275*Math.cos(a),.081,.275*Math.sin(a),.048,.042,.049,oxide)
  }
  const curl:XYZ[]=[[upright,1.65,0],[.218,1.761,0],[.193,1.85,0],[.135,1.92,0],
    [.045,1.957,0],[-.045,1.944,0],[-.114,1.897,0],[-.163,1.81,0],
    [-.176,1.721,0],[-.139,1.665,0],[-.083,1.683,0],[-.082,1.73,0]]
  for(let i=1;i<curl.length;i++)b.beam(curl[i-1],curl[i],i>7?.016:.024, i%3 ? gun : edge)
  // Two flattened scroll braces support the hook; links run behind the cap.
  for(const z of [-.022,.022]){
    const brace:XYZ[]=[[upright,1.53,z],[.161,1.591,z],[.078,1.628,z],[-.017,1.637,z],[-.101,1.605,z],[-.121,1.567,z],[-.08,1.55,z]]
    for(let i=1;i<brace.length;i++)b.beam(brace[i-1],brace[i],.012,edge)
  }
  for(let c=0;c<3;c++){
    const p=(a:number):XYZ=>[shade+(c%2 ? 0 :.022*Math.cos(a)),1.658-c*.058+.044*Math.sin(a),c%2 ?.022*Math.cos(a):0]
    for(let i=0;i<10;i++)b.beam(p(i*Math.PI/5),p((i+1)*Math.PI/5),.007,antique)
  }
  collar(b,shade,0,[[.879,0],[.90,.045],[.937,.077],[.99,.165],[1.023,.197],[1.054,.155]],8,black,antique)
  collar(b,shade,0,[[1.32,.161],[1.372,.197],[1.399,.206],[1.427,.161],[1.522,.078],[1.548,.061],[1.577,0]],8,gun,antique)
  const rail=(i:number,y:number,r:number):XYZ=>[shade+Math.cos((i+.5)*Math.PI/4)*r,y,Math.sin((i+.5)*Math.PI/4)*r]
  for(let i=0;i<8;i++){
    const a=rail(i,1.034,.162),c=rail(i,1.344,.175)
    const v=rail(i+1,1.034,.162),p=rail(i+1,1.344,.175)
    b.beam(a,c,.013, i%2 ? antique : edge)
    b.beam(a,v,.013,gun); b.beam(c,p,.014,antique)
    for(const k of [.13,.87]){
      const x=a[0]+(c[0]-a[0])*k, y=a[1]+(c[1]-a[1])*k, z=a[2]+(c[2]-a[2])*k
      b.box(x,y,z,.035,.044,.035,oxide)
    }
    const aa=rail(i,1.05,.146), cc=rail(i,1.325,.157), vv=rail(i+1,1.05,.146), pp=rail(i+1,1.325,.157)
    panes.quad(aa,cc,pp,vv,i%2 ? 0x9186a3 : 0xb9a9bc)
  }
  b.box(shade,1.061,0,.112,.049,.112,oxide)
}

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
    gl_FragColor=vec4(mix(vec3(.48,.25,.68),vec3(.98,.78,.70),1.-smoothstep(0.,.75,d)),power*field);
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

export function mountTowerLantern(parent:Group, site:Site, finish?:Material){
  const root=new Group();root.name='Central hunter-style lantern'
  root.position.set(site.x,site.y,site.z);root.rotation.y=site.yaw;root.scale.set(.77,1,.77);parent.add(root)
  const metal=new Batch(), panes=new Batch()
  frame(metal,panes)
  metal.attach(root,finish??new MeshBasicMaterial({vertexColors:true,toneMapped:false}))
  root.children.at(-1)!.name='Forged frame'
  const glass=new MeshBasicMaterial({vertexColors:true,side:DoubleSide,transparent:true,opacity:.23,depthWrite:false,toneMapped:false})
  panes.attach(root,glass); root.children.at(-1)!.name='Smoked glass'
  const filament=new Mesh(new SphereGeometry(.071,10,7),new MeshBasicMaterial({color:0xffe6da,toneMapped:false}))
  filament.scale.y=1.53;filament.position.set(-.165,1.17,0);filament.name='Lamp filament'
  const halo=flarePlane(5.8,5.8,centerVertex,beamFragment);halo.position.copy(filament.position);halo.renderOrder=3;halo.name='Lamp haze bloom'
  const spill=flarePlane(5.5,5.5,floorVertex);spill.rotation.x=-Math.PI/2;spill.position.set(-.165,.028,0);spill.renderOrder=1;spill.name='Central lantern light on floor'
  root.add(filament,halo,spill)
  function update(time:number,reduced:boolean,on:boolean,voltage=1,mist=.16){
    filament.visible=halo.visible=spill.visible=on
    glass.opacity=on?.42:.23
    if(!on)return
    const light=reduced ? 1 : .97+.024*Math.sin(time*5.2)+.016*Math.sin(time*8.15)
    filament.material.color.setScalar(.05+.95*voltage)
    halo.material.uniforms.power.value=light*.67*voltage
    halo.material.uniforms.mist.value=mist
    spill.material.uniforms.power.value=light*.54*voltage
  }
  update(0,true,false)
  return {root,update}
}

