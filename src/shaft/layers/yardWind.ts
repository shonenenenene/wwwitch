import { BufferGeometry, DynamicDrawUsage, Float32BufferAttribute, Mesh, Vector3, type Material } from 'three'
import type { Batch, XYZ } from '../batch.ts'
import { cabin } from '../home.ts'
import { homeX, homeZ, spineZ, deckHeight } from '../starter.ts'
import { pivotPoint, repairShedSite, shedFront, yardProps, yardTree, type Pivot } from '../repairYard.ts'
import { towerFeeds } from './transmissionTower.ts'
import { breeze, hangingLine } from '../yardLife.ts'
import { treeLead } from './treeLead.ts'

// Щит стоит под брезентом. Стойка висит на его боковых кронштейнах,
// провод огибает кромку тента снаружи и заканчивается во вводе на боковине.
function cabinetPole(m:Batch):XYZ {
  const [x,z,,d]=yardProps.cabinet
  const side=z-d/2, front=side-.31, u=x+.12
  const tip:XYZ=[u,4.24,front]
  const iron=0x53594e, dark=0x252928
  m.box(x,2.77,front,.088,2.96,.088,iron)
  for(const y of [1.43,2.07]) {
    m.box(x,y,side-.014,.203,.151,.044,iron)
    m.box(x,y,side-.17,.073,.075,.32,iron)
    m.box(x,y,front,.132,.122,.128,0x89715c)
  }
  m.box(x+.07,3.98,front,.33,.06,.085,iron)
  for(const y of [4.06,4.14,4.22])m.box(u,y,front,.115,.044,.115,0x948971)
  m.box(...tip,.111,.075,.103,dark)
  const elbow:XYZ=[u,1.64,front]
  m.beam(tip,elbow,.032,dark)
  for(const y of [1.93,2.79,3.68])m.box(x+.067,y,front,.198,.046,.09,0x886b50)
  m.box(...elbow,.081,.081,.081,iron)
  m.beam(elbow,[u,1.64,side],.032,dark)
  m.box(u,1.64,side-.042,.128,.139,.118,iron)
  return tip
}

// Перевод из мировых высот арки и ЛЭП в локальные координаты островка.
const local=([x,y,z]:XYZ):XYZ=>[x,y-deckHeight,z]

function gantry(m:Batch,x:number) {
  const head=local([x,7.23,spineZ+4.41])
  const feed=local([x,5.55,spineZ+5.01])
  const edge=spineZ+5.14
  m.box(x,6.6-deckHeight,head[2],.54,.12,.58,0x53594e)
  m.box(x,6.92-deckHeight,head[2],.131,.67,.131,0x393e3a)
  for(let i=0;i<4;i++)m.box(x,6.77+i*.12-deckHeight,head[2],.321,.061,.32,0x939077)
  m.box(...head,.24,.14,.21,0x353c35)
  m.beam(head,[x,head[1]-.31,edge],.05,0x202826)
  m.beam([x,head[1]-.31,edge],[x,feed[1],edge],.05,0x202826)
  m.box(x,feed[1]-.07,feed[2]+.051,.34,.47,.246,0x444b42)
  return {head,feed}
}

// ЛЭП приходит на арку. Слева остаётся линия в гараж и на вагончик, справа спуск к щиту.
export function yardWind(metal:Batch,wireMaterial:Material,foliage:Material,canvas:Material) {
  const shop=repairShedSite
  const [x,z]=pivotPoint(shop,shop.x+1.93,shedFront+.12)
  const mast:XYZ=[x,4.45,z]
  const aerial:XYZ=[homeX+cabin.half-.32,4.49,homeZ+.81]
  const {head,feed}=gantry(metal,homeX-4.18)
  const right=gantry(metal,homeX+4.43)
  const pole=cabinetPole(metal)
  const lead=treeLead(pole,wireMaterial)
  metal.box(x,3.737,z,.092,1.53,.092,0x535348)
  for(const [u,v,w] of [mast,aerial,feed])metal.box(u,v,w,.132,.102,.124,0x958365)
  const spans:[XYZ,XYZ,number,number?][]=[
    [feed,mast,.87],[[feed[0],feed[1]-.23,feed[2]],[x,4.22,z],1.18],
    [mast,aerial,.71],
    [local(towerFeeds[0]),head,2.14,.061],
    [local(towerFeeds[1]),right.head,2.31,.061],
    [right.feed,pole,.75,.029],
  ]
  const count=26
  const vertices:number[]=[], indices:number[]=[], colors:number[]=[]
  const nodes=spans.map(([a,b,sag,radius=.021])=>{
    const dx=b[0]-a[0],dz=b[2]-a[2]
    const scale=radius/Math.hypot(dx,dz)
    const ring=[[0,radius,0],[-dz*scale,0,dx*scale],[0,-radius,0],[dz*scale,0,-dx*scale]]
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
  wires.add(lead.mesh)
  const gust={value:0},clock={value:0}
  const foliageJet={value:new Vector3()},tarpJet={value:new Vector3()}
  const grade=foliage.onBeforeCompile
  foliage.customProgramCacheKey=()=> 'ps1-yard-leaves'
  foliage.onBeforeCompile=(shader,renderer)=>{
    grade(shader,renderer)
    Object.assign(shader.uniforms,{gust,windTime:clock,foliageJet})
    // Срезы, проволока и внутренние грани кроны оставлены однотонными.
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',
      `#include <uv_vertex>
       if (uv.x<=0. || uv.x>=1.) vMapUv=vec2(.92,.12);`)
    // Порывы ветра шевелят хвою, ствол и открытые корни неподвижны.
    shader.vertexShader='uniform float gust,windTime;\nuniform vec3 foliageJet;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       float needles = step(color.r+.002,color.g)*smoothstep(1.25,2.47,position.y)*.455;
       float phase=windTime*2.7-position.x*1.6+position.z*1.32;
       float flutter=sin(phase*2.38+position.y*4.3);
       transformed.x+=needles*gust*(.069+.043*sin(phase)+.013*flutter);
       transformed.y+=needles*gust*(.025*cos(phase)+.016*flutter);
       transformed.z+=needles*gust*.044*cos(phase*.72);
       float jetWeight=needles*(.34+.08*sin(windTime*17.-position.y*12.+position.x*5.));
       transformed+=foliageJet*jetWeight;
       transformed.y+=length(foliageJet)*needles*.031*flutter;`)
  }

  // Координаты относительно рамы. На перегибе и у двух завязок ткань неподвижна.
  const canvasGrade=canvas.onBeforeCompile
  canvas.customProgramCacheKey=()=> 'ps1-tree-tarp'
  canvas.onBeforeCompile=(shader,renderer)=>{
    canvasGrade(shader,renderer)
    Object.assign(shader.uniforms,{gust,windTime:clock,tarpJet})
    shader.vertexShader='uniform float gust,windTime;\nuniform vec3 tarpJet;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       vec3 p=position-vec3(${yardTree.x},0.,${yardTree.z});
       float wave=sin(3.2*windTime+5.*p.z+3.7*p.y);
       float ripple=sin(6.7*windTime-9.*p.z+5.1*p.y);
       float roof=smoothstep(-1.28,-.85,p.x)*(1.-smoothstep(.18,.62,abs(p.z)));
       float flap=(1.-smoothstep(-1.33,-1.29,p.x))*(1.-smoothstep(.42,3.25,p.y));
       float rear=(1.-smoothstep(-.734,-.68,p.z))*smoothstep(-1.35,-1.12,p.x)
                  *(1.-smoothstep(2.07,3.24,p.y));
       float fold=sin(3.2*windTime+6.*p.x+4.*p.y);
       float billow=.15+.105*wave+.043*ripple;
       transformed.x-=gust*flap*billow;
       transformed.y+=gust*(roof*(.054+.042*wave+.017*ripple)+flap*(.23*billow+.018*ripple)+rear*.027*fold);
       transformed.z+=gust*(flap*(.058*wave+.021*ripple)-rear*(.091+.067*fold+.022*ripple));
       float pressure=length(tarpJet),gustFold=sin(windTime*10.6-p.y*8.6+p.z*6.4);
       transformed+=tarpJet*(flap*.24+rear*.17+roof*.085)*(.80+.2*gustFold);
       transformed.y+=pressure*(flap*.095+rear*.07+roof*.05)*(.78+.22*ripple);`)
  }

  const point:XYZ=[0,0,0]
  return {wires,gridSpans:spans,update(t:number,reduced:boolean,cart?:Pivot,jet?:{foliage:Vector3;tarp:Vector3}) {
    if(jet&&!reduced){foliageJet.value.copy(jet.foliage);tarpJet.value.copy(jet.tarp)}
    else{foliageJet.value.set(0,0,0);tarpJet.value.set(0,0,0)}
    const power=reduced ? 0 : breeze(t)
    const payout=lead.update(cart,power*Math.sin(t*1.81))
    if(reduced && gust.value===0)return payout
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
    return payout
  }}
}
