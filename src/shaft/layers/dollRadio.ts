import { Group, MeshBasicMaterial, type Material } from 'three'
import { Batch, type XYZ } from '../batch.ts'
import { dollRadioSite } from '../serviceWalk.ts'

export function buildDollRadio(finish?:Material){
  const root=new Group()
  root.name='Doll’s portable radio'
  // Local origin is the centre of the loudspeaker grille, shared with the audio emitter.
  const {x,y,z,yaw}=dollRadioSite
  root.position.set(x,y,z);root.rotation.y=yaw
  const mesh=new Batch()
  const b=(x:number,y:number,z:number,w:number,h:number,d:number,tint:number)=>mesh.box(x,y,z,w,h,d,tint)
  const bakelite=0x5d4334, edge=0x78604a, face=0xb5aa8b
  const zinc=0x888a7c, shadow=0x302a22, grill=0x74715a, dark=0x25231d
  // A cut-down packing crate behind the feet, not another full-size piece of furniture.
  b(.12,-.36,-.143,.515,.374,.343,0x535744)
  b(.12,-.153,-.143,.528,.043,.35,0x6a6952)
  b(.12,-.523,-.143,.524,.043,.348,0x424739)
  for(const leg of [-.088,.328]){
    b(leg,-.337,.028,.052,.365,.021,0x505242)
    for(const h of [-.195,-.48])b(leg,h,.045,.02,.02,.009,zinc)
  }
  for(const h of [-.418,-.287]){
    b(.12,h,.031,.408,.011,.008,0x3c4033)
    b(.14,h-.011,.036,.371,.008,.005,0x616052)
  }
  for(const x of [-.05,.29])for(const z of [-.075,-.255])
    b(x,-.119,z,.043,.028,.041,shadow)

  function octagon(cx:number,cy:number,front:number,w:number,h:number,corner:number):XYZ[]{
    const l=cx-w/2,r=cx+w/2,t=cy+h/2,d=cy-h/2
    return [[l+corner,d,front],[r-corner,d,front],[r,d+corner,front],[r,t-corner,front],
      [r-corner,t,front],[l+corner,t,front],[l,t-corner,front],[l,d+corner,front]]
  }
  function shell(front:XYZ[],back:XYZ[],tints:number[]){
    const uv=(p:XYZ):[XYZ,number,number]=>[p,0,0]
    mesh.patchPolygon(front.map(uv),[0,0,1,1],tints[0])
    mesh.patchPolygon(back.map(uv).reverse(),[0,0,1,1],tints[1]??tints[0])
    for(let i=0;i<front.length;i++){
      const n=(i+1)%front.length
      mesh.quad(front[i],back[i],back[n],front[n],tints[2+i%tints.length]??tints[1]??tints[0])
    }
  }
  // Bakelite shell, beveled face and narrow dial scale with a mechanical red pointer.
  shell(octagon(.10,.024,-.024,.444,.268,.025),octagon(.10,.024,-.276,.417,.25,.027),
    [bakelite,shadow,0x473327,0x594033,0x674b3b,edge])
  shell(octagon(.10,.023,-.01,.421,.242,.019),octagon(.10,.023,-.025,.437,.252,.023),
    [face,shadow,edge,0xc0ad83])
  b(.108,.105,-.002,.363,.041,.013,shadow)
  b(.108,.106,.007,.348,.03,.008,0xc4b996)
  b(.108,.095,.013,.344,.004,.004,0x706653)
  for(let i=0;i<24;i++){
    const start=-.048+i*.0135
    b(start,.11+(i%4===0?.0025:0),.014,.003,i%4===0?.015:.009,.003,0x514b3c)
  }
  b(.162,.11,.016,.005,.028,.004,0xb34632)
  // Recessed fabric grille mounted in an aged alloy frame.
  b(0,0,.001,.197,.133,.008,edge)
  b(0,0,.007,.18,.117,.006,dark)
  for(let i=0;i<7;i++){
    const h=-.046+i*.0153
    b(0,h,.013,.167,.008,.003,i%2?grill:0x858069)
    for(let j=0;j<9;j++)
      b(-.075+j*.019,h,.015,.003,.009,.002,(i+j*3)%5===0?0xb5a889:0x5e5c4d)
  }
  function dial(x:number,y:number,r:number){
    const circle=(r:number,z:number):XYZ[]=>Array.from({length:12},(_,i)=>{
      const a=i*Math.PI/6;return [x+r*Math.cos(a),y+r*Math.sin(a),z]
    })
    shell(circle(r,.022),circle(r*1.12,.011),[zinc,dark,shadow,edge,0x554f3d])
    shell(circle(r*.78,.041),circle(r*.97,.022),[shadow,dark,zinc,0x706857])
    const a=1.1+x*2
    mesh.beam([x,y,.042],[x+Math.cos(a)*r*.60,y+Math.sin(a)*r*.60,.042],.0025,0xc9bd9c)
  }
  dial(.151,-.025,.035);dial(.282,-.016,.046)
  b(.225,.053,.006,.02,.008,.013,0x87543c)
  for(const h of [-.189,-.212,-.236])b(.07,.159,h,.265,.004,.009,shadow)
  // Folding carry handle and short collapsed antenna, separated from the dial.
  for(const x of [-.025,.221]){
    b(x,.163,-.15,.048,.019,.045,zinc)
    mesh.beam([x,.169,-.15],[x+(.085-x)*.12,.214,-.18],.011,shadow)
  }
  mesh.beam([-.011,.214,-.18],[.205,.214,-.18],.013,bakelite)
  b(.286,.165,-.225,.037,.023,.041,zinc)
  mesh.beam([.287,.174,-.225],[.376,.336,-.249],.009,0x8c8b7c)
  mesh.beam([.376,.336,-.249],[.468,.485,-.265],.0045,0xb5b29f)
  b(.468,.485,-.265,.015,.016,.014,zinc)
  // Sparse edge chips follow the face edges; no decal texture or extra draw.
  for(let i=0;i<12;i++){
    const top=i%5<3,x=(i*41%189)*.002+.0-.098
    b(x,top?.138:-.092,-.008,.008+(i%3)*.003,.003,.002,i%3===0?0x9e8d70:0x68513e)
  }

  mesh.attach(root,finish??new MeshBasicMaterial({vertexColors:true,toneMapped:false}))
  return root
}
