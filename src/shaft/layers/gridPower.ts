import {
  AdditiveBlending, BufferGeometry, DoubleSide, Float32BufferAttribute, Group,
  Mesh, Points, ShaderMaterial,
} from 'three'
import type { XYZ } from '../batch.ts'
import { breeze, hangingLine } from '../yardLife.ts'
import { servicePanelPoint } from '../serviceWalk.ts'
import { deckHeight } from '../starter.ts'
import { towerFeedBrackets } from './transmissionTower.ts'

import {gridDiagnosisSparkAges,restoreTravelSeconds as gridTravelSeconds} from '../gridTimeline.ts'
export {gridTravelSeconds}
const gantryArrival=.62, cabinArrival=.99
export const gridJunctionAges={gantry:gridTravelSeconds*gantryArrival,cabin:gridTravelSeconds*cabinArrival}
export type GridJunctionCue={kind:keyof typeof gridJunctionAges,x:number,y:number,z:number}
export const gridRampSeconds=.85
export const gridLightSettleSeconds=1.71
export type GridFrame={voltage:number,light:number,travel:number,fault:boolean}
export type GridSpan=readonly [XYZ,XYZ,number,number?]
export const faultLaunches=33

// The plug’s centre is inside a solid insulator housing. Launch at the exposed
// end of that same conductor, clear of the housing.
export function faultJoint([a,b,sag]:GridSpan):XYZ {
  const u=Math.min(.13,.72/Math.max(.001,Math.hypot(b[0]-a[0],b[2]-a[2])))
  return hangingLine(a,b,sag,u,0)
}

// Hardware transitions and silent world sync are distinct: a repeated per-frame sync
// must not restart a pulse or make the lamps jump on halfway along the cable.
export function createGridRelay(){
  let target=false, start:number|null=null, waiting=false, age=-1
  const frame:GridFrame={voltage:0,light:0,travel:-1,fault:true}
  // Two isolated dips in lamp ballast output, not a loss of power at the sockets.
  const softDip=(age:number,at:number,width:number,amount:number)=>{
    const x=(age-at)/width
    return Math.max(0,1-x*x)**2*amount
  }
  return {
    get age(){return age},
    set(on:boolean,animate=false){
      if(on===target)return
      target=on;waiting=on&&animate;start=null;age=-1
    },
    sample(time:number){
      if(waiting){start=time;waiting=false}
      age=start===null?-1:Math.max(0,time-start)
      const arrival=age<0?Infinity:age-gridTravelSeconds
      const ramp=Math.min(1,Math.max(0,arrival/gridRampSeconds))
      if(arrival>=gridLightSettleSeconds)start=null
      // The arc ends at the feed; do not extend it to fake a rising interior light.
      frame.fault=!target;frame.travel=arrival<-1e-8?1+arrival/gridTravelSeconds:-1
      frame.voltage=target?ramp*ramp*(3-2*ramp):0
      frame.light=frame.voltage*(1-softDip(arrival,.56,.091,.31)-softDip(arrival,.747,.066,.22)
        -softDip(arrival,1.10,.13,.30)-softDip(arrival,1.29,.063,.12)-softDip(arrival,1.51,.13,.23))
      return frame
    },
  }
}

// A short head of light crosses the *real* sagged feeder rather than a straight
// diagonal through the yard. All sections share one transparent draw, idle = none.
export function createGridCorona(spans:readonly GridSpan[]){
  const group=new Group();group.name='Yard grid protection'
  const pos:number[]=[],arr:number[]=[],axis:number[]=[],side:number[]=[],bend:number[]=[],shape:number[]=[],idx:number[]=[]
  const vertex=(from:number,i:number,p:XYZ,v:XYZ,at:number,b:readonly number[],form:readonly number[])=>{
    for(const sign of [-1,1]){
      bend.push(...b);pos.push(...p);axis.push(...v);shape.push(...form);side.push(sign);arr.push(at)
    }
    if(i){const j=from+i*2;idx.push(j-2,j-1,j,j,j-1,j+1)}
  }
  const run=(a:XYZ,b:XYZ,sag:number,t0:number,t1:number,elbows?:number)=>{
    const from=pos.length/3,dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
    const faultLine=t0<.62
    const horizontal=Math.max(.001,Math.hypot(dx,dz)),n=elbows??Math.max(14,Math.ceil(horizontal/.66))
    const across:XYZ=[-dz/horizontal,0,dx/horizontal]
    const wind=(u:number)=>{const k=4*u*(1-u);return [across[0]*.17*k,.054*k,across[2]*.17*k,sag]}
    for(let i=0;i<=n;i++){
      const u=i/n, point=n===1?[a,b][i]:hangingLine(a,b,sag,u,0)
      vertex(from,i,point,[dx,dy-4*sag*(1-2*u),dz],t0+(t1-t0)*u,
        n===1?[0,0,0,0]:wind(u),[0,0,0,faultLine?Math.sin(Math.PI*u)**.28:0])
    }
    if(elbows||!faultLine)return
    const stride=Math.round(Math.max(4,n/10))
    for(let i=stride;i<n-1;i+=stride){
      const u=i/n,p=hangingLine(a,b,sag,u,0),t=t0+(t1-t0)*u,w=wind(u)
      const scale=horizontal>15?.78:.56
      const direction=(i+Math.round(t0*100))%3===0?-1:1
      for(const fork of [0,1]){
        const base=pos.length/3
        const reach=(.46+.76*Math.abs(Math.sin(i*12.23)))*scale*direction
        const loft=scale*(.52+.42*Math.cos(i*13.8+fork*2))*((i+fork)%2===0?1:-1)
        const drift=scale*(fork===0?1.27:.66)
        const bias=1+Math.sin(i*2.85)
        const points:XYZ[]=[]
        for(let j=0;j<=4;j++){
          const k=j/4,zag=Math.sin(j*8.9+i)*.15*Math.sin(k*Math.PI)
          const width=k*reach*(fork===0?1:1.55)
          points.push([p[0]+k*dx/horizontal*drift+across[0]*(width+zag),
            p[1]+k*loft+zag*bias,p[2]+k*dz/horizontal*drift+across[2]*(width+zag)])
        }
        for(let j=0;j<=4;j++){
          const k=j/4,lo=points[Math.max(0,j-1)],hi=points[Math.min(4,j+1)]
          vertex(base,j,points[j],[hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2]],t,w,
            [k,1,i+fork*.47,Math.sin(Math.PI*u)**.28])
        }
      }
    }
  }
  const span=(i:number,lo:number,hi:number)=>{const [a,b,sag]=spans[i];run(a,b,sag,lo,hi)}
  span(3,.03,gantryArrival);span(4,.03,gantryArrival)
  for(const [a,b] of [[spans[3][1],spans[0][0]],[spans[4][1],spans[5][0]]]){
    const elbow:XYZ=[a[0],a[1]-.31,b[2]+.13],lower:XYZ=[b[0],b[1],b[2]+.13]
    run(a,elbow,0,.62,.65,1);run(elbow,lower,0,.65,.69,1);run(lower,b,0,.69,.70,1)
  }
  span(0,.70,.84);span(1,.70,.84);span(2,.84,cabinArrival);span(5,.70,.97)
  const geom=new BufferGeometry()
  for(const [name,data,size] of [['position',pos,3],['axis',axis,3],['edge',side,1],['arrival',arr,1],['bend',bend,4],['shape',shape,4]] as const)
    geom.setAttribute(name,new Float32BufferAttribute(data,size))
  geom.setIndex(idx);geom.computeBoundingSphere()
  if(geom.boundingSphere)geom.boundingSphere.radius+=.7
  const travel={value:-1},soft={value:0},gust={value:0},windTime={value:0}
  const ribbon=new Mesh(geom,new ShaderMaterial({transparent:true,side:DoubleSide,forceSinglePass:true,
    depthWrite:false,blending:AdditiveBlending,uniforms:{travel,soft,gust,windTime},
    vertexShader:`
    attribute vec3 axis;attribute vec4 bend,shape;attribute float edge,arrival;
    uniform float gust,windTime,soft;
    varying float d,a,twig,fork;
    float hashArc(float s){return fract(sin(s*102.1)*1784.41)*2.-1.;}
    float looseArc(float spanTime,float seed){
      float i=floor(spanTime);return mix(hashArc(i+seed),hashArc(i+seed+1.),smoothstep(0.,1.,fract(spanTime)));
    }
    void main(){
      float sway=gust*(.81*sin(windTime*1.81+bend.w*5.)+.19*sin(windTime*3.1));
      vec3 onWire=position+bend.xyz*vec3(sway,sway*sway,sway);
      vec3 crossWire=normalize(vec3(-axis.z,.001,axis.x));
      float seed=arrival*719.;
      // Adjacent segments move smoothly. Fork roots use the same noise as the conductor.
      float tremor=looseArc(windTime*6.,seed)*shape.w;
      float spur=looseArc(windTime*4.8,shape.z+seed)*shape.x;
      onWire+=(crossWire*(.28*tremor+.19*spur)+vec3(0.,.24*tremor+.15*spur,0.))*(1.-soft);
      vec4 v=modelViewMatrix*vec4(onWire,1.);vec3 normal=cross(v.xyz,mat3(modelViewMatrix)*axis);
      float width=mix(mix(.35,.43,smoothstep(.625,.70,arrival)),mix(.25,.18,shape.x),shape.y);
      v.xyz+=normal*(edge*width/max(.0001,length(normal)));
      d=edge;a=arrival;twig=shape.x;fork=shape.y;gl_Position=projectionMatrix*v;
    }`,
    fragmentShader:`uniform float travel,soft;varying float d,a,twig,fork;
    void main(){
      float delta=travel-a;
      float head=exp(-abs(delta-.015*fork)*mix(49.,22.,soft));
      float tail=smoothstep(-.012,.025,delta)*exp(-max(0.,delta)*13.)*.34;
      float arcEnd=smoothstep(0.,.046,travel)*(1.-smoothstep(.987,1.,travel));
      float branch=1.-fork*(.24+.60*smoothstep(.22,1.,twig));
      branch*=1.-fork*soft;
      float core=1.-smoothstep(.07,.20,abs(d));
      float halo=exp(-abs(d)*4.3)*(1.-smoothstep(.56,1.,abs(d)));
      float line=(core*.73+halo*.31)*branch;
      float downstream=smoothstep(.625,.70,a);
      float spill=exp(-abs(d)*3.2);
      float alpha=min(.92,mix((head+.49*tail)*line,(head+.85*tail)*(.62*core+.61*spill),downstream))*arcEnd;
      vec3 ion=mix(vec3(.25,.55,1.),vec3(.93,.97,1.),core*(.65+.35*head));
      gl_FragColor=vec4(ion,alpha*mix(1.,.51,soft));
    }`,
  }))
  ribbon.name='Transient current along yard feeders';ribbon.renderOrder=2
  // The roof may hide the lower lugs from the front path; the small discharge
  // at the upper face of the same porcelain joint is visible above it.
  const sources=[faultJoint(spans[3]),faultJoint(spans[4]),servicePanelPoint(0,1.64,.20),...towerFeedBrackets.map(p=>[p[0],p[1],p[2]] as XYZ)]
  for(let i=2;i<sources.length;i++)sources[i][1]-=deckHeight
  // The transient starts on the exposed side of each fitting, not behind its hull.
  const lug=(p:XYZ,raise:number):XYZ=>[p[0],p[1]+raise,p[2]-.07]
  const incoming=[lug(spans[3][1],.083),lug(spans[4][1],.083),lug(spans[2][1],.11)]
  const cue=(kind:GridJunctionCue['kind'],p:XYZ):GridJunctionCue=>({kind,x:p[0],y:p[1]+deckHeight,z:p[2]})
  const joints=[cue('gantry',incoming[0]),cue('cabin',incoming[2])]
  sources.push(...incoming)
  const center:number[]=[],launch:number[]=[],key:number[]=[],kind:number[]=[]
  for(let j=0;j<sources.length;j++)for(let i=0,n=j>=5?21:j>=3?13:faultLaunches;i<n;i++){
    center.push(...sources[j]);key.push(i/n);kind.push(j)
    const a=2.39996*i+.63*j,v=.63+(i*7%23)/23
    const range=j===2?.44:j===7?.42:j>=5?.57:j>=3?.75:1
    launch.push(Math.cos(a)*v*3.1*range,(.90+v*1.85)*range,Math.sin(a)*v*2.35*range)
  }
  const sparksGeo=new BufferGeometry()
  for(const [name,data,size] of [['position',center,3],['launch',launch,3],['seed',key,1],['joint',kind,1]] as const)
    sparksGeo.setAttribute(name,new Float32BufferAttribute(data,size))
  sparksGeo.computeBoundingSphere();if(sparksGeo.boundingSphere)sparksGeo.boundingSphere.radius+=4.5
  const focusAge={value:-1},restoreAge={value:-1}
  const sparks=new Points(sparksGeo,new ShaderMaterial({
    transparent:true,depthWrite:false,blending:AdditiveBlending,
    uniforms:{sec:{value:0},travel,soft,focusAge,restoreAge,viewport:{value:640}},
    vertexShader:`attribute vec3 launch;attribute float seed,joint;uniform float sec,travel,soft,focusAge,restoreAge,viewport;
    varying float energy,core;varying vec2 direction;
    void main(){
      bool charge=travel>=0.;
      float slump=focusAge>=${gridDiagnosisSparkAges[1]}?${gridDiagnosisSparkAges[1]}:${gridDiagnosisSparkAges[0]};
      float idle=mod(sec+joint*.67+.22,2.95+.37*joint);
      float focused=focusAge-slump-.043*joint;
      float t=charge?travel*${gridTravelSeconds}:(focusAge>=0.?focused:idle);
      bool junction=joint>4.5;
      bool last=joint>6.5;
      float sparkStart=last?${gridJunctionAges.cabin}:${gridJunctionAges.gantry}+step(5.5,joint)*.055;
      if(junction)t=restoreAge-sparkStart;
      float life=clamp((t-seed*(junction?.09:.33))/(junction?.37:mix(1.12,.83,float(charge))),0.,1.);
      bool panel=abs(joint-2.)<.1;
      float range=panel?.47:(junction?(last?.59:.70):(joint>2.5?.75:1.));
      vec3 velocity=launch-vec3(0.,range*3.7*life,0.);
      vec3 v=position+launch*life-vec3(0.,range*1.85*life*life,0.);
      core=step(seed,.001);if(core>.5)v=position;
      float ember=smoothstep(.0,.11,t-seed*.33)*(1.-smoothstep(.13,1.,life));
      float breath=smoothstep(.0,.15,t)*(1.-smoothstep(.15,1.32,t));
      float gain=focusAge>=0.&&focusAge<${gridDiagnosisSparkAges[1]}?1.14*(1.-smoothstep(2.10,2.25,focusAge)):1.;
      float burst=mix(ember*gain*mix(1.12,.83,float(charge)), (charge ? 0. : .16)+breath*.63*gain,core);
      float steady=core*(charge ? breath*.36 : .42);
      bool faultOrSwitch=restoreAge<0.||charge&&travel<.42;
      energy=float(faultOrSwitch&&(charge || !panel))*mix(burst,steady,soft);
      if(junction){
        float fuse=smoothstep(.0,.043,t)*(1.-smoothstep(.085,.35,t));
        float spray=smoothstep(.0,.034,t-seed*.09)*(1.-smoothstep(.15,.98,life));
        energy=mix(spray*1.14,fuse*.87,core)*(1.-soft*.66);
        if(soft>.5)energy*=core;
      }
      vec4 p=modelViewMatrix*vec4(v,1.);
      vec2 projected=(mat3(modelViewMatrix)*velocity).xy;
      direction=normalize(vec2(projected.x,-projected.y)+vec2(.0001));
      gl_Position=projectionMatrix*p;
      gl_PointSize=clamp(viewport*mix(.42,1.36,core)*range/max(.2,-p.z),
          mix(3.0,6.0,core),mix(12.,38.,core));
    }`,
    fragmentShader:`varying float energy,core;varying vec2 direction;
    void main(){
      vec2 uv=gl_PointCoord*2.-1.;
      float along=dot(uv,direction),tangent=dot(uv,vec2(-direction.y,direction.x));
      vec2 streak=vec2(along,tangent*3.3);
      float trail=exp(-dot(streak,streak)*3.1)*(1.-smoothstep(.65,1.,abs(along)));
      float r=length(uv);
      float bulb=exp(-r*r*7.)*(1.-smoothstep(.73,1.,r));
      vec3 streakTint=mix(vec3(1.,.49,.14),vec3(.97,.91,.68),smoothstep(-.30,.56,along));
      gl_FragColor=vec4(mix(streakTint,vec3(.75,.88,1.),core),mix(trail,bulb,core)*energy);
    }`,
  }))
  sparks.name='Insulator discharge';group.add(ribbon,sparks)
  let nextJoin=0,previousAge=-1
  const queue:GridJunctionCue[]=[]
  return {root:group,ribbon,sparks,takeJunctions(){return queue.length?queue.splice(0):[]},
    setFocus(age:number|null){focusAge.value=age??-1},
    update(time:number,reduced:boolean,state:GridFrame,height=640,age=state.travel>=0?state.travel*gridTravelSeconds:-1){
    if(age<0||age<previousAge){nextJoin=0;queue.length=0}
    while(nextJoin<joints.length&&age>=gridJunctionAges[joints[nextJoin].kind]){
      const contact=joints[nextJoin++]
      if(age-gridJunctionAges[contact.kind]<.32)queue.push(contact)
    }
    previousAge=restoreAge.value=age
    travel.value=state.travel;soft.value=reduced?1:0
    gust.value=reduced?0:breeze(time);windTime.value=time
    ribbon.visible=state.travel>=0
    sparks.visible=state.fault || (state.travel>=0 && state.travel<.42) ||
      (age>=gridJunctionAges.gantry&&age<gridJunctionAges.gantry+.53) ||
      (age>=gridJunctionAges.cabin&&age<gridJunctionAges.cabin+.48)
    sparks.material.uniforms.sec.value=time
    sparks.material.uniforms.viewport.value=height
    group.visible=ribbon.visible||sparks.visible
  }}
}
