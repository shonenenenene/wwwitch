import { Color } from 'three'
import { Batch,type XYZ } from '../batch.ts'
import { wire } from './machinery.ts'

// Metres, resting on y=0. Each shape and its markings share one instanced draw.
function mark(m:Batch,x:number,y:number,z:number,w:number,d:number,colour:number){
  m.quad([x-w/2,y,z-d/2],[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],colour)
}

function cup(m:Batch){
  // A tipped paper cup rests on its tapered side and has a hollow rolled lip.
  const cream=0xffefcf,red=0xe34a2b
  const bands=[
    [-.083,.037,cream],[-.061,.040,red],[-.051,.042,cream],[-.04,.043,red],
    [.043,.055,cream],[.07,.059,cream],[.072,.063,cream],[.08,.063,cream],
    [.08,.057,0x92745a],[-.078,.033,0x4d3025],
  ]
  const rim=(k:number,i:number):XYZ=>{
    const [x,r]=bands[k],a=i*Math.PI/4
    return [x,.037+(x+.083)*.168+r*Math.cos(a),r*Math.sin(a)]
  }
  const shade=new Color()
  for(let i=0;i<8;i++){
    for(let k=0;k<bands.length-1;k++){
      const colour=shade.setHex(bands[k][2]).multiplyScalar(.69+.40*Math.cos((i+.5)*Math.PI/4)).getHex()
      m.quad(rim(k,i),rim(k,i+1),rim(k+1,i+1),rim(k+1,i),colour)
    }
    m.planarTriangle([-.083,.037,0],rim(0,i+1),rim(0,i),0xc7b99d,1)
    m.planarTriangle([-.078,.038,0],rim(bands.length-1,i),rim(bands.length-1,i+1),0x50342b,1)
  }
}

function carton(m:Batch){
  // Ripped corrugated flap, packing tape and a shipping label.
  m.box(-.032,.005,0,.218,.01,.208,0xa67646)
  const torn=[.155,.128,.145,.096,.112,.141,.129,.15]
  const edge=(i:number):XYZ=>[torn[i],.044+.011*Math.sin(i*1.6),-.104+i*.0297]
  for(let i=0;i<7;i++){
    const a=edge(i),b=edge(i+1)
    m.quad([.077,.01,a[2]],[.077,.01,b[2]],b,a,i%2?0xa4764a:0xb78a58)
  }
  m.box(-.032,.011,-.043,.219,.002,.048,0xe2af5e)
  m.quad([.077,.012,-.067],[.077,.012,-.019],[.153,.069,-.019],[.155,.061,-.067],0xe9ba69)
  m.rotatedY(-.05,.041,.14,()=>{
    m.box(-.05,.012,.041,.109,.002,.063,0xe2d6be)
    for(let i=0;i<8;i++)mark(m,-.088+i*.009,.014,.05,i%3?.004:.007,.025,0x564f45)
    mark(m,-.058,.014,.021,.065,.006,0x564f45)
  })
}

function newspaper(m:Batch){
  // Two creased pages. All print follows the slope of the paper.
  for(const side of [-1,1]){
    const p=(u:number,v:number,ink:number):XYZ=>[u*side,.003+.024*(1-u/.139)+ink,v+u*side*.08]
    function block(x:number,z:number,w:number,d:number,tint:number,h=.001){
      const a=p(x,z,h),b=p(x,z+d,h),c=p(x+w,z+d,h),e=p(x+w,z,h)
      if(side>0)m.quad(a,b,c,e,tint)
      else m.quad(e,c,b,a,tint)
    }
    block(0,-.099,.139,.198,side>0?0xc7c0a3:0xf0ebd4,0)
    block(.01,-.086,.118,.023,side>0?0x923d2b:0x343938)
    block(.01,-.055,.058,.057,0x515652)
    block(.017,-.048,.026,.037,0x9a967d,.002)
    for(let i=0;i<11;i++){
      const start=i<5?.076:.011
      block(start,-.054+i*.013,.126-start-(i%3)*.008,.005,0x616362)
    }
  }
}

function cable(m:Batch){
  const coil:XYZ[]=[]
  for(let i=0;i<15;i++){
    const a=i*Math.PI/6,r=.086-.002*i
    coil.push([r*Math.sin(a)-.02,.012+.0018*i,r*Math.cos(a)])
  }
  wire(m,coil,.012,0x303f49)
  wire(m,[coil[14],[.091,.018,.036],[.127,.012,-.024]],.012,0x485763)
  for(const s of [-1,1]){
    const end:XYZ=[.139+s*.017,.011,-.072]
    m.beam([.127,.012,-.024],end,.006,s===1?0xcf522d:0x77bad1)
    m.beam(end,[end[0]+s*.005,.008,-.093],.004,0xfab465)
  }
  m.box(-.088,.024,0,.043,.048,.025,0xe2a439)
}

function board(m:Batch){
  m.box(0,.005,0,.204,.01,.134,0x29745e)
  const gold=0xe3bd5c
  for(let i=0;i<12;i++){
    const x=-.09+i*.013
    mark(m,x,.011,.055,.008,.023,gold)
    const length=.022+.009*(i%3)
    mark(m,x,.011,.043-length/2,.002,length,0x84a968)
  }
  for(const x of [-.055,.019]){
    m.box(x,.019,-.009,.055,.018,.052,0x212327)
    mark(m,x,.029,-.011,.036,.008,0x99978c)
  }
  for(const z of [-.046,.029])m.box(.082,.025,z,.029,.03,.044,0xada58a)
  m.box(-.025,.018,-.054,.129,.016,.016,0x302e29)
}

function gear(m:Batch){
  const ring=(i:number,r:number,y:number):XYZ=>[Math.sin(i*Math.PI/6)*r,y,Math.cos(i*Math.PI/6)*r]
  for(let i=0;i<12;i++){
    const a=ring(i,.078,.024),b=ring(i+1,.078,.024),c=ring(i+1,.037,.024),d=ring(i,.037,.024)
    m.quad(a,b,c,d,i%3?0xab7750:0xc19870)
    m.quad(ring(i,.078,0),ring(i+1,.078,0),b,a,0x6a4836)
    m.quad(d,c,ring(i+1,.037,0),ring(i,.037,0),0x593726)
    m.rotatedY(0,0,(i+.5)*Math.PI/6,()=>m.box(0,.011,.084,.023,.022,.03,0x966347))
  }
}

function glove(m:Batch){
  const hide=0xc4924f
  m.box(0,.017,.007,.117,.034,.114,hide)
  m.box(0,.021,.095,.135,.042,.066,0x426b75)
  m.box(0,.022,.079,.139,.044,.014,0xd3c49e)
  for(const [i,length] of [.065,.081,.093,.083].entries()){
    const x=(i-1.5)*.029
    m.rotatedY(x,-.041,(1.5-i)*.112,()=>{
      m.box(x,.014,-.041-length/2,.026,.026,length,hide)
      m.box(x,.012,-.041-length,.025,.024,.016,0x87623d)
    })
  }
  m.rotatedY(.048,.026,-.62,()=>m.box(.048,.015,-.008,.032,.03,.092,0xb37f46))
}

export const scrapModels={
  cup:{kind:12,name:'Striped paper cups',build:cup,heavy:false},
  carton:{kind:13,name:'Torn cardboard',build:carton,heavy:false},
  newspaper:{kind:14,name:'Folded newspapers',build:newspaper,heavy:false},
  cable:{kind:15,name:'Stripped cable coils',build:cable,heavy:true},
  board:{kind:16,name:'Circuit boards',build:board,heavy:true},
  gear:{kind:17,name:'Rusted gears',build:gear,heavy:true},
  glove:{kind:18,name:'Work gloves',build:glove,heavy:false},
} as const

export function scrapGeometry(model:typeof scrapModels[keyof typeof scrapModels]){
  const batch=new Batch()
  model.build(batch)
  const geometry=batch.buildGeometry()
  geometry.computeBoundingBox()
  return geometry
}
