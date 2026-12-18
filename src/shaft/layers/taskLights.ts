import type { MeshBasicMaterial } from 'three'
import type { Batch, XYZ } from '../batch.ts'
import { cabin } from '../home.ts'
import { workCover, sideBenches, repairShedSite as shed } from '../repairYard.ts'
import { deckHeight, homeZ } from '../starter.ts'
import { dark, drum, iron, steel, wire } from './machinery.ts'

type Pair=readonly [number,number]
type Practical={
  at:readonly [number,number,number]
  aim:Pair
  aperture:Pair
  spread:Pair
  reach:number
  rear?:number
}
export const yardBackWall=homeZ+cabin.back
export const yardWorkLight:Practical={
  at:[workCover.x+.11,2.24,workCover.z+1.23],
  aim:[.08,.09],aperture:[.71,.095],spread:[.79,.56],reach:2.55,
  rear:yardBackWall+.23,
}
// Garage coordinates are local to the baked shed pivot, as are the bench surfaces.
export const garageTaskLights:readonly [Practical,Practical]=[
  {at:[0,2.36,1.37],aim:[0,.12],aperture:[.74,.117],spread:[.61,.39],reach:2.52},
  {at:[-1.42,2.21,sideBenches.press[1]-shed.z-.29],aim:[-.15,-.065],
    aperture:[.113,.42],spread:[.42,.51],reach:2.29},
]

const table=(dims:readonly [number,number,number,number], height:number)=>({
  center:[dims[0]-shed.x,height,dims[1]-shed.z] as XYZ,
  half:[dims[2]/2,dims[3]/2] as Pair,
})
export const garageWorktops=[table(shed.bench,.948),table(sideBenches.press,.928)] as const

export function tableBlocksPractical(lamp:Practical,worktop:typeof garageWorktops[number],x:number,y:number,z:number){
  const [a,h,b]=worktop.center
  if(y>=h)return false
  const v=(lamp.at[1]-h)/(lamp.at[1]-y)
  return Math.abs(lamp.at[0]+(x-lamp.at[0])*v-a)<worktop.half[0] &&
    Math.abs(lamp.at[2]+(z-lamp.at[2])*v-b)<worktop.half[1]
}

function smooth(a:number,b:number,x:number){
  const u=Math.max(0,Math.min(1,(x-a)/(b-a)))
  return u*u*(3-2*u)
}
export function practicalStrength(lamp:Practical,x:number,y:number,z:number){
  const h=lamp.at[1]-y
  if(h<=0 || h>=lamp.reach || z<=(lamp.rear ?? -Infinity))return 0
  const p=(x-lamp.at[0]-h*lamp.aim[0])/(lamp.aperture[0]+h*lamp.spread[0])
  const q=(z-lamp.at[2]-h*lamp.aim[1])/(lamp.aperture[1]+h*lamp.spread[1])
  return (1-smooth(.11,1,Math.hypot(p,q)))*(1-smooth(lamp.reach-.34,lamp.reach,h))
    *smooth(0,.045,h)*(lamp.rear===undefined ? 1 : smooth(lamp.rear,lamp.rear+.20,z))/(1+.22*h*h)
}
export const taskLightGLSL=`
  float practicalCone(vec3 pos,vec3 source,vec2 aim,vec2 aperture,vec2 spread,float reach){
    float h=max(0.,source.y-pos.y);
    vec2 offset=(pos.xz-source.xz-aim*h)/(aperture+spread*h);
    return (1.-smoothstep(.11,1.,length(offset)))*(1.-smoothstep(reach-.34,reach,h))
      *smoothstep(0.,.045,h)/(1.+.22*h*h);
  }
  float worktopShade(vec3 p,vec3 source,vec3 tableAt,vec2 span){
    if(p.y>=tableAt.y)return 1.;
    float t=(source.y-tableAt.y)/max(.001,source.y-p.y);
    vec2 hit=abs(mix(source.xz,p.xz,t)-tableAt.xz)-span;
    float edge=max(hit.x,hit.y);
    return mix(.07,1.,smoothstep(-.037,.048,edge));
  }
  float practicalFace(vec3 f,vec3 ray){
    vec3 n=cross(dFdx(f),dFdy(f));
    return .43+.57*max(0.,dot(n*inversesqrt(max(1.e-14,dot(n,n))),normalize(ray)));
  }
`
const gl=(n:number)=>n.toFixed(5)
export const lightVector=(a:readonly number[])=>'vec'+a.length+'('+a.map(gl).join(',')+')'
export function taskConeAt(lamp:Practical,p:string){
  return `practicalCone(${p},${lightVector(lamp.at)},${lightVector(lamp.aim)},${lightVector(lamp.aperture)},${lightVector(lamp.spread)},${gl(lamp.reach)})`
}

export function yardTaskFinish(base:MeshBasicMaterial){
  const finish=base.clone()
  finish.customProgramCacheKey=()=>base.customProgramCacheKey()+'-workyard-cone'
  finish.onBeforeCompile=(shader,renderer)=>{
    base.onBeforeCompile(shader,renderer)
    shader.fragmentShader='uniform float homeLight;\n'+taskLightGLSL+shader.fragmentShader
    shader.fragmentShader=shader.fragmentShader.replace(
      'gl_FragColor.rgb = floor(gl_FragColor.rgb * uPsxLevels',
      `if(homeLight>.003){
        vec3 local=vShaft-vec3(0.,${gl(deckHeight)},0.);
        float beam=${taskConeAt(yardWorkLight,'local')}*smoothstep(${gl(yardWorkLight.rear!)},${gl(yardWorkLight.rear!+.20)},local.z);
        beam*=homeLight*(1.-smoothstep(13.,47.,length(vShaft-cameraPosition)));
        beam*=practicalFace(vShaft,${lightVector(yardWorkLight.at)}-local);
        gl_FragColor.rgb+=beam*(vec3(.97,.66,.29)*gl_FragColor.rgb+vec3(.25,.124,.027));
       }
       gl_FragColor.rgb = floor(gl_FragColor.rgb * uPsxLevels`,
    )
  }
  return finish
}

const paint=0x6a6d55,steelEdge=0xa79d7c,oxide=0x987048
// One substantial sealed reflector, with gasket, diffusing ribs and a protective grid.
export function practicalHousing(m:Batch,lens:Batch,site:Practical,length:number,depth:number,rotate=false){
  const [x,y,z]=site.at
  const p=(u:number,h:number,v:number):XYZ=>rotate ? [x+v,y+h,z-u] : [x+u,y+h,z+v]
  const box=(batch:Batch,u:number,h:number,v:number,w:number,t:number,d:number,tint:number)=>{
    batch.box(...p(u,h,v),rotate?d:w,t,rotate?w:d,tint)
  }
  box(m,0,.117,0,length,.124,depth,paint)
  box(m,0,.177,0,length-.054,.035,depth-.070,iron)
  for(const s of [-1,1]){
    box(m,0,.021,s*(depth*.5-.021),length+.028,.098,.048,iron)
    box(m,0,.065,s*(depth*.5-.011),length+.031,.021,.036,steelEdge)
    box(m,s*(length*.5-.02),.043,0,.054,.107,depth-.047,0x535748)
    box(m,s*(length*.5-.077),.031,0,.039,.037,depth-.046,dark)
    for(const t of [-1,1]){
      const [u,h,v]=p(s*(length*.5-.044),.103,t*(depth*.5-.056))
      drum(m,1,u,h,v,.011,.014,steel,oxide)
    }
  }
  // Diffusing glass sits inside the seal rather than painting the whole case white.
  const a=depth*.323,b=length*.424
  lens.quad(p(-b,0,-a),p(b,0,-a),p(b,0,a),p(-b,0,a),0xffdca2)
  lens.quad(p(-b,.014,-a-.012),p(-b,0,-a),p(b,0,-a),p(b,.014,-a-.012),0xc9a06b)
  lens.quad(p(b,.014,a+.012),p(b,0,a),p(-b,0,a),p(-b,.014,a+.012),0xc7a472)
  for(let i=0;i<7;i++){
    const u=(i-3)*(length*.119)
    m.beam(p(u,-.005,-depth*.47),p(u,-.005,depth*.47),.006,i%3 ? 0x7d7a64 : steel)
  }
  const [u,h,v]=p(length*.5+.026,.101,0)
  drum(m,rotate?2:0,u,h,v,.031,.072,dark,steel)
  wire(m,[p(length*.5,.10,0),p(length*.5+.12,.105,0),p(length*.5+.18,.163,0)],.010,dark)
}
