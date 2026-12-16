import type { Batch, XYZ } from '../batch.ts'

type Cover = { x:number, z:number, dx:number, dz:number, width:number, reach:number, height:number }

// Выцветшая парусина: верх, изнанка, двойная подгибка, ремонтная накладка.
const cloth = [
  [0x807b60,0x645f4d,0x514b38,0x706b54],
  [0x75796a,0x5b6254,0x474e42,0x817965],
  [0x9c8965,0x776b50,0x5b533e,0x726f56],
  [0x70796b,0x555f55,0x454c42,0x8c8169],
  [0x8d8965,0x6f6a50,0x56543f,0x686b55],
]

function point(c:Cover,u:number,v:number,h:number):XYZ {
  return [c.x+c.dz*u+c.dx*v,h,c.z-c.dx*u+c.dz*v]
}

// Точки на стене или на концах укосин. Высоты разных углов чуть отличаются.
export function tarpPin(c:Cover,index:number,side:-1|1,edge:0|1):XYZ {
  const skew = (index%2 ? -1 : 1)*side
  return point(c,side*c.width/2,edge*c.reach,c.height+(edge ? -.081+.022*skew : -.011*skew))
}

export function yardTarp(m:Batch,c:Cover,index:number) {
  const [canvas,lining,hem,patch]=cloth[index]
  const cols=16, rows=8
  const raised=([x,y,z]:XYZ,h:number):XYZ=>[x,y+h,z]
  const surface=(i:number,j:number):XYZ=>{
    const a=2*i/cols-1, b=j/rows
    const across=1-a*a, along=4*b*(1-b)
    const skew=(index%2 ? -1 : 1)*a
    const u=a*(c.width/2-.078-.071*along)
    const v=.058+(c.reach-.147)*b+across*(.024-.109*b)
    // Слабина в центре полотна, к углам сходятся короткие складки.
    const tuck=.014*Math.sin(13*a+5*b*skew+index)*along*(.35+.65*a*a)
    const sag=(.034+.043*b+.029*along)*across+.025*along
    return point(c,u,v,c.height-.081*b+skew*(.033*b-.011)-sag+tuck)
  }
  const grid=Array.from({length:rows+1},(_,j)=>Array.from({length:cols+1},(_,i)=>surface(i,j)))
  const repair=index%2 ? 3 : 11
  for(let j=0;j<rows;j++) for(let i=0;i<cols;i++){
    const a=grid[j][i],b=grid[j+1][i],d=grid[j][i+1],e=grid[j+1][i+1]
    const corner=(i===0||i===cols-1)&&(j===0||j===rows-1)
    const patched=(i===repair||i===repair+1)&&j===5
    const tint=corner ? hem : patched ? patch : canvas
    // Оттенки вдоль складок читаются и на одноцветном материале двора.
    const shade=Math.round((a[1]-d[1])*192+(b[1]-a[1])*64)*0x010101
    m.quad(a,b,e,d,tint+shade)
    m.quad(a,d,e,b,(corner||patched ? tint : lining)+shade)
    if(patched){
      m.beam(a,d,.006,hem)
      m.beam(b,e,.006,hem)
    }
  }

  // Шов между двумя кусками ткани, обшитые края и свисающий отворот спереди.
  for(let j=0;j<rows;j++) for(const i of [0,7,cols])
    m.beam(grid[j][i],grid[j+1][i],i===7 ? .007 : .012,hem)
  for(let i=0;i<cols;i++){
    m.beam(grid[0][i],grid[0][i+1],.011,hem)
    const a=grid[rows][i],b=grid[rows][i+1]
    const h=(k:number)=>-.032-.008*Math.sin(k*1.72+index)
    const d=raised(a,h(i)),e=raised(b,h(i+1))
    m.quad(a,d,e,b,lining)
    m.quad(a,b,e,d,hem)
    m.beam(d,e,.008,hem)
  }

  // Разные по длине концы узлов и латунные люверсы на усиленных углах.
  for(const side of [-1,1] as const) for(const edge of [0,1] as const){
    const pin=tarpPin(c,index,side,edge)
    const eye=grid[edge*rows][side<0 ? 0 : cols]
    const ring=(angle:number):XYZ=>[eye[0]+.03*Math.cos(angle),eye[1],eye[2]+.03*Math.sin(angle)]
    for(let i=0;i<8;i++)m.beam(ring(i*Math.PI/4),ring((i+1)*Math.PI/4),.007,0xb19863)
    const knot:XYZ=[eye[0]*.37+pin[0]*.63,eye[1]*.37+pin[1]*.63,eye[2]*.37+pin[2]*.63]
    m.beam(eye,pin,.013,0xb19c78)
    m.beam(raised(knot,.013),raised(knot,-.019),.022,0x837251)
    m.beam(knot,raised(knot,-.064-.015*side),.009,0x948560)
  }
  return grid[rows]
}
