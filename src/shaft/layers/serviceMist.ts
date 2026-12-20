import { BufferGeometry, DynamicDrawUsage, Float32BufferAttribute, Mesh, ShaderMaterial, Vector4 } from 'three'
import type { XYZ } from '../batch.ts'
import { apron, apronX, apronZ, lanternSite, dollLampSite, descent, descentPoint, dollSite, panelSite, servicePoint, stairYaw } from '../serviceWalk.ts'
import { deckHeight } from '../starter.ts'
import { towerYaw } from './transmissionTower.ts'
import { collideBroom } from '../broomCollision.ts'
import type { BlowerJet } from '../blowerAir.ts'

const [stepX,,stepZ]=descentPoint(0,0,0)
const vec2=(x:number,z:number)=>`vec2(${x.toFixed(7)},${z.toFixed(7)})`

/** Local banks, torn upper wisps, and a hint of mist at the foot of the stairs.
 * One batched mesh, no extra render target or textures, world-space confinement. */
export function createServiceMist(){
  const geo=new BufferGeometry(),positions:number[]=[],uvs:number[]=[],shapes:number[]=[],index:number[]=[]
  const wisp=(at:XYZ,width:number,height:number,tier:number)=>{
    const first=positions.length/3, seed=(first*.43)%42
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      positions.push(...at);uvs.push(u,v);shapes.push(width,height,seed,tier)
    }
    index.push(first,first+1,first+2,first,first+2,first+3)
  }
  for(const [tower,cols,rows,level] of [[0,6,4,.45],[1,5,3,.97]]){
    for(let i=0;i<cols*rows;i++){
      const seed=i+tower*31, u=(i%cols+.5+.22*Math.sin(7*seed))/cols
      const v=(Math.floor(i/cols)+.5+.23*Math.cos(4*seed))/rows
      const at=servicePoint(apron.right+(apron.left-apron.right)*u,
        level+(.14+tower*.04)*Math.sin(seed*4.8),apron.front+(apron.back-apron.front)*v)
      wisp(at,3.77+.68*Math.sin(seed*1.6)-tower*.19,.86+.15*Math.cos(seed)+tower*.08,tower)
    }
  }
  for(let i=0;i<5;i++){
    const up=.32+i*.64, y=descent.bottom+up/descent.run*(deckHeight-descent.bottom)
    wisp(descentPoint(up,y+.39+.075*i,.16*Math.sin(i*2.7)),1.28+.17*Math.sin(i),.48+i*.025,2)
  }
  const centers=new Float32BufferAttribute(positions,3).setUsage(DynamicDrawUsage)
  geo.setAttribute('position',centers)
  geo.setAttribute('uv',new Float32BufferAttribute(uvs,2))
  geo.setAttribute('shape',new Float32BufferAttribute(shapes,4));geo.setIndex(index)
  geo.computeBoundingSphere();if(geo.boundingSphere)geo.boundingSphere.radius+=8.7
  const voltage={value:0},cleared={value:0},clock={value:0},fogFloorJet={value:0},fogAirOrigin={value:new Vector4()},fogAirAxis={value:new Vector4(0,0,-1,0)}
  const c=Math.cos(towerYaw),s=Math.sin(towerYaw),reach=10.4
  // Finite banks retain separate wakes when the player turns. Only the 39
  // floor wisps move; their existing 156 vertices stay in the same draw call.
  const wake=new Float32Array(positions.length/4)
  let moving=false, previous=-Infinity
  const soft=(n:number)=>{const a=Math.max(0,Math.min(1,n));return a*a*(3-2*a)}
  function moveBanks(dt:number,active:boolean,reset:boolean){
    if(!moving&&!active)return
    const o=fogAirOrigin.value,d=fogAirAxis.value,flat=Math.hypot(d.x,d.z)
    const fx=flat>.05?d.x/flat:0,fz=flat>.05?d.z/flat:0
    const floor=!!fogFloorJet.value
    let hasWake=false,dirty=false
    for(let i=0;i<positions.length/12;i++){
      const n=i*12,j=i*3,oldX=wake[j],oldY=wake[j+1],oldZ=wake[j+2]
      if(shapes[16*i+3]>1.5)continue // keep the flight of stairs outside this volume
      let tx=0,ty=0,tz=0,power=0
      if(active){
        const dx=positions[n]-o.x,dy=positions[n+1]-o.y,dz=positions[n+2]-o.z
        const along=dx*d.x+dy*d.y+dz*d.z,side=-dx*fz+dz*fx
        const ahead=dx*fx+dz*fz,width=2.65+.39*Math.max(0,along)
        const cross=Math.max(0,dx*dx+dy*dy+dz*dz-along*along)
        // Each bank spans several metres; its centre needn't lie inside the
        // narrow core to feel the gust. Stop the far reach at solid surfaces.
        const end=o.w+(floor?2.45:.38)
        power=soft((along+.82)/1.4)*soft((end+.56-along)/1.53)*soft(1-cross/(width*width))
        if(floor && flat>.12){
          const roll=ahead-o.w*flat,skirt=1-soft((dy+o.y-descent.bottom-.38)/1.1)
          power=Math.max(power,soft((roll+.95)/1.25)*soft((3.25-roll)/1.65)*soft(1-Math.abs(side)/(1.75+.27*Math.max(0,roll)))*skirt)
        }
        const outward=Math.max(-1,Math.min(1,side/.85))
        const taper=1-.18*soft((along-1)/5)
        // A rolling pressure front travels in the jet direction; the bank
        // does not freeze once it has reached its displaced position.
        const phase=previous*1.86-ahead*.94+side*.37
        const surge=6.6*taper+.23*Math.sin(phase)
        const spread=outward*(3.25+.32*Math.sin(phase+.8))
        tx=power*(fx*surge-fz*spread)
        tz=power*(fz*surge+fx*spread)
        ty=power*(.35+.40*Math.abs(outward)+.13*Math.cos(phase))
      }
      // A soft push builds over a fraction of a second; the surrounding
      // banks refill in several seconds, even after aiming somewhere else.
      const k=reset?1:1-Math.exp(-dt*(power>.01?4.1:.39))
      let x=oldX+(tx-oldX)*k,y=oldY+(ty-oldY)*k,z=oldZ+(tz-oldZ)*k
      if(!power && Math.max(Math.abs(x),Math.abs(y),Math.abs(z))<.003)x=y=z=0
      hasWake=hasWake||x!==0||y!==0||z!==0
      if(x===oldX && y===oldY && z===oldZ)continue
      wake[j]=x;wake[j+1]=y;wake[j+2]=z;dirty=true
      for(let v=n;v<n+12;v+=3){
        centers.array[v]=positions[n]+x;centers.array[v+1]=positions[n+1]+y;centers.array[v+2]=positions[n+2]+z
      }
    }
    moving=hasWake
    if(dirty)centers.needsUpdate=true
  }
  function updateAir(time:number,reduced:boolean,jet?:BlowerJet|null){
    const dt=Number.isFinite(previous)?Math.max(0,time-previous):0;previous=time
    const axis=fogAirAxis.value,source=fogAirOrigin.value
    let target=0
    if(jet){
      const {origin:o,direction:d}=jet,dx=o.x-apronX,dz=o.z-apronZ,y=o.y-descent.bottom
      const a=dx*c-dz*s,b=dx*s+dz*c
      if(y>-.32 && y<2.8 && a>apron.right-1 && a<apron.left+1 && b>apron.front-1 && b<apron.back+1){
        const block=collideBroom(o,d.x*reach,d.y*reach,d.z*reach,.016)
        const span=reach*(block?.t??1)
        if(span>.22){
          source.set(o.x,o.y,o.z,span)
          fogFloorJet.value=Number(block?.ny===1 && Math.abs(y+d.y*span)<.23)
          axis.x=d.x;axis.y=d.y;axis.z=d.z
          target=1
        }
      }
    }
    cleared.value=target ? 1-(1-cleared.value)*Math.exp(-dt*.94) : Math.max(0,cleared.value-dt/7.6)
    if(reduced){axis.w=0;moveBanks(dt,false,true);return}
    moveBanks(dt,target>0,false)
    axis.w+=(target-axis.w)*(1-Math.exp(-dt*(target>0?6.6:.67)))
    if(!target && axis.w<.004)axis.w=0
  }
  const mesh=new Mesh(geo,new ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock,voltage,cleared,fogAirOrigin,fogAirAxis,fogFloorJet},
    vertexShader:`attribute vec4 shape;uniform float clock;
    varying vec2 p;varying vec3 world;varying float seed,tier,density;
    void main(){
      seed=shape.z;tier=shape.w;p=uv*2.-1.;
      vec4 view=modelViewMatrix*vec4(position,1.);
      float drift=sin(clock*.18+seed);
      vec2 offset=p*shape.xy+vec2(.31*drift,.083*sin(clock*.21+seed));
      vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
      vec3 up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
      world=position+right*offset.x+up*offset.y;
      density=smoothstep(.62,3.45,-view.z)*mix(1.,.57,step(.5,tier));
      view.xy+=offset;gl_Position=projectionMatrix*view;
    }`,
    fragmentShader:`uniform float clock;
    uniform vec4 fogAirOrigin,fogAirAxis;
    uniform float fogFloorJet,voltage,cleared;
    varying vec2 p;varying vec3 world;varying float seed,tier,density;
    float hash(vec2 v){
      vec3 q=fract(vec3(v.xyx)*.1031);
      q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
    }
    float noise(vec2 q){
      vec2 i=floor(q), f=fract(q); f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
    }
    void main(){
      float base=${descent.bottom.toFixed(6)}, edge, y=world.y-base;
      if(tier>1.5){
        vec2 step=world.xz-${vec2(stepX,stepZ)};
        float u=dot(step,${vec2(...descent.axis)});
        float across=abs(dot(step,${vec2(Math.cos(stairYaw),-Math.sin(stairYaw))}));
        edge=(1.-smoothstep(.74,1.62,across))*(1.-smoothstep(2.4,4.2,u))*smoothstep(-1.3,-.25,u);
        y-=max(0.,u)*${((deckHeight-descent.bottom)/descent.run).toFixed(7)};
      }else{
        vec2 xy=world.xz-${vec2(apronX,apronZ)};
        vec2 zone=vec2(dot(xy,${vec2(Math.cos(towerYaw),-Math.sin(towerYaw))}),
                       dot(xy,${vec2(Math.sin(towerYaw),Math.cos(towerYaw))}));
        vec2 outside=max(${vec2(apron.right,apron.front)}-zone,zone-${vec2(apron.left,apron.back)});
        edge=1.-smoothstep(.04,1.06,max(outside.x,outside.y));
      }
      float head=1.-smoothstep(1.13,1.96,y);
      float clarityDoll=mix(.22,1.,smoothstep(.64,2.1,distance(world.xz,${vec2(dollSite.x,dollSite.z)})));
      float clarityPanel=mix(.54,1.,smoothstep(.55,1.7,distance(world.xz,${vec2(panelSite.x,panelSite.z)})));
      float limits=density*edge*smoothstep(.02,.23,y)*head*min(clarityDoll,clarityPanel);
      if(limits<.006) discard;
      vec2 shift=vec2(0.);
      if(fogAirAxis.w>.004 && tier<1.5){
        vec3 delta=world-fogAirOrigin.xyz;
        vec3 air=fogAirAxis.xyz;
        float along=dot(delta,air);
        float width=1.18+.53*max(0.,along);
        float range=smoothstep(.00,.38,along)*(1.-smoothstep(max(.22,fogAirOrigin.w-.62),fogAirOrigin.w+.28,along));
        float crosswind=length(delta-air*along)/width;
        float wake=range*fogAirAxis.w;
        float gap=(1.-smoothstep(.49,1.10,crosswind))*wake;
        float bank=smoothstep(.59,.98,crosswind)*(1.-smoothstep(1.02,1.43,crosswind))*wake;
        // The narrow cone breaks against the grating and spreads for another
        // short step as a shallow fan. Keep the effect local and below knee height.
        if(fogFloorJet>.5 && dot(air.xz,air.xz)>.0169){
          vec2 outwards=air.xz/max(length(air.xz),.01);
          vec2 floorDelta=delta.xz-air.xz*fogAirOrigin.w;
          float roll=dot(floorDelta,outwards);
          float side=abs(dot(floorDelta,vec2(-outwards.y,outwards.x)));
          float forward=smoothstep(-1.28,-.05,roll)*(1.-smoothstep(.94,2.95,roll));
          float skirt=1.-smoothstep(.68,1.43,y);
          float wide=.86+.48*max(0.,roll);
          float floorWake=forward*skirt*fogAirAxis.w;
          gap=max(gap,.98*floorWake*(1.-smoothstep(.28*wide,wide,side)));
          bank+=.82*floorWake*smoothstep(.56*wide,wide,side)*(1.-smoothstep(wide,1.54*wide,side));
        }
        // Loosen the core and gather part of it on the rim, advecting the
        // same low mist texture along the jet instead of drawing a new cloud.
        limits*=1.-.98*gap+.83*bank;
        shift=-vec2(dot(air,vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])),air.y+.34)*(1.21*gap+.82*bank);
      }
      vec2 drift=p*vec2(2.1,1.62)+vec2(seed,seed*.67)-clock*vec2(.081,.012)+shift;
      float n=noise(drift), detail=noise(drift*2.61+vec2(clock*.055,clock*.024));
      float cloud=.58*n+.32*detail+.1*noise(drift*6.2-detail);
      vec2 contour=vec2(p.x,p.y+.35*(n-.5)+.16*(detail-.5));
      float fringe=1.-smoothstep(.08,1.0,dot(contour,contour));
      float opacity=fringe*limits*(.14+.72*smoothstep(.27,.75,cloud))*(1.-.94*smoothstep(0.,1.,cleared));
      vec2 d=world.xz-${vec2(lanternSite.x,lanternSite.z)};
      vec2 lamp=world.xz-${vec2(dollLampSite.x,dollLampSite.z)};
      float fan=.76+.24*cos(7.*atan(d.y,d.x)+detail*.85);
      float shaft=exp(-length(d)*(.74+.86*y))*fan;
      vec3 scatter=vec3(.98,.65,.31)*exp(-length(lamp)*1.48)+vec3(1.,.72,.56)*shaft*2.35;
      gl_FragColor=vec4(mix(vec3(.064,.087,.102),vec3(.19,.235,.25),cloud)+voltage*(scatter+vec3(.065)),opacity);
      #include <colorspace_fragment>
    }`,
  }))
  mesh.name='Under-pylon ground mist';mesh.renderOrder=2
  return {mesh,get density(){return 1-.94*cleared.value},update(time:number,reduced:boolean,jet?:BlowerJet|null,power=0){
    voltage.value=power
    clock.value=reduced?0:time
    updateAir(time,reduced,jet)
  }}
}
