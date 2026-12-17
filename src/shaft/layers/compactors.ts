import { BufferGeometry, Float32BufferAttribute, Group, type Material, Points, ShaderMaterial } from 'three'
import { Batch, type XYZ } from '../batch.ts'
import { loadPose, presses, pressMotion } from '../presses.ts'
import { randomSequence } from '../random.ts'

const carbon=0x293034, iron=0x555e61, ash=0x92938a, orange=0xf58532, lamp=0xe7eeff
const tau=2*Math.PI

// Rounded piston sides with a narrow polished highlight along the travel axis.
function cylinder(m:Batch,x:number,z:number,base:number,top:number,r:number,polished=false){
  const n=32
  const p=(j:number,y:number):XYZ=>[x+r*Math.cos(tau*j/n),y,z+r*Math.sin(tau*j/n)]
  const shade=(j:number)=>{
    const a=tau*j/n
    const light=.5+.5*Math.cos(a-2)
    const glint=polished ? Math.pow(light,16) : 0
    return (Math.floor(43+light*82+glint*65)*0x10101)+0x00070a
  }
  for(let i=0;i<n;i++){
    const a=shade(i),b=shade(i+1)
    m.quad(p(i,base),p(i,top),p(i+1,top),p(i+1,base),[a,a,b,b])
    for(const y of [base,top])m.quad([x,y,z],p(i,y),p(i+1,y),[x,y,z],y===base?carbon:ash)
  }
}

function die(m:Batch){
  cylinder(m,0,0,17,122,16,true)
  cylinder(m,0,0,17,24,21)
  cylinder(m,0,0,25,26,17.5)
  m.box(0,12,0,66,13,66,iron)
  m.box(0,4.55,0,70,7.1,70,carbon)
  m.box(0,.82,0,70.6,1.64,70.6,ash)
  for(let i=-6;i<=6;i++){
    const z=i*4.4
    m.box(-33.25,13.4,z,1.3,9.3,2.4,0x697778)
    m.quad([-35.06,2,z-2.2],[-35.06,2,z],[-35.06,7.2,z+2.2],[-35.06,7.2,z],0xd39844)
    m.box(z,.04,0,1.8,.26,59,iron)
  }
  for(const sign of [-1,1]){
    m.box(-35.25,5,sign*31,.6,1,3.8,orange)
    m.box(0,4,sign*35.1,54,1.2,.23,0xcb8d31)
    m.box(0,16,sign*33.1,48,.38,.32,lamp)
    for(const side of [-1,1]){
      cylinder(m,side*33,sign*33,.4,20,5.75)
      cylinder(m,side*33,sign*33,15,16,6.1)
    }
  }
}

function gantry(m:Batch){
  // Free-standing guide columns extend out of sight. No enclosing factory shell.
  for(const x of [-33,33])for(const z of [-33,33]){
    cylinder(m,x,z,-190,236,3.35,true)
    for(const y of [-56,-16,93,123,170]){
      cylinder(m,x,z,y,y+6,5.3)
      m.box(x-5.3,y+3,z,.21,1.2,1.2,orange)
    }
  }
  cylinder(m,0,0,99,241,22)
  cylinder(m,0,0,96,103,24)
  m.box(0,113,0,77,21,76,iron)
  m.box(0,102.7,0,80,2.1,79,carbon)
  m.box(0,-29,0,73,43,76,iron)
  m.box(0,-6,0,78,10,78,carbon)
  m.box(0,-1,0,76,2,76,ash)
  for(let i=-5;i<=5;i++){
    m.box(-37,-31,i*6.2,3.8,36,2.6,0x41494b)
    m.box(-39.25,-6,i*6.2,.7,.85,3.1,i%3===0?lamp:orange)
    m.box(-38.61,112,i*6.2,.4,11,1.8,carbon)
  }
  // Thin guardrails and caged ladders on the inspection decks for scale.
  for(const h of [-17,96]){
    m.box(-39,h,0,4,.65,61,iron)
    for(const dy of [.92,1.66])m.box(-40.82,h+dy,0,.14,.12,61,ash)
    for(let i=-9;i<=9;i++)m.box(-40.82,h+.95,i*3.35,.17,1.6,.15,ash)
    for(const end of [-1,1])m.box(-41,h+1.5,end*29,.44,.55,.44,orange)
  }
  for(const z of [-24.5,23.5]){
    for(const side of [-1,1])m.box(-40,-31,z+side*.66,.14,30,.14,ash)
    for(let i=0;i<38;i++)m.box(-40.11,-17-i*.77,z,.18,.12,1.49,ash)
    m.box(-40,-32,z+2,1.22,34,1.48,carbon)
  }
  for(const side of [-1,1]){
    const z=side*39.7
    m.box(0,-7,z,73,1,3.4,iron)
    m.box(0,-4.8,z+side*1.6,73,.17,.17,ash)
    for(let i=-8;i<=8;i++)m.box(i*4.5,-5.7,z+side*1.6,.18,2,.18,ash)
    m.beam([side*33,-107,33],[0,-50,33],2.7,iron)
    // The intake shields the concealed end of the conveyor.
    m.box(71,11,side*29,68,31,4,iron)
    m.box(74,-8,side*27,71,12,7,carbon)
    m.box(39,12,side*27.3,.55,13,.83,orange)
  }
  m.box(73,26,0,69,6,63,iron)
  m.box(73,-1,0,71,2,63,ash)
  m.box(107,12,0,2,25,63,carbon)
}

function scrap(seed:number,material:Material){
  const m=new Batch(),rand=randomSequence(seed)
  const palette=[0x554237,0xb05d36,0x8c8580,0x899ca1,0x5d6668,0xb2a285,0x3e4444]
  // Overlapping bales, twisted sheet metal, broken beams and hollow duct sections.
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
    const h=3+rand()*4
    m.rotatedY(i*9,j*9,rand()*.45,()=>m.box(i*9,h/2,j*9,10,h,10,palette[Math.floor(rand()*7)]))
  }
  for(let i=0;i<190;i++){
    const x=47*(rand()-.5),z=47*(rand()-.5)
    const h=rand()*(15-.16*Math.hypot(x,z))+.7
    const col=palette[Math.floor(rand()*palette.length)]
    m.rotatedY(x,z,rand()*tau,()=>{
      if(i%11===0){
        const r=1+rand()*1.5
        const pt=(j:number,side:number,r:number):XYZ=>[x+side*4,h+2+r*Math.sin(tau*j/10),z+r*Math.cos(tau*j/10)]
        for(let j=0;j<10;j++){
          m.quad(pt(j,-1,r),pt(j+1,-1,r),pt(j+1,1,r),pt(j,1,r),col)
          m.quad(pt(j,-1,r-.24),pt(j+1,-1,r-.24),pt(j+1,1,r-.24),pt(j,1,r-.24),0x212329)
          for(const d of [-1,1])m.quad(pt(j,d,r),pt(j+1,d,r),pt(j+1,d,r-.24),pt(j,d,r-.24),ash)
        }
      }else if(i%3===0){
        m.beam([x-6,h,z],[x+5,h+rand()*4,z+1],.54+rand(),col)
      }else if(i%3===1){
        m.quad([x-5,h,z-3],[x+4,h,z-3],[x+4,h+3,z],[x-5,h+3,z],col)
        m.quad([x-5,h+3,z],[x+4,h+3,z],[x+3,h+4,z+4],[x-3,h+2,z+4],0x5a5751)
      }else m.box(x,h+1,z,rand()*6+2,2.5,6,col)
    })
  }
  const load=new Group()
  m.attach(load,material)
  return load
}

// Dust is ejected sideways from the lower die. One buffer serves both presses,
// and only draws during the short interval after contact.
function impactDust(){
  const rand=randomSequence(730)
  const geometry=new BufferGeometry()
  const data=Array.from({length:3*115},()=>rand())
  geometry.setAttribute('position',new Float32BufferAttribute(data,3))
  const time={value:0},screen={value:1}
  const plume=new Points(geometry,new ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time,screen},
    vertexShader:`
      uniform float time,screen;
      varying float density;
      void main(){
        float t=max(0.,time-position.y*.16);
        float jet=1.-exp(-t*2.7);
        vec3 p=vec3(-34.-jet*(6.+position.y*12.),
          2.4+t*(1.9+position.z*6.),(position.x-.5)*(48.+jet*12.));
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=screen*(2.5+jet*(7.+position.z*8.))/max(1.,-mv.z);
        density=.091*smoothstep(0.,.1,t)*(1.-smoothstep(.21,2.4,t))
          *(1.-smoothstep(80.,160.,-mv.z));
      }`,
    fragmentShader:`
      varying float density;
      void main(){
        float r=length(gl_PointCoord-.5);
        gl_FragColor=vec4(.66,.62,.56,density*(1.-smoothstep(.08,.5,r)));
      }`,
  }))
  plume.frustumCulled=false
  return {plume,update(age:number,height:number,reduced:boolean){
    time.value=age
    screen.value=height
    plume.visible=!reduced && age<2.6
  }}
}

export function compactors(parent:Group,material:Material){
  // Both bays share the same buffers. Only rigid group transforms change each frame.
  const fixed=new Batch(),moving=new Batch()
  gantry(fixed)
  die(moving)
  const frame=new Group(),head=new Group()
  fixed.attach(frame,material)
  moving.attach(head,material)
  const templates=[234,343,911].map(seed=>scrap(seed,material))
  const bays=presses.map((press,i)=>{
    const base=frame.clone(),ram=head.clone()
    const loads=templates.map((_,j)=>templates[(i+j)%3].clone())
    ram.name='ram'
    base.name='press-'+i
    const dust=impactDust()
    base.add(ram,...loads,dust.plume)
    base.position.set(press.x,press.y,press.z)
    parent.add(base)
    return (time:number,height:number,reduced:boolean)=>{
      const motion=pressMotion(reduced?7:time,press)
      dust.update(motion.age,height,reduced)
      ram.position.y=2.8+64*motion.lift
      loads.forEach((load,j)=>{
        const pose=loadPose(motion,j)
        load.visible=pose.visible
        load.position.set(pose.x,pose.y,0)
        load.scale.y=pose.height/20
        load.rotation.z=pose.roll
      })
    }
  })
  return (time:number,height:number,reduced:boolean)=>{for(const update of bays)update(time,height,reduced)}
}
