import {
  BufferGeometry, DataTexture, InstancedBufferGeometry, InstancedBufferAttribute, DynamicDrawUsage, Float32BufferAttribute,
  LinearFilter, Mesh, RepeatWrapping, ShaderMaterial, Vector3, type Object3D,
} from 'three'
import { broomGround, collideBroom, type CartLocation } from '../broomCollision.ts'
import type { lightingUniforms } from '../../components/Scene/ps1.ts'
import { maxLights } from '../darkGear.ts'
import { groundDust } from './groundDust.ts'
import { blowerRange } from '../blowerAir.ts'
import { deckHeight } from '../starter.ts'

type Jet = { origin: Vector3; direction: Vector3; length: number; power: number }
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v))
const saturate=(v:number)=>clamp(v,0,1)
const ease=(t:number)=>t*t*(3-2*t)
const rayLimit=blowerRange
const tipWorld=new Vector3()
const floorSample=new Vector3()

// Same colliders as the movable tool, but with a thin probe. Terraces stay dark
// behind walls and a stream sent over the edge cannot kick up floor dust.
export function traceBlowerJet(origin:Vector3,direction:Vector3,cart?:CartLocation){
  tipWorld.copy(origin);tipWorld.y+=deckHeight
  // Don't skip the deck near its rim just because the full ray ends in space.
  const level=broomGround(origin.x,origin.z)
  const reach=level!==null && direction.y<-.01 && tipWorld.y>level
    ? Math.min(rayLimit,(tipWorld.y-level+.01)/-direction.y) : rayLimit
  let distance=reach
  let hit=collideBroom(tipWorld,direction.x*reach,direction.y*reach,direction.z*reach,.018,cart)
  if(!hit && reach<rayLimit){
    distance=rayLimit
    hit=collideBroom(tipWorld,direction.x*distance,direction.y*distance,direction.z*distance,.018,cart)
  }
  if(!hit)return {length:rayLimit,floor:null}
  const length=hit.t*distance
  floorSample.copy(origin).addScaledVector(direction,length)
  const height=broomGround(floorSample.x,floorSample.z)
  const floor=hit.ny===1 && height!==null && Math.abs(floorSample.y+deckHeight-height)<.07
    ? floorSample : null
  return {length,floor}
}

// Fast periodic tile with low frequency eddies. Two samples per pixel on both
// effects; no screen copy, depth texture, render target, or per-puff material.
function eddyTexture(){
  const n=64,pixels=new Uint8Array(n*n*4)
  function lattice(x:number,y:number,n:number){
    x=(x%n+n)%n;y=(y%n+n)%n
    const h=Math.imul(x+151,1597334677)^Math.imul(y+95,2246822507)^Math.imul(n,3266489917)
    return ((Math.imul(h^(h>>>16),2654435761)>>>0)%521)/520
  }
  function noise(x:number,y:number,n:number){
    const i=Math.floor(x*n),j=Math.floor(y*n),u=ease(x*n-i),v=ease(y*n-j)
    const a=lattice(i,j,n),b=lattice(i+1,j,n),c=lattice(i,j+1,n),d=lattice(i+1,j+1,n)
    return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=i/n,v=j/n,k=(j*n+i)*4
    pixels[k]=255*(.72*noise(u,v,6)+.28*noise(u,v,15))
    pixels[k+1]=255*noise(u+.27,v+.22,9)
    pixels[k+2]=pixels[k];pixels[k+3]=255
  }
  const t=new DataTexture(pixels,n,n)
  t.wrapS=t.wrapT=RepeatWrapping;t.minFilter=t.magFilter=LinearFilter
  t.name='Hand tools | periodic eddies';t.needsUpdate=true
  return t
}

export function yardToolAir(parent:Object3D,lighting?:ReturnType<typeof lightingUniforms>){
  const floor=groundDust()
  const swirl=eddyTexture()
  const nozzle={value:new Vector3()},axis={value:new Vector3()},jetSpan={value:0},jetAlpha={value:0},jetTime={value:0}
  // Advect a volume of soft eddies in nozzle space. Each samples the shaft
  // lighting at its own position; only the sprite corners face the camera.
  const volume=new InstancedBufferGeometry()
  volume.setAttribute('position',new Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  volume.setIndex([0,1,2,0,2,3])
  const puffs=32
  volume.instanceCount=puffs
  volume.setAttribute('phase',new InstancedBufferAttribute(Float32Array.from({length:puffs},(_,i)=>(i+.5)/puffs),1))
  const jet=new Mesh(volume,new ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,
    uniforms:{...lighting,nozzle,axis,span:jetSpan,amount:jetAlpha,clock:jetTime,swirl:{value:swirl}},
    vertexShader:`
      attribute float phase;
      uniform vec3 nozzle,axis;
      uniform float span,clock,amount;
      uniform vec4 flare,arc,climate,lamps[${maxLights}];
      uniform int lampCount;
      varying vec2 corner;
      varying vec4 smoke;
      varying float seed;
      float illumination(vec3 point,vec4 lamp,float reach){
        vec3 delta=lamp.xyz-point;
        float d2=dot(delta,delta);
        return lamp.w*(1.-smoothstep(.16*reach,reach,d2))/(1.+.065*d2);
      }
      vec3 scatter(vec3 point){
        float night=smoothstep(37.,43.,-cameraPosition.z)*(1.-smoothstep(503.5,505.,-cameraPosition.z));
        vec3 daylight=vec3(.69,.76,.76);
        if(night==0.)return daylight;
        float heat=illumination(point,flare,182.);
        for(int i=0;i<${maxLights};i++){
          if(i>=lampCount)break;
          heat+=illumination(point,lamps[i],289.);
        }
        vec3 red=vec3(1.,.14,.055)*min(heat,1.3);
        vec3 blue=vec3(.54,.77,1.)*(illumination(point,arc,60.)+climate.w);
        return mix(daylight,red+blue,night);
      }
      void main(){
        corner=position.xy;
        seed=phase*147.32;
        float t=fract(phase+clock*8./max(1.6,span));
        float distanceAlong=t*span;
        float angle=seed*1.63+t*2.7+clock*.95;
        vec3 side=normalize(cross(axis,abs(axis.y)>.97?vec3(1.,0.,0.):vec3(0.,1.,0.)));
        vec3 radial=side*cos(angle)+cross(axis,side)*sin(angle);
        float width=.022+distanceAlong*.14;
        vec3 center=nozzle+axis*distanceAlong+radial*width*(.12+.64*fract(seed));
        vec4 world=modelMatrix*vec4(center,1.);
        vec4 at=viewMatrix*world;
        at.xy+=corner*width*(.88+.52*fract(7.23*phase));
        gl_Position=projectionMatrix*at;
        float fade=smoothstep(0.,.075,t)*(1.-smoothstep(.54,1.,t));
        float gust=.75+.25*sin(14.*t-9.*clock);
        vec3 light=scatter(world.xyz);
        smoke=vec4(light,amount*fade*gust*clamp(max(light.r,max(light.g,light.b))*1.6,0.,1.));
      }`,
    fragmentShader:`
      uniform sampler2D swirl;
      uniform float clock;
      varying vec2 corner;
      varying vec4 smoke;
      varying float seed;
      void main(){
        float r=dot(corner,corner);
        float grain=texture2D(swirl,.21*corner+vec2(seed,clock*.14+seed*.78)).r;
        float density=pow(max(0.,1.-r),2.)*(.46+.76*grain);
        gl_FragColor=vec4(smoke.rgb,smoke.a*density);
        #include <colorspace_fragment>
      }`
  }))
  jet.name='Blower | nozzle slipstream'
  jet.frustumCulled=false;jet.renderOrder=3;jet.visible=false
  jet.material.addEventListener('dispose',()=>swirl.dispose())
  parent.add(jet)

  // A small fixed pool, each billboard from a different world-space centre
  // and noise slice. Wind and shallow toroidal curl peel wisps off the floor.
  const count=36
  const spray=Array.from({length:count},()=>({x:0,y:0,z:0,dx:0,dz:0,age:2,lifetime:.7,seed:0,phase:0,strength:0}))
  const geometry=new BufferGeometry()
  const position=new Float32BufferAttribute(new Float32Array(count*4*3),3).setUsage(DynamicDrawUsage)
  const puff=new Float32BufferAttribute(new Float32Array(count*4*4),4).setUsage(DynamicDrawUsage)
  const uv:number[]=[], quads:number[]=[]
  for(let i=0;i<count;i++){
    const a=i*4
    uv.push(0,0,1,0,1,1,0,1);quads.push(a,a+1,a+2,a,a+2,a+3)
  }
  geometry.setAttribute('position',position);geometry.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geometry.setAttribute('puff',puff);geometry.setIndex(quads)
  const dustTime={value:0}
  const dust=new Mesh(geometry,new ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,
    uniforms:{clock:dustTime,swirl:{value:swirl}},
    vertexShader:`
      attribute vec4 puff;uniform float clock;
      varying vec2 corner;varying float seed,alpha,ground;
      void main(){
        corner=uv*2.-1.;seed=puff.z;alpha=puff.w;
        vec4 at=modelViewMatrix*vec4(position,1.);
        vec2 offset=corner*puff.xy;
        // Puffs remain shallow when seen from overhead but can spread across
        // the paving. Fade the lower fringe where it would cross the slab.
        ground=puff.y*.49+dot(vec2(viewMatrix[1][0],viewMatrix[1][1]),offset);
        at.xy+=offset;
        gl_Position=projectionMatrix*at;
      }`,
    fragmentShader:`
      uniform sampler2D swirl;uniform float clock;
      varying vec2 corner;varying float seed,alpha,ground;
      void main(){
        float r=dot(corner,corner),twist=(1.-clamp(r,0.,1.))*.8+sin(clock*1.8+seed)*.35;
        mat2 spin=mat2(cos(twist),sin(twist),-sin(twist),cos(twist));
        vec2 q=spin*corner*vec2(.56,.42)+vec2(seed,seed*.67)-clock*vec2(.09,.045);
        float broad=texture2D(swirl,q).r;
        float fine=texture2D(swirl,q*2.7+vec2(clock*.14,-clock*.17)).g;
        r+=.23*(broad-.5)+.07*(fine-.5);
        float shape=(1.-smoothstep(.09,.98,r))*smoothstep(-.07,.05,ground);
        float veil=.42+.42*broad+.16*fine;
        vec3 soot=mix(vec3(.235,.213,.170),vec3(.56,.47,.32),veil);
        gl_FragColor=vec4(soot,shape*alpha*(.36+.52*veil));
        #include <colorspace_fragment>
      }`
  }))
  dust.name='Yard tools | rolling ground dust'
  dust.frustumCulled=false;dust.renderOrder=2;dust.visible=false
  parent.add(dust)

  let cursor=0,last=0,emit=0
  function update(time:number,flow:Jet|null,ground:Vector3|null,drift:Vector3,still:boolean){
    const dt=clamp(time-last,0,2);last=time
    jet.visible=!!(flow && flow.power>.03 && flow.length>.08)
    if(jet.visible && flow){
      nozzle.value.copy(flow.origin);axis.value.copy(flow.direction)
      jetSpan.value=Math.min(flow.length,blowerRange)
      jetAlpha.value=flow.power*(still?.034:.085)*Math.min(1,flow.length/1.6);jetTime.value=still?0:time
    }
    const intensity=saturate((drift.length()-1)/1.6)
    const burstRate=flow?29:27+intensity*34
    if(still || !ground || dt>=.22){emit=0;floor.stop()}
    else {
      const remaining=floor.disturb(ground.x,ground.z,dt,flow?1.95:2.55+intensity*1.6)
      emit+=dt*burstRate*remaining
      while(emit>=1){
        emit--
        const id=cursor++,p=spray[id%count],phase=id*2.39996
        p.seed=(id%173)*.217;p.phase=phase;p.age=0;p.lifetime=.89+.25*Math.sin(phase)**2
        p.x=ground.x+.12*Math.cos(phase);p.z=ground.z+.12*Math.sin(phase);p.y=ground.y
        const gust=flow?.power ? 2.1 : .86
        p.dx=drift.x*gust + .11*Math.cos(phase);p.dz=drift.z*gust + .11*Math.sin(phase)
        p.strength=(flow?.power??(.76+.57*intensity))*Math.sqrt(remaining)
      }
    }
    let visible=false
    dustTime.value=still?0:time
    // Finish old volumes after letting go. Extra work and both draws vanish
    // entirely when the level returns to idle.
    for(let i=0;i<count;i++){
      const p=spray[i],old=p.age
      p.age=still?2:Math.min(2,p.age+dt)
      const life=saturate(p.age/p.lifetime)
      if(old>=p.lifetime && life===1)continue
      const fade=smoothFade(life)
      const curl=.135*Math.sin(p.age*5+p.phase)*ease(life)
      const x=p.x+p.dx*p.age-curl*p.dz, z=p.z+p.dz*p.age+curl*p.dx
      const y=p.y+.049+.34*ease(life)*p.strength+.033*Math.sin(life*7+p.phase)*life
      const span=.34+.59*ease(life),h=.17+.38*ease(life)
      for(let j=0;j<4;j++){
        const slot=i*4+j
        position.setXYZ(slot,x,y,z);puff.setXYZW(slot,span,h,p.seed,p.strength*fade*.38)
      }
      visible ||= fade>.001
    }
    if(visible){position.needsUpdate=true;puff.needsUpdate=true}
    dust.visible=visible
  }
  function reset(){
    floor.reset();emit=0
    for(const p of spray)p.age=2
    puff.array.fill(0)
    dust.visible=false
  }
  return {jet,dust,update,reset}
}
function smoothFade(t:number){return ease(saturate(t/.18))*(1-ease(saturate((t-.18)/.82)))}

