import { BufferGeometry, Float32BufferAttribute, Mesh, ShaderMaterial } from 'three'
import type { XYZ } from '../batch.ts'
import { apron, apronX, apronZ, descent, descentPoint, dollSite, panelSite, servicePoint, stairYaw } from '../serviceWalk.ts'
import { deckHeight } from '../starter.ts'
import { towerYaw } from './transmissionTower.ts'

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
      wisp(at,3.08+.68*Math.sin(seed*1.6)-tower*.19,.68+.15*Math.cos(seed)+tower*.08,tower)
    }
  }
  for(let i=0;i<5;i++){
    const up=.32+i*.64, y=descent.bottom+up/descent.run*(deckHeight-descent.bottom)
    wisp(descentPoint(up,y+.39+.075*i,.16*Math.sin(i*2.7)),1.28+.17*Math.sin(i),.48+i*.025,2)
  }
  geo.setAttribute('position',new Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new Float32BufferAttribute(uvs,2))
  geo.setAttribute('shape',new Float32BufferAttribute(shapes,4));geo.setIndex(index)
  geo.computeBoundingSphere();if(geo.boundingSphere)geo.boundingSphere.radius+=4.4
  const clock={value:0}
  const mesh=new Mesh(geo,new ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock},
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
      float head=1.-smoothstep(.86,1.58,y);
      float clarityDoll=mix(.22,1.,smoothstep(.64,2.1,distance(world.xz,${vec2(dollSite.x,dollSite.z)})));
      float clarityPanel=mix(.54,1.,smoothstep(.55,1.7,distance(world.xz,${vec2(panelSite.x,panelSite.z)})));
      float limits=density*edge*smoothstep(.02,.23,y)*head*min(clarityDoll,clarityPanel);
      if(limits<.006) discard;
      vec2 drift=p*vec2(2.1,1.62)+vec2(seed,seed*.67)-clock*vec2(.081,.012);
      float n=noise(drift), detail=noise(drift*2.61+vec2(clock*.055,clock*.024));
      float cloud=.74*n+.26*detail;
      vec2 contour=vec2(p.x,p.y+.35*(n-.5)+.16*(detail-.5));
      float fringe=1.-smoothstep(.08,1.0,dot(contour,contour));
      float opacity=fringe*limits*(.11+.48*smoothstep(.24,.76,cloud));
      gl_FragColor=vec4(mix(vec3(.32,.40,.39),vec3(.39,.48,.45),cloud),opacity);
      #include <colorspace_fragment>
    }`,
  }))
  mesh.name='Under-pylon ground mist';mesh.renderOrder=2
  return {mesh,update(time:number,reduced:boolean){clock.value=reduced?0:time}}
}
