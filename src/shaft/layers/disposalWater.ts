import {
  AdditiveBlending, BufferGeometry, DoubleSide, Float32BufferAttribute, Points,
  ShaderMaterial, Vector2,
} from 'three'
import { rails, pulsePhase, period, propagationSpeed } from '../circuitPulses.ts'
import { routeAt, waterfall } from '../route.ts'
import { industrialHaze } from './industrialHaze.ts'

const waves = `
  uniform float clock;
  uniform vec2 sources, ages;
  float surge(float s){
    vec2 d=abs(vec2(s)-sources);
    vec2 t=mod(ages-d/${propagationSpeed.toFixed(1)},${period});
    vec2 energy=(1.-smoothstep(vec2(5.),vec2(94.),d))*exp(-4.9*t);
    return dot(energy,.65+.35*cos(t*34.));
  }
`
const vertex = `
  varying vec3 wp, tint;
  varying vec2 localUV;
  varying float wave;
  ${waves}
  void main(){
    wp=(modelMatrix*vec4(position,1.)).xyz;
    wave=0.;
    tint=color;
    localUV=vec2(position.x+position.z,position.y+.22*position.x);
    // Only the tunnel has close-fitting joints. Both lips and glass move together.
    vec3 displaced=wp;
    #ifdef PIPE
      wave=surge(-wp.z);
      displaced.y+=.045*wave*sin(clock*48.+wp.z);
    #endif
    gl_Position=projectionMatrix*viewMatrix*vec4(displaced,1.);
  }`

// The submerged route keeps its cold lights, but the last metal section and
// anything seen looking back from daylight are not lit by the water shader.
const terminal = `
  float terminalDaylight(float station) {
    return max(smoothstep(795.,814.,station),smoothstep(822.,829.,-cameraPosition.z));
  }
`

const steel = `
  ${industrialHaze}
  ${terminal}
  varying vec3 wp, tint;
  varying vec2 localUV;
  varying float wave;
  ${waves}
  void main(){
    vec3 dir=wp-cameraPosition;
    float d=length(dir);
    float h=smoothstep(-.55,.7,dir.y/max(d,.01));
    vec3 fog=mix(vec3(.036,.054,.076),vec3(.23,.29,.36),h*h);
    vec2 p=wp.xz+wp.y*vec2(.34,-.53);
    #ifdef PIPE
    float sun=sin(p.x*.49+clock*.61+sin(p.y*.82))+sin(p.y*.78-clock*.53+sin(p.x*.87));
    float glow=.5+.5*sin(p.x*.34+p.y*.081+sin(p.x*.45+clock*.27));
    float light=smoothstep(-83.,-53.,wp.y);
    float grain=fract(52.982*fract(dot(floor(p*31.),vec2(.06711,.00583))));
    float rust=sin(p.x*7.+sin(p.y*1.9))*sin(p.x*19.+p.y*.07);
    float shine=.25+.52*light+.16*glow+.07*grain+.043*rust+.08*sun;
    float submergedTint = 1.-terminalDaylight(-wp.z);
    vec3 c=sqrt(tint)*vec3(.32,.43,.58)*shine;
    float marker=smoothstep(.78,.96,tint.b);
    c+=marker*submergedTint*vec3(.47,.68,.77)+smoothstep(.72,.94,tint.r)*vec3(.73,.19,.037);
    c+=vec3(.054,.083,.11)*wave;
    c+=vec3(.018,.04,.055)*glow*light;
    c=mix(c,fog,1.-exp(-d*(.023+.008*glow)));
    float grey=dot(sqrt(tint),vec3(.2126,.7152,.0722));
    float interior=smoothstep(0.,18.,822.+wp.z);
    vec3 dry=vec3(grey*(.42+.04*grain+.027*rust))*vec3(1.,.98,.96)*(1.-.72*interior);
    c=mix(dry,c,submergedTint);
    #else
    // Dry warm grey steel beyond the blue glass. Grime follows each moving
    // object's local surface and the aerial perspective follows world height.
    float grain=fract(52.982*fract(dot(floor(localUV*8.),vec2(.06711,.00583))));
    float stain=sin(localUV.x*2.7+.23*sin(localUV.y*1.55))*sin(localUV.x*7.71);
    float sun=smoothstep(-30.,40.,dir.y);
    float panel=abs(fract(localUV.x/4.)-.5);
    float run=sin(localUV.x*.9+sin(localUV.x*2.12))*.05;
    float sky=.62+.16*sun+.047*stain+.06*grain+run-.082*(1.-smoothstep(.0,.012,panel));
    vec3 c=sqrt(tint)*sky*vec3(.36,.44,.55);
    if(wp.x<0.){
      // A discharge travels along selected pins, occasionally bridging rows.
      float flash=surge(-wp.z);
      float pin=smoothstep(.57,.84,tint.b);
      float branch=wp.y+.6*wp.x;
      float jitter=floor(clock*24.);
      float fork=abs(fract(branch*.15+jitter*.17)-.5)*3.
                +abs(fract(branch*.41-jitter*.11)-.5)*1.25
                +abs(fract(branch*1.17+jitter*.39)-.5)*.51;
      float path=abs(mod(wp.z+fork+5.,10.)-5.);
      float spark=exp(-path*9.)+.36*exp(-path*1.6);
      c+=vec3(.54,.74,1.)*(pin*(.51+flash*3.)+flash*(.26+spark*6.));
    }
    c+=smoothstep(.74,.97,tint.r)*vec3(.73,.19,.037)+smoothstep(.82,.99,tint.b)*vec3(.51,.68,.79);
    float density=pow(max(0.,d-18.)*.00345,1.38)+smoothstep(43.,180.,-dir.y)*1.32;
    c=mix(c,millSky(dir.y/max(d,.01)),1.-exp(-density));
    #endif
    gl_FragColor=vec4(c,1.);
  }`

const glass = `
  varying vec3 wp;
  ${terminal}
  ${waves}
  void main(){
    vec3 eye=wp-cameraPosition;
    float d=length(eye);
    vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
    float rim=1.-abs(dot(n,eye/d));
    float s=-wp.z;
    float pulse=surge(s);
    float u=dot(wp.xy,vec2(1.,.79));
    float v=.58*s+.22*clock;
    float ripple=sin(u*6.+sin(v*4.3)+sin(v*.95+u*3.));
    float band=cos(17.*n.y+.6*sin(3.*u+clock)+.11*ripple+pulse*2.);
    float streak=smoothstep(.93,1.,band)*.059;
    // Reflected strip lights reappear along the curved glass over the void.
    float seam=sin(21.*n.x+.56*sin(v*.43)+.12*ripple);
    streak+=smoothstep(.987,1.,seam)*.035*rim;
    float crest=pulse*(.24+.14*ripple);
    float alpha=(.094+rim*rim*.165+streak+crest)*(1.-smoothstep(17.,64.,d));
    gl_FragColor=vec4(mix(vec3(.09,.135,.18),vec3(.59,.71,.86),streak*9.+pulse*.42),alpha*(1.-terminalDaylight(s)));
  }`

function froth(){
  const data:number[]=[],seeds:number[]=[]
  let seed=1993
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<4200;i++){
    const s=540+rand()*(waterfall.lip-540)
    const {x,y,width}=routeAt(s)
    const r=width*.5-.19, dx=(rand()-.5)*1.78*r
    const extent=Math.sqrt(r*r-dx*dx)
    data.push(x+dx,y+1.7+extent,-s)
    seeds.push(rand(),rand(),extent)
  }
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(data,3))
  geo.setAttribute('seed',new Float32BufferAttribute(seeds,3))
  return geo
}

export function disposalWater(pins:number[]=[]){
  const ages=new Vector2()
  const uniforms={
    clock:{value:0},screen:{value:1},ages:{value:ages},
    sources:{value:new Vector2().fromArray(rails.map(p=>p.s))},
  }
  const casing=new ShaderMaterial({uniforms,vertexColors:true,side:DoubleSide,vertexShader:vertex,fragmentShader:steel})
  const tube=new ShaderMaterial({defines:{PIPE:1},uniforms,vertexColors:true,side:DoubleSide,vertexShader:vertex,fragmentShader:steel})
  const pane=new ShaderMaterial({defines:{PIPE:1},uniforms,vertexColors:true,side:DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
    vertexShader:vertex,fragmentShader:glass})
  const foam=new Points(froth(),new ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:AdditiveBlending,
    vertexShader:`
      attribute vec3 seed;
      uniform float screen;
      varying float opacity;
      ${waves}
      ${terminal}
      void main(){
        float pulse=surge(-position.z);
        vec3 p=position;
        float age=fract(seed.x+clock*(.09+.13*seed.y));
        float drop=1.-age;
        float rising=smoothstep(.57,.71,seed.y);
        p.y-=.036+drop*seed.z*(.12+1.57*rising+1.3*pulse*(1.-rising));
        p.x+=.084*sin(clock+11.*seed.y+p.y);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(screen*(.012+.022*seed.y+.031*pulse)/max(.2,-mv.z),1.,22.);
        opacity=(.31+.46*pulse)*smoothstep(0.,.15,age)*smoothstep(0.,.2,drop)
          *smoothstep(.14,.8,-mv.z)*(1.-smoothstep(7.,23.,-mv.z))*(1.-terminalDaylight(-position.z));
      }`,
    fragmentShader:`
      varying float opacity;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float r=length(p);
        float edge=smoothstep(.21,.41,r)*(1.-smoothstep(.41,.51,r));
        gl_FragColor=vec4(.59,.9,1.,opacity*(edge+.51*(1.-smoothstep(.06,.3,length(p+vec2(.12))))));
      }`,
  }))
  foam.renderOrder=3
  const pinGeometry=new BufferGeometry()
  pinGeometry.setAttribute('position',new Float32BufferAttribute(pins,3))
  const contacts=new Points(pinGeometry,new ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:AdditiveBlending,
    vertexShader:`
      uniform float screen;
      varying float strength;
      ${waves}
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        float d=length(p.xyz);
        strength=(.62+.28*sin(position.x*1.27)+surge(-position.z))*(1.-smoothstep(96.,548.,d));
        gl_PointSize=clamp(screen*.71/max(d,1.),2.1,10.);
      }`,
    fragmentShader:`
      varying float strength;
      void main(){
        vec2 q=gl_PointCoord-.5;
        float r=dot(q,q);
        gl_FragColor=vec4(.71,.84,1.,strength*(exp(-r*96.)+.31*exp(-r*15.)));
      }`,
  }))
  contacts.name='Circuit board | pin lights'
  return {casing,tube,pane,foam,contacts,update(time:number,height:number,reduced:boolean){
    uniforms.clock.value=reduced?0:time
    uniforms.screen.value=height
    rails.forEach((p,i)=>ages.setComponent(i,reduced?4:pulsePhase(time,p).age))
  }}
}
