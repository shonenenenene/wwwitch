import { BufferGeometry, DynamicDrawUsage, Float32BufferAttribute, Mesh, type Material } from 'three'
import type { Batch, XYZ } from '../batch.ts'
import { cabin } from '../home.ts'
import { homeX, homeZ, spineZ, deckHeight } from '../starter.ts'
import { pivotPoint, repairShedSite, shedFront, yardTree } from '../repairYard.ts'
import { breeze, hangingLine } from '../yardLife.ts'

// Питание от фермы моста к гаражу и оттуда на мачту вагончика.
export function yardWind(metal:Batch,wireMaterial:Material,foliage:Material,canvas:Material) {
  const shop=repairShedSite
  const [x,z]=pivotPoint(shop,shop.x+1.93,shedFront+.12)
  const mast:XYZ=[x,4.45,z]
  const aerial:XYZ=[homeX+cabin.half-.32,4.49,homeZ+.81]
  const feed:XYZ=[homeX-4.18,5.55-deckHeight,spineZ+5.01]
  metal.box(x,3.737,z,.092,1.53,.092,0x535348)
  for(const [u,v,w] of [mast,aerial,feed])metal.box(u,v,w,.132,.102,.124,0x958365)
  const spans:[XYZ,XYZ,number][]=[
    [feed,mast,.87],[[feed[0],feed[1]-.23,feed[2]],[x,4.22,z],1.18],
    [mast,aerial,.71],
  ]
  const count=26
  const vertices:number[]=[], indices:number[]=[], colors:number[]=[]
  const nodes=spans.map(([a,b,sag])=>{
    const dx=b[0]-a[0],dz=b[2]-a[2]
    const scale=.021/Math.hypot(dx,dz)
    const ring=[[0,.021,0],[-dz*scale,0,dx*scale],[0,-.021,0],[dz*scale,0,-dx*scale]]
    const first=vertices.length/3
    for(let i=0;i<=count;i++) {
      const p=hangingLine(a,b,sag,i/count,0)
      for(let j=0;j<4;j++) {
        const k=first+i*4+j,n=first+i*4+(j+1)%4
        vertices.push(p[0]+ring[j][0],p[1]+ring[j][1],p[2]+ring[j][2])
        colors.push(.03,.036,.034)
        if(i)indices.push(k-4,n-4,k,k,n-4,n)
      }
    }
    return {first,a,b,sag,ring}
  })
  const geometry=new BufferGeometry()
  const position=new Float32BufferAttribute(vertices,3).setUsage(DynamicDrawUsage)
  geometry.setAttribute('position',position)
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  geometry.setIndex(indices)
  const wires=new Mesh(geometry,wireMaterial)
  const gust={value:0},clock={value:0}
  const grade=foliage.onBeforeCompile
  foliage.customProgramCacheKey=()=> 'ps1-yard-leaves'
  foliage.onBeforeCompile=(shader,renderer)=>{
    grade(shader,renderer)
    Object.assign(shader.uniforms,{gust,windTime:clock})
    // Срезы, проволока и внутренние грани кроны оставлены однотонными.
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',
      `#include <uv_vertex>
       if (uv.x<=0. || uv.x>=1.) vMapUv=vec2(.92,.12);`)
    // Порывы ветра шевелят хвою, ствол и открытые корни неподвижны.
    shader.vertexShader='uniform float gust,windTime;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       float needles = step(color.r+.002,color.g)*smoothstep(1.25,2.47,position.y)*.57;
       float phase=windTime*2.7-position.x*1.6+position.z*1.32;
       float flutter=sin(phase*2.38+position.y*4.3);
       transformed.x+=needles*gust*(.069+.043*sin(phase)+.013*flutter);
       transformed.y+=needles*gust*(.025*cos(phase)+.016*flutter);
       transformed.z+=needles*gust*.044*cos(phase*.72);`)
  }

  // Координаты до переноса тележки. Кромки у люверсов и узел на боковине закреплены.
  const canvasGrade=canvas.onBeforeCompile
  canvas.customProgramCacheKey=()=> 'ps1-tree-tarp'
  canvas.onBeforeCompile=(shader,renderer)=>{
    canvasGrade(shader,renderer)
    Object.assign(shader.uniforms,{gust,windTime:clock})
    shader.vertexShader='uniform float gust,windTime;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       vec3 p=position-vec3(${yardTree.x},0.,${yardTree.z});
       float wave=sin(3.2*windTime+5.*p.z-4.1*p.y);
       float ripple=sin(6.7*windTime-9.*p.z+3.1*p.x);
       float roof=smoothstep(-1.24,-.8,p.x)*(1.-smoothstep(-.57,-.11,p.x))
                  *(1.-smoothstep(.15,.55,abs(p.z)));
       float flap=(1.-smoothstep(-1.15,-1.,p.x))*(1.-smoothstep(2.4,3.24,p.y))*smoothstep(-.56,-.27,p.z)
                  *(1.-smoothstep(.06,.258,p.z));
       transformed.y+=gust*(roof*(.06+.053*wave+.022*ripple)+.04*flap*ripple);
       transformed.x-=gust*flap*(.064+.069*wave+.041*ripple);
       transformed.z+=gust*flap*.038*wave;`)
  }

  const point:XYZ=[0,0,0]
  return {wires,update(t:number,reduced:boolean) {
    const power=reduced ? 0 : breeze(t)
    if(reduced && gust.value===0)return
    gust.value=power
    clock.value=t
    for(const {a,b,sag,first,ring} of nodes) {
      const sway=power*(.81*Math.sin(t*1.81+sag*5)+.19*Math.sin(t*3.1))
      for(let i=1;i<count;i++){
        const [u,v,w]=hangingLine(a,b,sag,i/count,sway,point)
        for(let j=0;j<4;j++){
          const [dx,dy,dz]=ring[j]
          position.setXYZ(first+i*4+j,u+dx,v+dy,w+dz)
        }
      }
    }
    position.needsUpdate=true
  }}
}
