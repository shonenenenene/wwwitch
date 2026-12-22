import {
  AdditiveBlending, DynamicDrawUsage, Float32BufferAttribute, Group,
  InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, Vector3,
  type Texture,
} from 'three'
import { weatherMap } from '../components/Scene/overcast.ts'
import { maxLights } from './darkGear.ts'
import type { Batch, XYZ } from './batch.ts'

// Один профиль с обжатыми кромками вместо цилиндров, вложенных друг в друга.
// Верх фитиля — та же точка 0.17 м, что у красного света в darkGearVisual.
export const flareLabelAngle=.56
export function redStick(m:Batch){
  const n=16, tau=2*Math.PI
  const rim=(angle:number,y:number,r:number):XYZ=>[Math.sin(angle)*r,y,Math.cos(angle)*r]
  const tint=(c:number,l:number)=>{
    const channel=(v:number)=>Math.min(255,Math.round((v&255)*l))
    return channel(c>>16)<<16 | channel(c>>8)<<8 | channel(c)
  }
  let y=-.157, r=0
  function to(top:number,radius:number,base:number,end=base){
    for(let i=0;i<n;i++){
      const a=i*tau/n, b=(i+1)*tau/n
      const k=.74+.25*Math.cos(a-.63)+.18*Math.cos(3*a-.64)
      const lo=tint(base,k), hi=tint(end,k)
      m.quad(rim(a,y,r),rim(b,y,r),rim(b,top,radius),rim(a,top,radius),[lo,lo,hi,hi])
    }
    y=top; r=radius
  }
  to(-.157,.022,0x33191a)
  to(-.152,.026,0x48141a,0x984538)
  for(let i=0;i<8;i++){
    const step=-.15+i*.017
    to(step,.025,0x441d1c)
    to(step+.004,.027,0x7d3527,0xb35434)
    to(step+.013,.026,0x36141c,0x53261f)
  }
  to(-.011,.023,0x26171b)
  to(-.006,.025,0xa06349,0xfab475)
  to(-.002,.025,0x4c2020)
  to(.001,.024,0x88151c,0xfb3b27)
  to(.002,.024,0x3c1419)
  to(.087,.024,0xe7ba8a,0xffdbac)
  to(.091,.024,0x47151a)
  to(.117,.024,0xce241c,0xff6031)
  to(.121,.026,0x983020,0xf9a265)
  to(.125,.027,0xf0b180,0xed7048)
  to(.131,.027,0x701f1c)
  to(.138,.027,0xf68b57,0xffcc98)
  to(.141,.025,0x501b18)
  to(.147,.022,0x491511,0xce2a12)
  to(.151,.019,0x260d10)
  to(.162,.018,0xff3518,0xffb76b)
  to(.17,.013,0xffd697,0xffffed)
  to(.17,0,0xfffbea)

  // Штамп на обечайке, без атласа и дополнительного материала. Слово
  // читается вдоль светоча: на узком торце шесть букв иначе теряются.
  const ink=0x29121a, cream=0xffdda6
  const mark=(a:number,b:number,lo:number,hi:number,c:number)=>{
    const p=(angle:number,height:number)=>rim(angle,height,.0244)
    const n=Math.ceil((b-a)/.28)
    for(let i=0;i<n;i++){
      const t=a+(b-a)*i/n, u=a+(b-a)*(i+1)/n
      m.quad(p(t,lo),p(u,lo),p(u,hi),p(t,hi),c)
    }
  }
  const glyphs={
    С:[[0,0,4,1],[0,1,1,6],[0,6,4,7]],
    В:[[0,0,3.4,1],[0,1,1,6],[3,1,4,3],[1,3,3.4,4],[3,4,4,6],[0,6,3.4,7]],
    Е:[[0,0,4,1],[0,1,1,6],[1,3,3.5,4],[0,6,4,7]],
    Т:[[0,0,4,1],[1.44,1,2.56,7]],
    О:[[0,0,4,1],[0,1,1,6],[3,1,4,6],[0,6,4,7]],
    Ч:[[0,0,1,4],[1,3,3,4],[3,0,4,7]],
  }
  const angle=flareLabelAngle
  for(const [i,letter] of [...'СВЕТОЧ'].entries()){
    const y=.006+i*.0133
    for(const [l,t,r,b] of glyphs[letter as keyof typeof glyphs]){
      mark(angle+(t-3.5)*.136,angle+(b-3.5)*.136,y+.00255*l,y+.00255*r,ink)
    }
  }
  // Две печатные линейки, боковая маркировка и шевроны за знаком.
  for(const side of [-1,1]){
    const a=angle+.67*side
    mark(a-.037,a+.037,.004,.085,0x861a18)
  }
  for(let i=0;i<8;i++)mark(-1.32+.113*i,-1.27+.113*i,.007,i%3 ? .066 : .078,ink)
  for(let i=0;i<10;i++)mark(1.48,1.9+(i%3)*.14,.005+i*.008,.007+i*.008,ink)
  for(let j=2;j<11;j++){
    const a=.183+j*tau/12
    m.quad(rim(a,.093,.0245),rim(a+.235,.093,.0245),
      rim(a+.50,.115,.0245),rim(a+.265,.115,.0245),0x6a1915)
  }
  // Фирменный знак: расколотый луч в обрамлении двух створок.
  const crest=(x:number,y:number)=>rim(angle+.155*x,.104+.003*y,.0247)
  for(const s of [-1,1]){
    const wing=(a:XYZ,b:XYZ,c:XYZ,d:XYZ)=>s>0 ? m.quad(a,b,c,d,cream) : m.quad(d,c,b,a,cream)
    wing(crest(s,-3.6),crest(4*s,-1.8),crest(4*s,1.6),crest(2.6*s,.6))
    wing(crest(1.45*s,1.8),crest(2.75*s,1.3),crest(3.9*s,3.2),crest(2.3*s,3.2))
  }
  m.quad(crest(0,-2.8),crest(1.14,.5),crest(0,4),crest(-1.14,.5),cream)
}

// Лёгкая взвесь у фитиля даёт только красный отсвет, без затемнения фона.
// Отделяясь от светоча, она продолжает движение по направлению тяги шахты.
const wind=new Vector3(-.69,0,-.27)
const crownVertex=`
  attribute vec4 source;
  attribute float scale;
  uniform vec3 wind;
  varying float crosswind;
  varying float power, lofted, phase;
  varying vec2 p;
  void main(){
    vec4 center=modelViewMatrix*vec4(source.xyz,1.);
    power=source.w;
    crosswind=(mat3(viewMatrix)*wind).x;
    phase=float(gl_InstanceID)*1.769;
    lofted=step(scale,0.);
    float gain=mix(scale,clamp(-center.z*.13+1.3,1.3,4.),lofted);
    p=vec2(uv.x*2.-1.,uv.y*2.28-.76);
    center.xy+=p*.225*gain;
    gl_Position=projectionMatrix*center;
  }`
const crownFragment=`
  varying vec2 p;
  uniform sampler2D fleck;
  uniform float clock;
  varying float crosswind;
  varying float power, lofted, phase;
  void main(){
    float h=max(0.,p.y);
    float t=clock+phase;
    float q=dot(p,p)*1.48;
    float edge=1.-smoothstep(.48,.81,q);
    vec3 glow=(.22*exp(-3.3*q)+.62*exp(-14.*q)+.87*exp(-117.*q))*edge*vec3(1.,.138,.079);
    vec3 gas=vec3(0.);
    if(p.y>-.11){
      vec2 uv=vec2(p.x,h-t*3.12);
      vec2 drift=texture2D(fleck,uv*vec2(.40,.23)).rg-.5;
      vec2 curl=texture2D(fleck,uv*vec2(.85,.55)+drift*.22+vec2(.07*t,.11*t)).rg;
      float grain=texture2D(fleck,uv*1.9+curl*.24).r;
      float field=drift.x*.42+curl.x*.52+grain*.19;
      float bend=mix(.29*(1.-lofted),crosswind*.64,smoothstep(.03,1.18,h));
      float x=p.x-bend*h+(.21*drift.y+.135*(curl.y-.5))*min(1.3,h)+.088*h*sin(3.2*h-t*2.7);
      float spread=.098+.48*h;
      float fiber=clamp(field+.38*drift.y,.0,1.);
      float vapor=1.-smoothstep(.10,.99,abs(x)/spread+.58*(.40-fiber));
      vapor*=smoothstep(.055,.70,field+.26*vapor);
      vapor*=smoothstep(.04,.19,h)*(1.-smoothstep(.32,1.5,h))*mix(1.,.52,lofted);
      vapor*=1.-smoothstep(.71,.99,abs(p.x));
      vec3 rimLight=mix(vec3(1.,.22,.10),vec3(.75,.16,.17),smoothstep(.13,1.2,h));
      gas=rimLight*vapor*(.12+fiber*.17+curl.y*.075);

      // Короткое белое ядро и две не совпадающие по фазе вспышки кромки.
      float burn=.342+.053*sin(t*24.)+.024*sin(t*39.)+.086*drift.x+.134*(grain-.5);
      float tip=1.-smoothstep(.13,burn+.13,h);
      float width=.047+.021*curl.x+.035*grain;
      float jet=abs(x+.047*(grain-.5)*h)-width*sqrt(tip);
      float foot=smoothstep(-.085,.024,p.y);
      float plasma=foot*(1.-smoothstep(-.045,.055,jet))*(1.-smoothstep(burn-.13,burn+.14,h));
      float white=foot*(1.-smoothstep(-.046,.003,jet))*(1.-smoothstep(.075,burn,h));
      glow+=vec3(1.,.53,.22)*plasma+vec3(1.,1.,.98)*white*1.43;
      glow+=vec3(1.,.18,.026)*exp(-72.*x*x)*tip*foot;
    }
    float strike=max(.0,power-1.04);
    glow+=vec3(1.,.92,.74)*strike*exp(-6.*q);
    gl_FragColor=vec4((gas+glow)*power,1.);
  }`

// Короткий след: на полёте растягиваем взвесь вдоль пройденного отрезка.
const traceLife=1.2, handCount=30, groundCount=144
const trailVertex=`
  attribute vec4 origin, segment;
  attribute float seed;
  attribute vec3 eddy;
  uniform float clock, size;
  varying vec2 p;
  varying float age, phase, weight;
  void main(){
    age=clock-origin.w;
    phase=seed;
    if(age<0. || age>=${traceLife}){
      gl_Position=vec4(2.,2.,2.,1.);
      return;
    }
    float t=age;
    float spin=seed*6.28318;
    vec3 drift=eddy+vec3(.11*sin(spin+3.1*t),.06*sin(spin+4.*t),.092*cos(spin-3.1*t));
    if(segment.w<0.){gl_Position=vec4(2.,2.,2.,1.);return;}
    bool held=gl_InstanceID<${handCount};
    vec4 mv=modelViewMatrix*vec4(origin.xyz+.5*segment.xyz+t*drift,1.);
    float depth=-mv.z;
    vec3 velocity=mat3(modelViewMatrix)*segment.xyz;
    vec2 span=velocity.xy+mv.xy*velocity.z/max(.13,depth);
    float len=held ? 0. : min(length(span),.92*max(.1,depth));
    vec2 side=len>.001 ? normalize(span) : vec2(.0,1.);
    float travel=smoothstep(.03,.16,len);
    float width=.054+.24*t+.071*t*seed+.034*travel;
    // Ограничиваем заливку на телефоне, когда камера проходит сквозь след.
    float viewport=mix(size,1.,smoothstep(.60,1.55,depth));
    float radius=min(width,.25*max(.1,depth))*viewport;
    p=uv*2.-1.;
    mv.xy+=vec2(side.y,-side.x)*p.x*radius+side*p.y*(radius+.88*len);
    weight=segment.w*(1.-smoothstep(.16,${traceLife},t))*smoothstep(.27,.79,depth);
    weight*=smoothstep(.0,held ? .128 : .049,t);
    weight*=mix(.79,1.19,travel);
    gl_Position=weight<.002 ? vec4(2.,2.,2.,1.) : projectionMatrix*mv;
  }`
const trailFragment=`
  varying vec2 p;
  varying float age, phase, weight;
  uniform sampler2D fleck;
  void main(){
    float r=dot(p,p);
    if(r>=1.) discard;
    vec2 q=p*.39+vec2(phase*3.,phase+age*.083);
    vec2 flow=texture2D(fleck,q).rg-.5;
    vec2 detail=texture2D(fleck,q*2.14+flow*.26).rg-.5;
    // Опаловый край с лёгкой завихрённостью; без серой сердцевины.
    vec2 surface=p+.54*flow+.21*detail;
    float depth=sqrt(max(0.,1.-dot(surface,surface)));
    float density=depth+.78*flow.x+.49*detail.y;
    float alpha=weight*(1.-smoothstep(.42,.99,r))*smoothstep(.13,1.23,density)*.083;
    float scatter=clamp(.65*depth-.49*surface.y+.62*detail.x+.35*flow.y,.0,1.);
    vec3 haze=mix(vec3(.64,.095,.11),vec3(1.,.23,.18),scatter);
    gl_FragColor=vec4(haze,alpha);
  }`

const emberVertex=`
  attribute vec4 origin, segment;
  attribute float seed;
  uniform float clock;
  varying vec2 p;
  varying float weight;
  void main(){
    float age=clock-origin.w;
    float life=age/(.19+.44*seed);
    if(life<0. || life>=1.){
      gl_Position=vec4(2.,2.,2.,1.);
      return;
    }
    float a=seed*37.;
    vec3 velocity=vec3(.57*sin(a)-.19,.57+1.33*seed,.33*cos(a));
    vec3 shift=age*(velocity+vec3(0.,-2.85*age,0.));
    vec4 mv=modelViewMatrix*vec4(origin.xyz+shift,1.);
    vec2 v=(mat3(modelViewMatrix)*(velocity+vec3(0.,-5.7*age,0.))).xy;
    vec2 along=v/max(.001,length(v));
    p=uv*2.-1.;
    float width=clamp(-mv.z*.0038,.0016,.012);
    mv.xy+=vec2(along.y,-along.x)*p.x*width+along*p.y*(width+length(v)*.005);
    weight=abs(segment.w)*(1.-smoothstep(.12,1.,life))*smoothstep(.29,.59,-mv.z)*smoothstep(.0,.038,life);
    gl_Position=projectionMatrix*mv;
  }`
const emberFragment=`
  varying vec2 p;
  varying float weight;
  void main(){
    float core=1.-smoothstep(.015,.98,dot(p,p));
    gl_FragColor=vec4(1.,.12+.69*core*weight,.04+.16*core,core*weight);
  }`

export function createFlareFx(noise?:Texture){
  const root=new Group()
  const fleck={value:noise ?? weatherMap()}, clock={value:0}
  const count=handCount+groundCount
  const origin=new InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(DynamicDrawUsage)
  const segment=new InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(DynamicDrawUsage)
  const eddy=new InstancedBufferAttribute(new Float32Array(count*3),3).setUsage(DynamicDrawUsage)
  const seed=new InstancedBufferAttribute(Float32Array.from({length:count},(_,i)=>(i*.618034+.24)%1),1)
  function packet(name:string,material:ShaderMaterial,order:number){
    const geometry=new InstancedBufferGeometry()
    geometry.setAttribute('position',new Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
    geometry.setAttribute('uv',new Float32BufferAttribute([0,0,1,0,1,1,0,1],2))
    geometry.setIndex([0,1,2,0,2,3])
    geometry.setAttribute('origin',origin)
    geometry.setAttribute('segment',segment)
    geometry.setAttribute('seed',seed)
    geometry.instanceCount=count
    const mesh=new Mesh(geometry,material)
    mesh.name=name
    mesh.frustumCulled=false
    mesh.renderOrder=order
    return mesh
  }
  const source=new InstancedBufferAttribute(new Float32Array((maxLights+1)*4),4).setUsage(DynamicDrawUsage)
  const scale=new InstancedBufferAttribute(new Float32Array(maxLights+1),1).setUsage(DynamicDrawUsage)
  const size={value:1}
  const core=packet('FlareCrown',new ShaderMaterial({
    uniforms:{clock,fleck,wind:{value:wind}},vertexShader:crownVertex,fragmentShader:crownFragment,
    transparent:true,depthWrite:false,blending:AdditiveBlending,
  }),13)
  core.geometry.setAttribute('source',source)
  core.geometry.setAttribute('scale',scale)
  const smoke=packet('FlareTrace',new ShaderMaterial({
    uniforms:{clock,fleck,size},vertexShader:trailVertex,fragmentShader:trailFragment,
    transparent:true,depthWrite:false,blending:AdditiveBlending,
  }),11)
  smoke.geometry.setAttribute('eddy',eddy)
  const embers=packet('FlareSpatter',new ShaderMaterial({
    uniforms:{clock},vertexShader:emberVertex,fragmentShader:emberFragment,
    transparent:true,depthWrite:false,blending:AdditiveBlending,
  }),14)
  root.add(core,smoke,embers)

  // Следы на полу сохраняются при подборе, для руки зарезервирован отдельный пул.
  const streams=Array.from({length:maxLights+1},()=>({
    debt:0,connected:false,previous:new Vector3(),sample:new Vector3(),
  }))
  let handCursor=0,groundCursor=0,groundUntil=-10
  const next=new Vector3()
  let latest=-10
  function reset(){
    if(latest>=0){
      for(let i=0;i<count;i++)origin.setW(i,-10)
      origin.needsUpdate=true
    }
    clock.value=0
    latest=-10
    handCursor=groundCursor=0
    groundUntil=-10
    for(const stream of streams)stream.connected=false
    root.visible=core.visible=smoke.visible=embers.visible=false
  }
  for(let i=0;i<count;i++)origin.setW(i,-10)
  reset()

  function update(dt:number,tip:Vector3|null,power:number,handScale:number,reduced:boolean,
    ground:readonly Vector3[]=[],active=ground.length,ignite=false){
    if(reduced)reset()
    else clock.value+=dt
    size.value=handScale
    let visible=0
    for(let i=0;i<=maxLights;i++){
      const stream=streams[i]
      const point=i===0 ? tip : i<=active ? ground[i-1] : null
      if(!point){stream.connected=false;continue}
      const strength=i===0 ? power : .92+.06*Math.sin(clock.value*17+i)
      source.setXYZW(visible,point.x,point.y,point.z,strength)
      scale.setX(visible++,i ? 0 : handScale)
      if(reduced)continue
      const {previous,sample}=stream
      if(!i && ignite){
        // Отрицательный вес — только крупинки при чирканье, без девяти клубов дыма.
        for(let j=0;j<9;j++){
          origin.setXYZW(handCursor,point.x,point.y,point.z,clock.value-j*.002)
          segment.setXYZW(handCursor,0,0,0,-1.36)
          handCursor=(handCursor+1)%handCount
        }
      }
      const period=i ? Math.max(1/12,traceLife*active/groundCount) : traceLife/handCount
      if(!stream.connected || previous.distanceToSquared(point)>5){
        previous.copy(point)
        sample.copy(point)
        stream.debt=period
      }
      stream.connected=true
      stream.debt+=Math.min(.1,dt)
      while(stream.debt>=period){
        stream.debt-=period
        next.lerpVectors(previous,point,Math.max(0,1-stream.debt/Math.max(.0001,dt)))
        latest=Math.max(0,clock.value-stream.debt)
        const slot=i ? handCount+groundCursor : handCursor
        if(i){
          groundCursor=(groundCursor+1)%groundCount
          groundUntil=latest+traceLife
        }else handCursor=(handCursor+1)%handCount
        origin.setXYZW(slot,next.x,next.y,next.z,latest)
        segment.setXYZW(slot,sample.x-next.x,sample.y-next.y,sample.z-next.z,Math.min(strength,1.08))
        const angle=latest*4.2, swirl=seed.getX(slot)*Math.PI*2
        eddy.setXYZ(slot,
          wind.x+.141*Math.sin(angle)+.086*Math.cos(swirl),
          (i ? .98 : .62)+.078*Math.cos(angle*.73)+.11*Math.sin(swirl),
          wind.z+.1*Math.cos(angle)+.11*Math.sin(2*swirl),
        )
        sample.copy(next)
        origin.needsUpdate=segment.needsUpdate=eddy.needsUpdate=true
      }
      previous.copy(point)
    }
    source.needsUpdate=scale.needsUpdate=true
    core.geometry.instanceCount=visible
    smoke.geometry.instanceCount=embers.geometry.instanceCount=groundUntil>clock.value ? count : handCount
    core.visible=visible>0
    smoke.visible=clock.value-latest<traceLife
    embers.visible=clock.value-latest<.63
    root.visible=core.visible || smoke.visible
  }
  // Диспетчер снаряжения освобождает геометрию и материалы всей группы.
  function dispose(){if(!noise)fleck.value.dispose()}
  return {root,update,reset,dispose}
}
