import { DoubleSide, ShaderMaterial } from 'three'
import type { Kit } from '../architecture'
import { Batch, type XYZ } from '../batch.ts'
import { exit, routeAt, stairTop, waterfall } from '../route.ts'
import { noise } from '../waterShaders.ts'

const half=21,top=24,bottom=-55
const mouth=waterfall.lip+.4,axis=routeAt(waterfall.lip).y+1.7
const lintel=-26
const porcelain=0xa9c7bd

// A sealed tank around the outfall, with just the bore and one stair portal.
export function plungePool(m:Batch){
  const plane=(l:number,r:number,b:number,t:number,s:number)=>
    m.quad([l,b,-s],[r,b,-s],[r,t,-s],[l,t,-s],porcelain)
  const opening=routeAt(exit).width*.5+.19
  for(const side of [-1,1]){
    const x=side*half
    m.quad([x,bottom,-mouth],[x,top,-mouth],[x,top,-exit],[x,bottom,-exit],porcelain)
    plane(side*opening,x,bottom,top,exit)
    const edge=(s:number,h:number):XYZ=>[side*(routeAt(s).width*.5+.19),h,-s]
    m.quad(edge(exit,-44),edge(exit,lintel),edge(stairTop,lintel),edge(stairTop,-44),porcelain)
    plane(side*10,x,bottom,top,mouth)
  }
  for(const h of [top,bottom])m.quad([-half,h,-mouth],[half,h,-mouth],[half,h,-exit],[-half,h,-exit],porcelain)
  plane(-opening,opening,lintel,top,exit)
  plane(-opening,opening,bottom,routeAt(exit).y-.1,exit)
  const end=routeAt(stairTop).width*.5+.19
  m.quad([-opening,lintel,-exit],[opening,lintel,-exit],[end,lintel,-stairTop],[-end,lintel,-stairTop],porcelain)
  plane(-10,10,axis+10,top,mouth)
  plane(-10,10,bottom,axis-10,mouth)
  const rim=(a:number,outer:boolean):XYZ=>{
    const x=Math.cos(a),y=Math.sin(a),r=outer?10/Math.max(Math.abs(x),Math.abs(y)):8.08
    return [r*x,axis+r*y,-mouth]
  }
  for(let i=0;i<64;i++){
    const a=i*Math.PI/32,b=(i+1)*Math.PI/32
    m.quad(rim(a,false),rim(b,false),rim(b,true),rim(a,true),porcelain)
  }
}

// Outer casing and buttresses visible when looking back from the promenade.
// Keep the tiled return clear all the way to the top step.
export function poolPortal({stone,metal}:Pick<Kit,'stone'|'metal'>){
  const edge=routeAt(stairTop).width*.5+.2
  const jamb=0x586361,cap=0x808983
  for(const side of [-1,1]){
    stone.box(side*(half+.68),-15,-(exit+mouth)/2,1.3,80,exit-mouth+2,jamb)
    stone.box(side*(half+edge+1)/2,-15,-(exit+.86),half-edge+1,80,1.64,cap)
    stone.box(side*(edge+1.85),-35.6,-(stairTop+exit)/2-.26,3.68,26,stairTop-exit+.29,jamb)
    stone.box(side*(edge+1.1),-33.6,-stairTop,2.2,19,1.62,cap)
    metal.box(side*(edge+.24),-30,-stairTop-.84,.22,8,.16,0x344142)
    for(let j=0;j<4;j++){
      metal.box(side*(edge+1.08),-27-j*1.74,-stairTop-.85,.82,.095,.14,0xb98b51)
      stone.box(side*(edge+2+j*4),-14,-exit-1.83,1.4,79,1.03,jamb)
    }
  }
  stone.box(0,(top+lintel)/2+.55,-exit-.9,edge*2,top-lintel+1,1.76,cap)
  stone.box(0,lintel+1.26,-(stairTop+exit)/2-.49,2*edge+8,2.48,stairTop-exit+.72,cap)
  metal.box(0,lintel+.23,-stairTop-.9,2*edge+4,.34,.14,0x344142)
  stone.box(0,top+.79,-(exit+mouth)/2,2*half+3,1.5,exit-mouth+3,jamb)
}

// The same glaze covers the shafts, underwater landing and individual risers.
// All joints and streaks are anchored in metres, independent of the mesh UVs.
export function poolTileMaterial(seconds:{value:number}){
  return new ShaderMaterial({
    side:DoubleSide,uniforms:{seconds},
    vertexShader:`
      varying vec3 wp;
      void main(){
        wp=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
    fragmentShader:`
      ${noise}
      varying vec3 wp;
      void main(){
        vec3 d=wp-cameraPosition;
        float dist=length(d);
        vec3 N=normalize(cross(dFdx(wp),dFdy(wp)));
        vec3 normal=abs(N);
        float s=-wp.z;
        float h=wp.y;
        bool stair=s>884.01;
        bool floorFace=normal.y>.67;
        bool side=normal.x>.67;
        vec2 tile=floorFace?wp.xz:vec2(side?s:wp.x,h);
        float size=stair?.25:.46;
        vec2 p=tile/size;
        vec2 id=floor(p),e=fract(p)-.5;
        vec2 aa=max(fwidth(p),vec2(.0001));
        vec2 edge=.5-abs(e);
        vec2 joint=1.-smoothstep(.015-aa*.45,.015+aa*.45,edge);
        float grout=max(joint.x,joint.y)*(1.-smoothstep(.28,1.3,max(aa.x,aa.y)));
        float variation=hash(id);
        vec2 bend=sign(e)*(1.-smoothstep(vec2(.015),vec2(.069),edge));
        float wear=.79+.16*variation+.055*n(tile*3.);
        float band=abs(h+37.97);
        wear*=1.-.26*exp(-band*1.34)*n(tile*2.);
        vec3 ceramic=vec3(.038,.37,.30);
        if((stair && floorFace) || (side && h< -31.9 && h> -32.6))ceramic=vec3(.24,.56,.48);
        if(stair && !side && !floorFace)ceramic=vec3(.018,.185,.159);
        float stripe=side?abs(mod(s-826.,14.)-7.):min(abs(abs(wp.x)-6.1),abs(abs(wp.x)-17.7));
        float vertical=max(0.,abs(h+13.)-29.);
        float lamp=length(vec2(stripe,vertical));
        float stairLight=length(vec2(abs(mod(s-883.,4.)-2.),h+28.62));
        if(stair)lamp=stairLight;
        float cone=exp(-lamp*.41);
        float haze=.7+.32*smoothstep(-46.,-18.,h)+.16*n(tile*.088);
        vec3 c=ceramic*wear*haze*(.75+cone*1.36);
        if(floorFace){
          c*=h>0.?.41:.86;
          if(stair)c+=vec3(.13,.11,.078)*smoothstep(887.,900.,s);
        }
        float seam=(bend.x+bend.y)*.059;
        vec3 reflected=reflect(normalize(d),N);
        float streak=pow(max(0.,cos((side?reflected.z:reflected.x)*13.+variation*.12+seam)),24.);
        c+=vec3(.27,.88,.78)*(.16*streak+.12)*cone;
        c+=vec3(.32,.54,.49)*seam;
        c=mix(c,vec3(.009,.035,.031),grout*.86);
        if(!floorFace){
          float core=stair?(1.-smoothstep(.077,.14,abs(h+28.62)))*(1.-smoothstep(1.48,1.57,abs(mod(s-883.,4.)-2.))):
            (1.-smoothstep(.071,.145,stripe))*(1.-smoothstep(.01,.16,vertical));
          c+=vec3(.58,1.,.93)*(.53*exp(-lamp*1.5)+core*.97);
        }
        float below=1.-smoothstep(-40.,-35.,h);
        float ripples=n(tile*.85+vec2(seconds*.38,sin(tile.x+seconds)))+n(tile*1.12-seconds*.44);
        c+=vec3(.04,.24,.19)*exp(-abs(ripples-1.2)*14.)*exp(-band*.11);
        float under=max(below,1.-smoothstep(-39.,-37.,cameraPosition.y));
        c=mix(c,c*vec3(.59,.88,.99),under);
        float fog=1.-exp(-dist*(.008+.025*under));
        c=mix(c,mix(vec3(.031,.148,.153),vec3(.009,.12,.134),under),fog);
        if(stair)c=mix(c,vec3(.66,.74,.7),.55*smoothstep(896.,902.,s));
        gl_FragColor=vec4(palette(c),1.);
      }`,
  })
}
