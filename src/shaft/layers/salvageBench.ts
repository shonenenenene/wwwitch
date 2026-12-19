import type { BufferGeometry, Group, Material, Mesh, Vector3 } from 'three'
import { breeze } from '../yardLife.ts'
import type { Kit } from '../architecture'
import type { XYZ } from '../batch'
import { seatArmOffset, yardProps } from '../repairYard.ts'

const iron=0x293734, brass=0xb48c59, enamel=0x4a615b, zinc=0x8b9488, oxide=0x854933
const [x,z,width]=yardProps.seat
const length=width-.048

// Обломки разных концов бетонного отбойника. Срезы и торцы открыты со стороны прохода.
function foot({stone,metal:m}:Kit,side:number) {
  const u=x+side*(seatArmOffset-.08)
  const chip=side<0 ? .086 : .033
  const contour=[
    [-.18,0],[.151,0],[.194,.058],[.194,.376-chip],[.194-chip,.376],
    [-.082-chip,.376],[-.194,.24+chip],[-.194,.052],
  ]
  const p=(i:number,s:number):XYZ=>[u+contour[i][0],contour[i][1],z+.027+s*.308]
  for(let i=0;i<8;i++){
    const j=(i+1)%8
    stone.quad(p(i,1),p(i,-1),p(j,-1),p(j,1),
      [iron,0x535851,0x737569,0xa6a18a,0xb7b39a,0xaaa690,0x818478,0x535851][i],.44,.2)
  }
  for(const s of [-1,1]){
    for(const i of [1,3,5]){
      const a=p(0,s),b=p(i,s),c=p(i+1,s),d=p(i+2,s)
      stone.quad(a,s>0 ? b:d,c,s>0 ? d:b,0x989787,.31,.25)
    }
    const t=z+.027+s*.309
    m.box(u,.286,t,.144,.184,.023,iron)
    for(const y of [.233,.333])m.box(u,y,t+s*.017,.046,.039,.028,y>.3 ? zinc : oxide)
    m.box(u-.142,.102,t,.044,.044,.012,iron)
  }
  // Скол и волосная трещина идут от отверстия старой закладной.
  const face=z+.338
  m.beam([u-.136,.111,face],[u-.097,.158,face],.006,0x645f52)
  m.beam([u-.097,.158,face],[u-.117,.174,face],.005,0x645f52)
  m.beam([u-.117,.174,face],[u-.098,.228+chip,face],.004,0x645f52)
  m.box(u,.399,z+.027,.277,.046,.635,iron)
}

function deck(m:Kit['metal']){
  const b=m.box.bind(m)
  // Решётка от мостика: тонкие поперечины приварены между полками швеллера.
  for(const t of [-.235,.355]){
    b(x,.452,z+t,length,.083,.045,iron)
    b(x,.483,z+t,length,.024,.067,enamel)
    b(x,.413,z+t,length,.012,.059,oxide)
  }
  const ribs=Math.floor((length-.029)/(.075*2))
  for(let i=-ribs;i<=ribs;i++)b(x+i*.075,.463,z+.06,.029,.064,.532,(i+ribs)%6===1 ? 0x686f65 : zinc)
  for(let i=-2;i<=3;i++)b(x,.465,z+i*.1,length,.051,.021,enamel)
  // Лист поверх проржавевшего угла подпирает книгу.
  b(x+seatArmOffset-.326,.495,z+.114,.421,.008,.46,0x63756f)
  for(const s of [-1,1]){
    const u=x+s*seatArmOffset
    b(u,.439,z+.06,.087,.053,.577,iron)
    b(u,.533,z+.265,.062,.293,.068,enamel)
    m.beam([u,.41,z-.235],[u,1.016,z-.373],.045,iron)
    m.beam([u,.59,z+.265],[u,.683,z+.174],.032,oxide)
    b(u,.687,z,.076,.059,.61,iron)
    b(u,.718,z,.151,.024,.59,s<0 ? enamel : 0x667469)
    for(const t of [-.242,.265])b(u,.732,z+t,.025,.008,.027,zinc)
    for(const k of [-.055,.055])b(u+k,.449,z+.384,.033,.036,.023,brass)
  }
}

// Фрагмент ограждения шахты со сгибами, прорезями и уцелевшей сигнальной полосой.
function backrest(m:Kit['metal']){
  const p=(u:number,h:number,d=0):XYZ=>[x+u,h,z-.252-(h-.734)*.26+d]
  const edge=length/2
  function panel(l:number,r:number,a:number,b:number,tint:number){
    m.quad(p(l,a),p(r,a),p(r,b),p(l,b),tint)
    m.quad(p(l,b,-.042),p(r,b,-.042),p(r,a,-.042),p(l,a,-.042),iron)
    m.quad(p(l,b),p(r,b),p(r,b,-.042),p(l,b,-.042),zinc)
    m.quad(p(l,a,-.042),p(r,a,-.042),p(r,a),p(l,a),iron)
    for(const u of [l,r]){
      const near=u===l ? a:b, far=u===l ? b:a
      m.quad(p(u,near),p(u,far),p(u,far,-.042),p(u,near,-.042),oxide)
    }
  }
  // Две несовпадающие секции стянуты накладкой. По краям оставлены сквозные ручки.
  const seam=-.186, handle=seatArmOffset-.125
  for(const s of [-1,1]){
    const [l,r]=s<0 ? [-edge,seam] : [seam,edge]
    const tint=s<0 ? 0x596567 : enamel
    panel(l,r,.713,.823,tint)
    panel(l,r,.885,1.022,tint)
    panel(l,s<0 ? -handle:.69,.823,.885,tint)
    panel(s<0 ? -.69:handle,r,.823,.885,tint)
    const d=s<0 ? -.049:.008
    const a=seam-.074,b=seam+.074
    m.quad(p(a,.731,d),p(s<0 ? a:b,s<0 ? 1.006:.731,d),
      p(b,1.006,d),p(s<0 ? b:a,s<0 ? .731:1.006,d),s<0 ? 0x475553 : iron)
    for(const y of [.776,.96])for(const u of [seam-.041,seam+.041]){
      m.box(...p(u,y,d+s*.004),.027,.029,.019,y>.8 ? zinc:brass)
    }
  }
  for(const y of [.713,1.022])m.beam(p(-edge,y,-.021),p(edge,y,-.021),.032,iron)
  for(let i=0;i<4;i++){
    const u=.104+i*.133
    m.quad(p(u,.755,.002),p(u+.064,.755,.002),p(u+.157,.975,.002),
      p(u+.093,.975,.002),i===2 ? 0xb48449 : 0xd3a552)
  }
  // Содранная краска на полосах и вокруг прорезей.
  for(const [u,y,w] of [[.147,.813,.086],[.39,.935,.123],[.434,.918,.047],
    [.471,.775,.122],[.701,.814,.092],[handle-.05,.895,.078],[-handle,.816,.128]]){
    m.quad(p(u,y-.009,.004),p(u+w,y-.005,.004),p(u+w*.7,y+.005,.004),p(u+.011,y+.009,.004),0x6d5141)
  }
  for(const s of [-1,1]){
    for(const y of [.76,.976])m.box(...p(s*seatArmOffset,y,.006),.042,.042,.022,zinc)
    m.beam(p(s*(seatArmOffset-.044),.727,-.041),[x+s*.74,.443,z-.236],.025,oxide)
  }
}

export function salvageBench(kit:Kit,tail=kit.metal) {
  for(const side of [-1,1])foot(kit,side)
  deck(kit.metal)
  backrest(kit.metal)
  scarf(kit.metal,tail)
  lantern(kit.metal,kit.lampGlass??kit.metal)
}

// Шарф перекинут через спинку. Неподвижная часть и свисающий конец делят линию сгиба.
function scarf(m:Kit['metal'],tail:Kit['metal']){
  const path=[
    [-.415,.751],[-.411,1.022],[-.383,1.069],[-.284,1.068],
    [-.249,1.031],[-.117,.556],[-.072,.517],[.324,.515],
    [.391,.513],[.415,.45],[.412,.207],
  ]
  const color=[
    [0x9c4028,0x682f26,0xcc7340,0xcbae7a],
    [0x682f26,0x44332f,0x863d2d,0x956745],
    [0xcc7340,0x863d2d,0xe29b5d,0xe4c191],
    [0xcbae7a,0x956745,0xe4c191,0xffe6ad],
  ]
  const bands=[1,0,0,2,3,2,0,0,1,1,3,1]
  function point(index:number,t:number,y:number,distance:number):XYZ {
    const wave=Math.sin(index*1.29+distance*2)*.008+.004*Math.cos(index*.65)
    const flat=y>1.034 || (y>=.49 && y<=.54)
    return [x-seatArmOffset+.154+index*.016+.056*distance,y+(flat ? wave : 0),z+t+(flat ? 0 : wave)]
  }
  let distance=0
  for(let i=1;i<path.length;i++){
    const part=i===path.length-1 ? tail : m
    const [t,y]=path[i-1],[T,Y]=path[i]
    const length=Math.hypot(T-t,Y-y), steps=Math.ceil(length/.03)
    for(let j=0;j<steps;j++){
      const row=(k:number,col:number)=>point(col,t+(T-t)*k/steps,y+(Y-y)*k/steps,distance+length*k/steps)
      for(let u=0;u<24;u++){
        const v=Math.floor((distance+length*j/steps)/.023)
        const tint=color[bands[u%12]][bands[v%12]]
        part.quad(row(j,u),row(j+1,u),row(j+1,u+1),row(j,u+1),tint)
      }
    }
    distance+=length
  }
  for(let i=0;i<=24;i++){
    const [u,y,t]=point(i,.412,.207,distance)
    tail.beam([u,y,t],[u+.008*Math.cos(i),y-.051-.011*Math.sin(i),t-.008],.007,i%3 ? 0xc99565 : 0x8d3e2e)
  }
}

function lantern(m:Kit['metal'],glass:Kit['metal']){
  const u=x-seatArmOffset, v=z+.168
  const p=(i:number,h:number,r:number):XYZ=>[u+Math.sin(i*Math.PI/6)*r,h,v+Math.cos(i*Math.PI/6)*r]
  for(let i=0;i<12;i++){
    for(const [a,r,b,R,col] of [
      [.73,.067,.78,.073,iron],[.78,.07,.798,.061,brass],[.798,.055,.92,.055,0xffdf9a],
      [.92,.084,.945,.056,enamel],[.945,.056,.97,.033,iron],[.97,.033,.97,0,brass],
    ])(a===.798 ? glass : m).quad(p(i,a,r),p(i+1,a,r),p(i+1,b,R),p(i,b,R),col)
    if(i%3===0)m.beam(p(i,.784,.06),p(i,.932,.06),.007,iron)
    const arc=(j:number):XYZ=>[u+.056*Math.cos(j*Math.PI/12),.953+.093*Math.sin(j*Math.PI/12),v]
    m.beam(arc(i),arc(i+1),.006,brass)
  }
}

// Два изгиба кромки смешиваются на GPU. Над сгибом шарф остаётся в статике лавки.
export function mountScarf(parent:Group,tail:Kit['metal'],material:Material) {
  tail.attach(parent,material)
  const mesh=parent.children[parent.children.length-1] as Mesh<BufferGeometry>
  const g=mesh.geometry, p=g.getAttribute('position')
  g.morphTargetsRelative=true
  g.morphAttributes.position=[-1,1].map(side=>{
    const fold=p.clone()
    for(let i=0;i<p.count;i++){
      const d=Math.max(0,.45-p.getY(i))/.32
      const curl=side*Math.sin(13*(p.getX(i)-x)+3*d)
      const k=d*d
      // Лавка развёрнута на π: местное -X совпадает с направлением порыва во дворе.
      fold.setXYZ(i,-k*(.042+.023*curl),k*(.005+.004*curl),k*(.014+.006*curl))
    }
    return fold
  })
  for(let axis=0;axis<3;axis++){
    const stream=p.clone()
    for(let i=0;i<p.count;i++){
      const k=(Math.max(0,.45-p.getY(i))/.32)**2*.25
      stream.setXYZ(i,axis===0?k:0,axis===1?k*.74:0,axis===2?k:0)
    }
    g.morphAttributes.position.push(stream)
  }
  mesh.updateMorphTargets()
  const weights=mesh.morphTargetInfluences!
  return (time:number,reduced:boolean,jet?:Vector3)=>{
    const q=reduced?0:jet?.length()??0
    const gust=reduced ? 0 : breeze(time)+q*.23
    weights[0]=gust*(.5+.5*Math.sin(4.1*time+q*Math.sin(11*time)))
    weights[1]=gust-weights[0]
    weights[2]=reduced?0:jet?.x??0
    weights[3]=reduced?0:Math.max(-.06,jet?.y??0)+.47*q
    weights[4]=reduced?0:jet?.z??0
  }
}
