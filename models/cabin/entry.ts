import type { CabinMesh } from './model.ts'
import type { XYZ } from '../../src/shaft/batch.ts'
import { cabin, porch } from '../../src/shaft/home.ts'

const deck=.041
const black=0x171719, edge=0x4d4840, stitch=0xffc33c

// Профиль 1460 Smooth 11822006: носок без шва, восемь пар люверсов,
// янтарная подошва с рантом, жёлтые стежки и петля на заднике.
// https://www.drmartens.com/eu/en_eu/1460-smooth-leather-lace-up-boots-black/p/11822006
function boot(m:CabinMesh,x:number,z:number,yaw:number) {
  // Кольца колодки в мм: высота, полуширина, вылет к носку и к пятке.
  const contour=[[0,1],[-.61,.97],[-.93,.84],[-1,.68],[-.82,.38],[-.84,.12],
    [-.59,.025],[0,0],[.59,.025],[.84,.12],[.82,.38],[1,.68],[.93,.84],[.61,.97]]
  const section=([h,w,toe,heel]:number[])=>contour.map(([u,v])=>[w*u,h,(toe+heel)*v-heel])
  const c=Math.cos(yaw),s=Math.sin(yaw)
  const at=(u:number,h:number,v:number):XYZ=>[x+(u*c-v*s)/1000,deck+h/1000,z-(v*c+u*s)/1000]
  const loft=(rows:number[][][],finish:number|'hide')=>{
    const rings=rows.map(row=>{
      const points=row.map(([u,,v])=>'('+u.toFixed(2)+','+v.toFixed(2)+')')
      return '('+row[0][1]+',['+points+'])'
    })
    m.solid([x,deck,z],'loft(['+rings+']) | scale(.001,.001,.001) | rot(0,0,'+yaw*180/Math.PI+')',finish)
  }
  const shape=(rows:number[][],finish:number|'hide')=>loft(rows.map(section),finish)
  // Тёмная ходовая часть и полупрозрачная на вид янтарная кромка.
  shape([[0,59,144,148],[8,64,155,151]],0x372d24)
  shape([[7,63,154,150],[11,65,159,151],[13,63,156,149],[16,65,159,151],
    [18,63,156,149],[21,65,159,151],[23,63,156,149],[26,65,159,151],[27,64,158,150]],0x825c36)
  const welt=[31,66,158,151]
  shape([[26,64,158,150],welt,[36,62,151,149]],black)
  // Стежки повторяют кривизну ранта, не сплошное кольцо.
  const rim=section(welt)
  for(const [i,[u,,v]] of rim.entries()){
    const [a,,b]=rim[(i+1)%rim.length]
    const n=Math.max(1,Math.round(Math.hypot(a-u,b-v)/18))
    for(let j=0;j<n;j++){
      const point=(t:number)=>at(u+(a-u)*t,32,v+(b-v)*t)
      m.rod(point(j/n),point((j+.72)/n),.002,stitch,3)
    }
  }
  const upper=[[35,60,151,146],[62,61,147,148],[83,59,126,144],[90,58,66,141],
    [112,55,33,138],[151,53,-3,134],[199,54,-15,135]].map(section)
  loft(upper,'hide')
  // Окантовка берца пришита по кольцам колодки, носок остаётся гладким.
  for(const side of [-1,1]){
    const seam=[[4,12],[3,12],[2,11],[1,10],[1,9]].map(([row,i])=>{
      const [u,h,v]=upper[row][i]
      return at((u+1)*side,h,v)
    })
    m.cable(seam,.0016,edge)
  }
  // Открытый край берца с тёмной подкладкой.
  const collar='revolve([(0,198),(50,198),(56,220),(56,226),(43,226),(42,202),(0,202)],segs=12)'
  m.solid(at(0,0,-75),collar+' | scale(.001,.0011,.001) | rot(0,0,'+yaw*180/Math.PI+')',black)
  m.cable([at(0,208,-134),at(0,245,-149),at(0,258,-139),at(0,252,-126),at(0,218,-121)],.0045,black)
  m.cable([at(0,217,-143),at(0,245,-155),at(0,260,-142),at(0,255,-130)],.0024,stitch)

  const throat=[[94,62],[105,45],[117,31],[130,19],[145,5],[162,-4],[181,-9],[201,-10]]
  // Язычок выгнут по подъёму и выходит из-под шнурков отдельным отворотом.
  // Один ботинок раскрыт сильнее. Жёлтая петля сзади остаётся отдельной.
  const lean=yaw>0 ? 1 : -1
  const tongue=[...throat.map(([h,v])=>[h,v,24,0]),
    [211,1+lean*3,29,lean*2],[228,-10+lean*3,28,lean*4],[237+lean*2,-23,20,lean*5]]
  loft(tongue.map(([h,v,w,d])=>[
    [d,h,v],[d-w,h,v-5],[d-w,h,v-9],[d,h,v-4],[d+w,h,v-9],[d+w,h,v-5],
  ]),0xffcf38)

  const eye=(side:number,i:number,offset=0)=>{
    const [h,v]=throat[i]
    return at(side*(i<3?22:24),h+offset,v+offset)
  }
  for(const side of [-1,1]){
    m.cable(throat.map((_,i)=>eye(side*1.35,i,-3)),.0038,edge)
    for(let i=0;i<throat.length;i++){
      m.rod(eye(side,i,-5),eye(side,i,1),.0058,0xb4a07b,5)
      if(i+1<throat.length){
        // Верхний шнур огибает нижний, оба конца входят в люверсы.
        const a=eye(side,i,2),b=eye(-side,i+1,2)
        if(side===lean){
          const [h,v]=throat[i],[nextH,nextV]=throat[i+1]
          m.cable([a,at(0,(h+nextH)/2+5,(v+nextV)/2+9),b],.0026,black)
        }else m.rod(a,b,.0026,black,4)
      }
    }
    const u=side*lean
    m.cable([eye(side,7,2),at(37*side,208,-9),at(47*side,192,-19),
      at(49*side,158+u*13,-23)],.0024,black)
  }
  m.rod(eye(-1,0,2),eye(1,0,2),.003,black)
}

export function entry(m:CabinMesh){
  const z=cabin.front, iron=0x414844,bolt=0xb6b9aa
  const w=porch.half-.02
  // Две крышки люков вместо досок, по краю узкая решётка для стока.
  for(const side of [-1,1]){
    const x=side*w/2
    m.box(x,.022,z-.60,w-.009,.032,.95,iron)
    m.top(x,deck,z-.60,w-.016,.942,'tread',side===1 ? 1 : .83)
    for(const u of [-.392,.392])for(const v of [-.416,.416]){
      m.rod([x+u,deck-.004,z-.60+v],[x+u,deck+.004,z-.60+v],.016,bolt,6)
    }
  }
  const drain=z-1.294
  m.box(0,.015,drain,2*w,.011,.425,0x242724)
  for(const x of [-w+.017,0,w-.017])m.box(x,.031,drain,.03,.021,.424,iron)
  for(let i=0;i<34;i++){
    const x=(i-16.5)*.05
    m.box(x,.031,drain,.024,.019,.399,i%7 ? 0x7d847f : 0x756453)
  }
  for(const s of [-1,1])m.box(0,.032,drain+s*.203,2*w,.026,.023,0x8c877a)

  const y=deck+.018, mid=z-.605
  m.cast(0,deck+.008,mid,.989,.016,.543,0x282522,.006)
  // Атлас хранит надпись вертикально; читается стоя во дворе лицом к +Z.
  m.face([-.48,y,mid-.252],[-.48,y,mid+.252],[.48,y,mid+.252],[.48,y,mid-.252],'welcome',1.65)
  boot(m,.602,z-.546,.112)
  boot(m,.769,z-.46,-.08)
}
