import type { Batch, XYZ } from '../batch.ts'
import { transformer } from '../starter.ts'
import { hangingLine } from '../yardLife.ts'

// Изоляторы и ферма поворачиваются вокруг одной оси.
// towerService хранит точки до поворота; внешние подключения — в мировых осях.
const {x:cx,z:cz}=transformer
export const towerYaw=25*Math.PI/180
const cosYaw=Math.cos(towerYaw), sinYaw=Math.sin(towerYaw)
export function towerWorld([x,y,z]:XYZ):XYZ {
  return [cx+cosYaw*(x-cx)+sinYaw*(z-cz),y,cz-sinYaw*(x-cx)+cosYaw*(z-cz)]
}

const serviceFront=cz-7.3*.83
export const towerService={x:cx-7.65,y:-9.41,z:cz-6.83}
const iron=0x35423e, web=0x53605a, seam=0x737c6e, black=0x1b2524
const levels=[
  [-104,12],[-80,12],[-56,12],[-36,12],[-19,11],[-7,9],[4,7.3],
  [14,5.75],[22,4.8],[30,4.5],[38,4.1],[46,3.8],[54,3.4],
  [62,3.1],[70,2.8],[78,2.4],[87,2],[96,1.35],[104,.55],
] as const
const arms=[[14,20.8],[30,19.7],[46,15.3]] as const
const pendant=(side:number,[y,reach]:readonly number[]):XYZ=>[cx+side*reach,y-3.6,cz]
export const towerFeeds=[pendant(-1,arms[0]),pendant(1,arms[0])].map(towerWorld)
// The rider-facing edge of each feeder's mounting flange. Both the top of
// the insulator and exposed end of the feeder can show a fault discharge.
export const towerFeedBrackets=[-1,1].map(side=>{
  const [y,reach]=arms[0]
  return towerWorld([cx+side*reach,y+.26,cz-.43])
})

function lattice(m:Batch) {
  const corner=(level:number,i:number):XYZ=>{
    const [y,r]=levels[level]
    return [cx+(i===1 || i===2 ? r : -r),y,cz+(i>1 ? r : -r)*.83]
  }
  for(let n=0;n<levels.length;n++) {
    const [y,r]=levels[n]
    const leg=Math.min(.56,.17+r*.038)
    for(let i=0;i<4;i++) {
      const j=(i+1)%4
      const a=corner(n,i),b=corner(n,j)
      const approach=y===-7 && i===0
      if(!approach)m.beam(a,b,leg*.62,iron)
      m.box(...a,leg*2.35,leg*2.9,leg*2.35,seam)
      if(!n)continue
      const c=corner(n-1,i),d=corner(n-1,j)
      m.beam(c,a,leg,iron)
      if(approach){
        // The entire front truss terminates on the legs below the landing.
        const tieY=towerService.y-1.23
        const tie=(p:XYZ,q:XYZ):XYZ=>{
          const t=(tieY-p[1])/(q[1]-p[1])
          return [p[0]+t*(q[0]-p[0]),tieY,p[2]+t*(q[2]-p[2])]
        }
        const left=tie(c,a),right=tie(d,b)
        m.beam(left,right,leg*.62,iron)
        m.beam(c,right,leg*.47,web)
        m.beam(d,left,leg*.47,web)
        continue
      }
      m.beam(c,b,leg*.47,web)
      m.beam(d,a,leg*.47,web)
      if(y>=-19 && y<=30) {
        // Второй ритм раскосов крупнее человеческих лестниц и уже основных крестов.
        const mid:XYZ=[(a[0]+b[0])/2,y,(a[2]+b[2])/2]
        m.beam(mid,c,leg*.27,iron)
        m.beam(mid,d,leg*.27,iron)
      }
    }
  }
  // Сплошное ограждение верхней обходной площадки.
  const front=cz-7.3*.83
  m.box(cx,3.84,front-.68,15.56,.32,1.76,iron)
  m.box(cx,4.03,front-1.54,15.56,.18,.13,0x806454)
  m.box(cx,5.06,front-1.54,15.48,.091,.091,seam)
  for(const dx of [-7.7,-6.16,-4.62,-3.08,-1.54,0,1.54,3.08,4.62,6.16,7.7])
    m.box(cx+dx,4.5,front-1.54,.085,1.1,.085,web)
  for(const s of [-1,1])m.beam([cx+s*7.3,3.9,front-1.5],[cx+s*9,-7,cz-9*.83],.16,web)
}

// Обе дальние опоры и пролёты используют те же мировые координаты, что и ближняя ферма.
export type LineGeometry=Pick<Batch,'beam'|'box'>
function span(m:LineGeometry,a:XYZ,b:XYZ,sag:number,segments=16) {
  let prev=a
  for(let i=1;i<=segments;i++) {
    const p=i===segments ? b : hangingLine(a,b,sag,i/segments,0)
    m.beam(prev,p,.075,black)
    prev=p
  }
}

// В тумане у следующих опор читаются только пояса, раскосы и три яруса подвесок.
// Траверсы развёрнуты по нормали к дуге; все шесть проводов следуют за ними.
function distantLine(m:LineGeometry,amber:XYZ[]) {
  const radius=106, arc=.54
  const rows=levels.filter(([y])=>y>=-56 && y<=87 && y!==62 && y!==78)
  const previous=arms.flatMap(arm=>[pendant(-1,arm),pendant(1,arm)]).map(towerWorld)
  // Два пролёта по 56 м. Касательная в начале дуги совпадает с осью основной опоры.
  for(let n=1;n<=2;n++) {
    const angle=towerYaw+n*arc, c=Math.cos(angle), s=Math.sin(angle)
    const x=cx+radius*(cosYaw-c), z=cz+radius*(s-sinYaw)
    const at=(u:number,y:number,d=0):XYZ=>[x+c*u+s*d,y,z-s*u+c*d]
    const corners=rows.map(([y,r])=>{
      const w=r*.65, d=w*.65
      return [at(-w,y,-d),at(w,y,-d),at(w,y,d),at(-w,y,d)]
    })
    for(let i=1;i<corners.length;i++) {
      const row=corners[i], lower=corners[i-1]
      const leg=.18+rows[i][1]*.015
      for(let j=0;j<4;j++) {
        m.beam(lower[j],row[j],leg,black)
        m.beam(row[j],row[(j+1)%4],.17,iron)
      }
      m.beam(lower[0],row[1],.16,iron)
      m.beam(lower[1],row[0],.16,iron)
      for(const j of [1,3])m.beam(lower[j],row[(j+1)%4],.14,iron)
    }
    for(const [tier,[y,reach]] of arms.entries()) {
      const base=rows.findIndex(([level])=>level===y)
      for(const side of [0,1]) {
        const u=side ? reach : -reach
        const end=at(u,y), tip=at(u,y-3.6)
        for(const j of [side,3-side]) {
          m.beam(corners[base][j],end,.24,black)
          m.beam(corners[base+1][j],end,.18,iron)
        }
        m.beam(hangingLine(corners[base][side],end,0,.5,0),
          hangingLine(corners[base+1][side],end,0,.24,0),.15,iron)
        m.beam(end,tip,.24,black)
        m.box(...tip,.54,.42,.71,black)
        // Верхние огни читаются поверх обходной площадки первой фермы.
        if(tier===arms.length-1) {
          m.box(...at(u,y+.44),.23,.9,.23,iron)
          marker(m,amber,at(u,y+.99))
        }
        const k=2*tier+side, last=previous[k]
        const length=Math.hypot(last[0]-tip[0],last[2]-tip[2])
        span(m,last,tip,length*.075,12)
        previous[k]=tip
      }
    }
  }
}

function marker(m:LineGeometry,amber:XYZ[],[x,y,z]:XYZ) {
  m.box(x,y,z,.29,.31,.29,0xc45e39)
  // Центр спрайта выведен к наблюдателю, иначе сама линза закрывает его по глубине.
  amber.push([x,y,z-.23])
}

function mainTower(m:Batch,amber:XYZ[]) {
  lattice(m)
  const lampZ=serviceFront-1.54
  m.box(cx-7.7,5.094,lampZ,.42,.09,.41,black)
  m.box(cx-7.7,5.418,lampZ,.35,.052,.36,iron)
  marker(m,amber,[cx-7.7,5.25,lampZ])
  for(const arm of arms) {
    const [y,reach]=arm
    const n=levels.findIndex(row=>row[0]===y)
    const r=levels[n][1], top=levels[n+1][1]
    for(const s of [-1,1]) {
      const tip=pendant(s,arm),x=tip[0]
      for(const face of [-1,1]) {
        // Верхний пояс сходится к нижнему, торец траверсы остаётся объёмным.
        const joint=(i:number,high:number):XYZ=>{
          const t=i/6, root=high ? top:r
          return [cx+s*(root+(reach-root)*t),y+high*(8-7.3*t),cz+face*(root*.83*(1-t)+.63*t)]
        }
        for(let i=0;i<6;i++) {
          m.beam(joint(i,0),joint(i+1,0),.26,iron)
          m.beam(joint(i,1),joint(i+1,1),.2,web)
          m.beam(joint(i,i%2),joint(i+1,1-i%2),.15,iron)
        }
        m.beam(joint(6,0),joint(6,1),.15,seam)
      }
      m.box(x,y,cz,.7,.43,1.75,iron)
      m.box(x,y+.7,cz,.45,.28,1.55,seam)
      // Линза на переднем краю траверсы, иначе её закрывает полка при взгляде снизу.
      if(arm===arms[0]){
        m.box(x,y+.866,cz-.62,.44,.066,.42,black)
        m.box(x,y+1.157,cz-.62,.34,.055,.34,iron)
        marker(m,amber,[x,y+.99,cz-.62])
      }else m.box(x,y+.99,cz,.29,.31,.29,0xc45e39)
      m.beam([x,y,cz],tip,.14,black)
      for(let j=0;j<9;j++)m.box(x,y-.59-j*.31,cz,.67,.15,.67,j%3 ? 0x607a72 : 0x8d9982)
      m.box(...tip,.54,.42,.71,black)
    }
  }
}

export function transmissionTower(m:Batch,amber:XYZ[]=[],line:LineGeometry=m) {
  const local:XYZ[]=[]
  m.rotatedY(cx,cz,towerYaw,()=>mainTower(m,local))
  amber.push(...local.map(towerWorld))
  // Опора повёрнута, но места крепления проводов на противоположном фасаде — нет.
  for(const arm of arms.slice(1))for(const s of [-1,1])
    span(m,towerWorld(pendant(s,arm)),[s<0 ? 15:46,arm[0]-4,-36.1],5.8)
  distantLine(line,amber)
}
