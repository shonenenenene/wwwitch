import {
  BufferGeometry, DataTexture, DoubleSide, DynamicDrawUsage, Float32BufferAttribute,
  LinearFilter, Mesh, RepeatWrapping, ShaderMaterial, Vector3, type Object3D,
} from 'three'
import { collideBroom, type CartLocation } from '../broomCollision.ts'
import { deckHeight } from '../starter.ts'

type Jet = { origin: Vector3; direction: Vector3; length: number; power: number }
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v))
const saturate=(v:number)=>clamp(v,0,1)
const ease=(t:number)=>t*t*(3-2*t)
const rayLimit=6.05
const tipWorld=new Vector3()
const floorSample=new Vector3()

// Same colliders as the movable tool, but with a thin probe. Terraces stay dark
// behind walls and a stream sent over the edge cannot kick up floor dust.
export function traceBlowerJet(origin:Vector3,direction:Vector3,cart?:CartLocation){
  tipWorld.copy(origin);tipWorld.y+=deckHeight
  const touch=collideBroom(tipWorld,direction.x*rayLimit,direction.y*rayLimit,direction.z*rayLimit,.018,cart)
  const length=touch ? touch.t*rayLimit : rayLimit
  const floor=touch?.ny===1 && direction.y<-.17
    ? floorSample.copy(origin).addScaledVector(direction,length) : null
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

export function yardToolAir(parent:Object3D){
  const swirl=eddyTexture()
  const nozzle={value:new Vector3()},axis={value:new Vector3()},jetSpan={value:0},jetAlpha={value:0},jetTime={value:0}
  const strip=new BufferGeometry()
  const verts:number[]=[],jetUV:number[]=[],triangles:number[]=[]
  const sections=14
  for(let i=0;i<=sections;i++){
    verts.push(0,0,0,0,0,0);jetUV.push(0,i/sections,1,i/sections)
    if(i<sections){
      const a=i*2
      triangles.push(a,a+1,a+2,a+1,a+3,a+2)
    }
  }
  strip.setAttribute('position',new Float32BufferAttribute(verts,3))
  strip.setAttribute('uv',new Float32BufferAttribute(jetUV,2))
  strip.setIndex(triangles)
  const jet=new Mesh(strip,new ShaderMaterial({
    transparent:true,depthWrite:false,side:DoubleSide,toneMapped:false,
    uniforms:{nozzle,axis,span:jetSpan,amount:jetAlpha,clock:jetTime,swirl:{value:swirl}},
    vertexShader:`
      uniform vec3 nozzle,axis;uniform float span,clock;
      varying vec2 vJetUv;
      void main(){
        float s=uv.y;vJetUv=vec2(uv.x*2.-1.,s);
        vec3 viewStart=(modelViewMatrix*vec4(nozzle,1.)).xyz;
        vec3 viewAxis=normalize(mat3(modelViewMatrix)*axis);
        vec3 nearSide=cross(viewAxis,normalize(-viewStart));
        vec3 across=length(nearSide)>.011?normalize(nearSide):vec3(1.,0.,0.);
        float bulge=smoothstep(.02,.92,s);
        float radius=.032+(span*.197+.045)*bulge;
        float wisp=sin(s*12.-clock*7.)*.023*bulge;
        vec3 at=viewStart+viewAxis*(.005+span*s)+across*(vJetUv.x*radius+wisp);
        gl_Position=projectionMatrix*vec4(at,1.);
      }`,
    fragmentShader:`
      uniform sampler2D swirl;uniform float clock,amount;varying vec2 vJetUv;
      void main(){
        float s=vJetUv.y;
        vec2 uv=vec2(vJetUv.x*.44+.033*sin(s*15.-clock*6.),s*1.56-clock*2.7);
        float a=texture2D(swirl,uv).r;
        float b=texture2D(swirl,uv*vec2(1.7,1.3)+vec2(.11,clock*.46)).g;
        float crossJet=vJetUv.x+(a-.5)*.49;
        float edge=1.-smoothstep(.17,1.,abs(crossJet));
        float strands=smoothstep(.27,.75,a*.66+b*.34);
        float nose=smoothstep(.006,.095,s)*(1.-smoothstep(.46,1.,s));
        gl_FragColor=vec4(vec3(.41,.44,.407),amount*nose*edge*(.29+.71*strands));
        #include <colorspace_fragment>
      }`
  }))
  jet.name='Blower | nozzle slipstream'
  jet.frustumCulled=false;jet.renderOrder=3;jet.visible=false
  jet.material.addEventListener('dispose',()=>swirl.dispose())
  parent.add(jet)

  // A small fixed pool, each billboard from a different world-space centre
  // and noise slice. Wind and shallow toroidal curl peel wisps off the floor.
  const count=16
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
        float veil=smoothstep(.12,.77,broad*.74+fine*.26);
        vec3 soot=mix(vec3(.235,.213,.170),vec3(.385,.350,.286),veil);
        gl_FragColor=vec4(soot,shape*alpha*(.22+.78*veil));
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
      jetSpan.value=Math.min(flow.length,2.85)
      jetAlpha.value=flow.power*(still?.13:.30);jetTime.value=still?0:time
    }
    const burstRate=flow?15:23
    if(still || !ground)emit=0
    else if(dt<.22){
      emit+=dt*burstRate
      while(emit>=1){
        emit--
        const id=cursor++,p=spray[id%count],phase=id*2.39996
        p.seed=(id%173)*.217;p.phase=phase;p.age=0;p.lifetime=.64+.25*Math.sin(phase)**2
        p.x=ground.x+.12*Math.cos(phase);p.z=ground.z+.12*Math.sin(phase);p.y=ground.y
        const gust=flow?.power ? 1.27 : .56
        p.dx=drift.x*gust + .11*Math.cos(phase);p.dz=drift.z*gust + .11*Math.sin(phase)
        p.strength=flow?.power??.8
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
      const y=p.y+.049+.139*ease(life)+.033*Math.sin(life*7+p.phase)*life
      const span=.29+.40*ease(life),h=.14+.26*ease(life)
      for(let j=0;j<4;j++){
        const slot=i*4+j
        position.setXYZ(slot,x,y,z);puff.setXYZW(slot,span,h,p.seed,p.strength*fade*.43)
      }
      visible ||= fade>.001
    }
    if(visible){position.needsUpdate=true;puff.needsUpdate=true}
    dust.visible=visible
  }
  return {jet,dust,update}
}
function smoothFade(t:number){return ease(saturate(t/.18))*(1-ease(saturate((t-.18)/.82)))}

