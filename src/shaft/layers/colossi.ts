import type { Batch, XYZ } from '../batch.ts'

type Section=[x:number,y:number,z:number,width:number,depth:number]
type Transform=(x:number,y:number,z:number)=>XYZ
const turn=2*Math.PI
const tone=(value:number)=>Math.round(Math.max(8,Math.min(244,value)))*0x10101

// Carve the face in horizontal rings. Relief and baked ambient occlusion share
// the same eye sockets and lip line so they read even through the glass.
function face(m:Batch,at:Transform,detail:number){
  const bump=(u:number,v:number)=>Math.exp(-u*u-v*v)
  function vertex(i:number,j:number):[XYZ,number]{
    const a=turn*i/detail,h=2*j/detail-1,front=Math.cos(a)
    const radius=Math.sqrt(1-h*h)
    const x=Math.sin(a)*radius*(h<0?1+.24*h:1),u=Math.abs(x)
    const sockets=bump((u-.39)/.26,(h-.025)/.131)
    const lid=bump((u-.39)/.174,(h-.006)/.048)
    const brow=bump((u-.38)/.34,(h-.155+.06*u)/.086)
    const cheek=bump((u-.53)/.22,(h+.2)/.19)
    const nose=.24*bump(x/.119,(h+.104)/.30)+.23*bump(x/.146,(h+.272)/.094)
    const nostril=bump((u-.128)/.049,(h+.314)/.038)
    const lips=bump(x/.264,(h+.494)/.085)
    const crease=bump(x/.268,(h+.49+.038*u)/.018)
    const chin=bump(x/.36,(h+.742)/.155)
    const mask=Math.max(0,front)
    const relief=.12*brow-.199*sockets+.101*lid+.10*cheek+nose-.105*nostril+.13*lips-.08*crease+.155*chin
    const light=144+46*h-39*x+mask*(36*brow-82*sockets-90*nostril-103*crease+33*cheek)
    return [at(x,h,front*radius+relief*mask),tone(light)]
  }
  for(let j=0;j<detail;j++){
    let [a,la]=vertex(0,j),[b,lb]=vertex(0,j+1)
    for(let i=1;i<=detail;i++){
      const [c,lc]=vertex(i,j),[d,ld]=vertex(i,j+1)
      m.quad(a,c,d,b,[la,lc,ld,lb])
      a=c;b=d;la=lc;lb=ld
    }
  }
}

function loft(m:Batch,at:Transform,rows:Section[],fold=0,value=140){
  const count=fold?38:14
  const p=([x,y,z,w,d]:Section,i:number):XYZ=>{
    const angle=turn*i/count
    const r=1+fold*(Math.sin(7*angle+y*.13)+.58*Math.sin(13*angle+y*.21))
    return at(x+w*r*Math.sin(angle),y,z+d*r*Math.cos(angle))
  }
  for(let j=1;j<rows.length;j++)for(let i=0;i<count;i++){
    const a=rows[j-1],b=rows[j]
    const c=tone(value+32*Math.cos(turn*i/count+.85)+fold*240*Math.sin(i*1.17+j*.38))
    m.quad(p(a,i),p(a,i+1),p(b,i+1),p(b,i),c)
  }
}

export function sleepingGiant(m:Batch){
  // Turn the bust three quarters towards the approaching conduit.
  const at:Transform=(x,y,z)=>[92+.59*x-.807*z,y-19,-717+.807*x+.59*z]
  loft(m,at,[[0,-282,-14,116,69],[0,-98,-14,130,61],[0,-72,-13,103,49],
    [0,-54,-9,58,40],[0,-36,-8,28,29],[0,2,-7,26,28]],.049,98)
  face(m,(x,y,z)=>at(45*x,61*y,44*z),72)
  for(const s of [-1,1]){
    loft(m,at,[[s*39,-19,-2,0,0],[s*42,-9,-3,5,7],[s*44,4,-3,5,7],[s*41,10,-4,0,0]])
  }
}

export function motherland(m:Batch){
  // Sculpted in local metres. The plinth and the lower folds disappear into the reservoir.
  const at:Transform=(x,y,z)=>[-154+3.9*x,-40+3.9*y,-1360+3.9*z]
  loft(m,at,[[0,-9,0,16,11],[0,3,0,13,9],[0,5,0,11,8]],0,85)
  for(const s of [-1,1]){
    loft(m,at,[[s*7,4,0,2.7,3],[s*6,7,0,1.3,1.8],[s*5,14,s*3,2.3,2.3],
      [s*4,20,s*3,2.2,2.7],[s*2,28,0,3.8,4]],0,114)
  }
  loft(m,at,[[1,6,-3,11,5],[2,11,-2,10,6],[1,19,-1,8.5,6.1],[0,26,0,6.5,4.7],
    [-1,31,0,5.2,3.8],[-1.8,36,0,4.4,3.3],[-1.9,41,1,6.3,4.4],[-1,44,0,7.3,3.6],[0,46,0,3,2]],.145)
  // Wind pulls a continuous sheet of cloth behind the extended arm.
  for(let j=0;j<12;j++)for(let i=0;i<18;i++){
    const sail=(u:number,v:number)=>at(2+u*(16+5*v)+Math.sin(4*v),14+29*v+u*(15-13*v)+2*Math.sin(u*5)*v,-2-u*6+2*Math.sin(u*17+v*6))
    const u=i/18,v=j/12
    m.quad(sail(u,v),sail(u+1/18,v),sail(u+1/18,v+1/12),sail(u,v+1/12),tone(95+32*Math.sin(i+j*.3)))
  }
  loft(m,at,[[-5,42,0,3.6,3],[-8,47,0,2.5,2.4],[-11,52,1,1.9,1.9],[-12,56,1,1.6,1.6],
    [-13,61,2,1.2,1.3],[-13,63,2,1.9,1.6],[-13,65,2,.8,.9]])
  loft(m,at,[[4,41,0,3,2.7],[7,44,0,3.8,2.9],[14,45,2,3.1,2.4],[19,46,3,3.6,1.7],[24,47,5,2,1.2],[26,48,5,1.4,.8],[28,49,6,0,0]])
  loft(m,at,[[0,43,0,2.7,2.7],[0,48,0,2,2],[0,50,0,2.4,2.3]])
  face(m,(x,y,z)=>at(.7+2.6*x+1.6*z,50+4.1*y,2.8*z-1.6*x),24)
  loft(m,at,[[-2,47,-2,3,1.5],[-3,50,-2,4,2.1],[-1,53,-1.5,4,2.7],[0,54.6,0,2,1],[0,55,0,0,0]],.12,97)
  m.beam(at(-16.8,65,2),at(-9.8,65,2),.48,tone(172))
  m.beam(at(-13,60,2),at(-13,66,2),.6,tone(130))
  loft(m,at,[[-13,65,2,1.17,.54],[-14,82,2,.74,.36],[-14.5,94,2,0,0]],0,173)
}
