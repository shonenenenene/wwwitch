import type { Kit } from '../architecture'
import type { XYZ } from '../batch'
import { lift, drain, routeAt, sections, streamStart } from '../route.ts'

type Yard = Pick<Kit, 'stone'|'metal'>
const sides = [-1,1]
const graphite=0x323836, zinc=0x878b84, oxide=0x97553b, bone=0xada892, pitch=0x1d2426

// Ритм плит и ограждений следует за ребром, а не аппроксимирует изгиб
// коробками. Продольные водостоки и швы — конструкция, а не указатели.
export function blackDeck({stone,metal}:Yard) {
  let slot=0
  for(const a of sections){
    if(a.s<lift.exit || a.to>drain)continue
    const stretch=a.to-a.s
    const sectionsAcross=Math.abs(a.tx-a.x)+Math.abs(a.tw-a.width)*.5
    const n=Math.ceil(Math.hypot(stretch,sectionsAcross)/3.85)
    const p=(i:number,d:number,h=0,inset=0):XYZ=>{
      const t=i/n
      const w=a.width+(a.tw-a.width)*t
      return [a.x+(a.tx-a.x)*t+d*(w/2-inset),a.y+(a.ty-a.y)*t+h,-(a.s+stretch*t)]
    }
    for(let i=0;i<n;i++,slot++){
      const l=p(i,-1),r=p(i,1),b=p(i+1,1),c=p(i+1,-1)
      const wet=a.s>=289
      const dark=wet?0x484e4c:0x5b594e, mid=wet?0x909895:0xa49d90
      const shade=mid-(slot*9%7)*0x030303
      const slab=(r[0]-l[0]+b[0]-c[0])*.5
      // Тёмная полоса по краям — отвод воды. Путь не отмечен ни краской, ни светом.
      const channel=(k:number,d:number)=>p(k,d,0,.51)
      const length=stretch/n
      stone.quad(channel(i,-1),channel(i,1),channel(i+1,1),channel(i+1,-1),
        [shade,shade,mid,mid], (slab-1.02)/3.45,length/3.45)
      stone.quad(l,channel(i,-1),channel(i+1,-1),c,[dark,shade,shade,dark],.23,length/2.5)
      stone.quad(channel(i,1),r,b,channel(i+1,1),[shade,dark,dark,shade],.23,length/2.5)
      // Парный край шва: пыль с сухой стороны, тёмная щель с мокрой.
      metal.quad(p(i,-1,.008,.15),p(i,1,.008,.15),p(i+.018,1,.008,.15),p(i+.018,-1,.008,.15),pitch)
      stone.quad(p(i+.018,-1,.009,.15),p(i+.018,1,.009,.15),p(i+.052,1,.009,.15),p(i+.052,-1,.009,.15),
        [wet?0x606966:0x776a57,wet?0x606966:0x7d7160,shade,shade],slab/4,.24)
      // Лоскуты сырого бетона растут от стыков, а не образуют читаемый узор.
      if(wet || slot%4===0){
        const d=slot%5<3 ? -1 : 1
        const reach=.68+(slot*3%7)*.14
        const polygon:[XYZ,XYZ,XYZ,XYZ]=[p(i+.016,d,.012,.39),p(i+.043,d,.012,reach),
          p(i+.41,d,.012,reach*.73),p(i+.71,d,.012,.40)]
        if(d>0)polygon.reverse()
        const dirty=wet ? 0x626e68 : 0x746958
        stone.quad(...polygon,d>0?[shade,shade,dirty,dark]:[dark,dirty,shade,shade],.45,.64)
      }
      stone.quad(p(i,-1,-1.27),p(i+1,-1,-1.27),p(i+1,1,-1.27),p(i,1,-1.27),0x303738)
      if(!i || i%6===0){
        const [x,y,z]=p(i,0)
        stone.box(x,y-1.35,z,slab+.57,.58,.68,0x535754)
        if(a.s<streamStart && (!i || slab>12)){
          stone.box(x,y-73,z,slab*.48,143,.8,0x444948,5)
          for(const d of sides)metal.beam([x+d*slab*.17,y-5.3,z],[x+d*slab*.42,y-1.51,z],.17,0x554f46)
        }
      }
      for(const d of sides){
        const side=(low:number,high:number,extra:number,col:number)=>{
          const verts:[XYZ,XYZ,XYZ,XYZ]=[p(i,d,low,extra),p(i+1,d,low,extra),p(i+1,d,high,extra),p(i,d,high,extra)]
          if((d<0)!==(low>=0))verts.reverse()
          stone.quad(...verts,col,Math.hypot(stretch,sectionsAcross)/n/5,(high-low)/5)
        }
        side(-1.27,0,0,0x575955)
        const [u,v,z]=p(i,d)
        if(a.border==='wall'){
          // Открытые сверху коллекторы. Парапеты имеют толщину и заглушки.
          const h=a.s<38.4?1.31:a.s>=streamStart?1.22:2.08
          side(0,h,0,0x73766d)
          side(h,-1.27,-.41,0x414844)
          const cap:[XYZ,XYZ,XYZ,XYZ]=[p(i,d,h),p(i,d,h,-.41),p(i+1,d,h,-.41),p(i+1,d,h)]
          if(d<0)cap.reverse()
          stone.quad(...cap,zinc,.12,.8)
          for(const k of [i===0?0:-1,i===n-1?n:-1]){
            if(k<0)continue
            const edge:[XYZ,XYZ,XYZ,XYZ]=[p(k,d,0),p(k,d,0,-.41),p(k,d,h,-.41),p(k,d,h)]
            if((d<0)!==(k===n))edge.reverse()
            stone.quad(...edge,0x61675e,.13,.55)
          }
          metal.beam(p(i,d,.78,.06),p(i+1,d,.78,.06),.064,0x645346)
          metal.box(u-d*.037,v+.78,z,.16,.23,.09,graphite)
          if(slot%2===0){
            // Хомут с утопленной крепёжной головкой и потёк под ним.
            const q:[XYZ,XYZ,XYZ,XYZ]=[p(i+.064,d,.73,.011),p(i+.12,d,.72,.01),
              p(i+.164,d,.06,.012),p(i+.10,d,.12,.011)]
            if(d<0)q.reverse()
            stone.quad(...q,d<0?[0x697169,0x636965,0x584d45,0x64584d]:[0x64584d,0x584d45,0x636965,0x697169],.49,.71)
            metal.box(u-d*.124,v+.78,z,.065,.114,.071,0x7b7264)
          }
        }else if(a.border==='rail'){
          metal.box(u,v+.52,z,.094,1.04,.094,0x565c59)
          metal.box(u,v+.083,z,.175,.166,.175,graphite)
          if(slot%2===0){
            metal.box(u,v+.86,z,.098,.127,.098,0x83745d)
            metal.beam(p(i,d,.08,.23),p(i,d,.24,.046),.042,graphite)
          }
          for(const h of [.46,1.025])metal.beam(p(i,d,h),p(i+1,d,h),h===.46 ? .037 : .054,h===.46?graphite:zinc)
          if(i===n-1 && routeAt(a.to).span.border!=='rail'){
            const q=p(n,d,.52)
            metal.box(...q,.1,1.04,.1,0x585a52)
          }
        }
        // Вода уходит через редкие решётки, скрытые заподлицо с бетоном.
        if(slot%4===2 && ((slot%8<4)?d<0:d>0)){
          const rim=(k:number,e:number,h:number)=>p(i+k,d,h,e)
          const channelRim:[XYZ,XYZ,XYZ,XYZ]=[rim(.33,.17,.014),rim(.33,.45,.014),rim(.65,.45,.014),rim(.65,.17,.014)]
          if(d>0)channelRim.reverse()
          metal.quad(...channelRim,graphite)
          const recess:[XYZ,XYZ,XYZ,XYZ]=[rim(.358,.21,.019),rim(.358,.407,.019),rim(.619,.407,.019),rim(.619,.21,.019)]
          if(d>0)recess.reverse()
          metal.quad(...recess,0x262925)
          for(let k=0;k<6;k++){
            const l=.368+k*.041
            const bar:[XYZ,XYZ,XYZ,XYZ]=[rim(l,.207,.026),rim(l,.41,.026),rim(l+.013,.41,.026),rim(l+.013,.207,.026)]
            if(d>0)bar.reverse()
            metal.quad(...bar,k===4?0x5e4d3d:0x66706b)
          }
        }
        metal.beam(p(i,d,-.38,-.045),p(i+1,d,-.38,-.045),.1,graphite)
      }
    }
  }

  // Короткий шлюз осмотра. Заслонка и её ход — часть логики подбора.


  // Сеть погасла. На бетонных тумбах остались цоколи, остатки ободка
  // и куски стекла: это обычный металл без эмиссии и отдельных источников.
  const markers=[50,58,70,83,99,113,130,148,165,183,199,215,232,248,263,280,298,317,334,350,366,383,401,417,432,447,464,482,499]
  for(const [index,s] of markers.entries()){
    const {x,y,width,span}=routeAt(s)
    const flat=width>11 && s<streamStart, first=index===0
    const d=s>=82 && s<174 || s>=380 && s<430 ? -1 : 1
    const u=x+d*(flat?1.19:width/2-.133)
    const z=-s
    if(flat){
      metal.box(u,y+.018,z,.28,.036,.34,graphite)
      metal.box(u,y+.039,z,.225,.011,.29,pitch)
      metal.quad([u-.11,y+.046,z+.14],[u-.03,y+.048,z+.14],[u-.08,y+.05,z+.03],[u-.11,y+.05,z+.075],zinc)
      continue
    }
    const h=y+(first ? 1.63 : 1.04)
    metal.box(u,y+(h-y)/2,z,.088,h-y,.111,pitch)
    if(span.border==='wall')metal.box(u+d*.09,h-.27,z,.16,.13,.14,zinc)
    const v=first?u-.44:u, top=first?h+.28:h
    if(first)metal.beam([u,h,z],[v,top,z],.062,graphite)
    metal.box(v,top,z,.29,.26,.17,graphite)
    metal.box(v,top,z+.094,.238,.211,.024,0x101419)
    const k=index%2===0 ? -1 : 1
    metal.beam([v-.134*k,top+.123,z+.099],[v+.088*k,top+.145,z+.117],.021,zinc)
    metal.beam([v+.128*k,top-.12,z+.099],[v+.184*k,top+.047,z+.17],.023,oxide)
    const glass:[XYZ,XYZ,XYZ,XYZ]=[[v-.112*k,top-.09,z+.11],[v-.037*k,top-.09,z+.128],
      [v-.082*k,top+.007,z+.138],[v-.112*k,top+.069,z+.11]]
    if(k<0)glass.reverse()
    metal.quad(...glass,0x788782)
    const end:XYZ=[v+.04*k,top-.21-index%3*.052,z+.149]
    metal.beam([v,top-.025,z+.108],end,.017,pitch)
    metal.beam(end,[v+.086*k,end[1]-.041,z+.142],.009,oxide)
  }
  const lip=routeAt(drain).y
  stone.box(0,lift.bottom-.67,-lift.exit-.23,lift.width,1.31,.45,0x4c5352)
  stone.box(0,lip-.82,-drain+.09,12,1.62,.17,0x3f4544)
}

// Литая шахта стояков. Грани опор привязаны к фасаду, несколько этажей
// коммуникаций подчёркивают высоту, не перегораживая проём между корпусами.
function riser({stone,metal}:Yard,face:number,s:number,d:number,side:number,y:number){
  const u=(inset:number)=>face-side*inset
  stone.box(u(-10),y+9,-s,20,326,d,0x737977,9)
  for(const k of sides){
    const z=-s+k*(d/2-1.6)
    stone.box(u(.74),y+14,z,1.52,311,2.4,0x676b65,7)
    stone.box(u(1.47),y+14,z,.27,311,.71,0x454947,5)
  }
  for(const offset of [-37,-12,12,39,66]){
    const h=y+offset
    stone.box(u(.9),h,-s,2.1,1.58,d-4.1,0x75796f,6)
    metal.box(u(2),h-.54,-s,.12,.19,d-4.5,pitch)
  }
  for(let i=0;i<3;i++){
    metal.box(u(.48),y-6,-s-d/2+4+i*.94,.65,254,.66,i===2?0x584838:graphite)
  }
}

// Узкая стальная лестница от проёма к проёму. Два разнонаправленных марша
// сходятся на одной глубине площадки, а не заканчиваются в теле опоры.
function stairs({metal}:Yard,face:number,s:number,side:number,y:number){
  const u=(inset:number)=>face-side*inset
  const n=15, run=.30, rise=.19, gap=run*n
  const lo=-s+gap/2
  for(let i=0;i<=3;i++){
    const z=lo-(i%2)*gap, dir=i%2===0?1:-1, top=y+i*n*rise
    const out=z+dir*.655
    metal.box(u(.96),top-.10,out,2.01,.20,1.31,0x626963)
    metal.beam([u(1.88),top-.21,out],[u(0),top-1.82,out],.10,graphite)
    metal.box(u(.016),top+1.11,out,.045,2.22,1.16,pitch)
    if(i===1 || i===3)metal.box(u(.13),top+2.26,out,.29,.12,.89,graphite)
    for(const v of [z,z+dir*1.27]){
      metal.box(u(1.79),top+.47,v,.068,.97,.069,oxide)
    }
    metal.box(u(1.79),top+.95,out,.062,.07,1.32,zinc)
    metal.box(u(.89),top+.95,z+dir*1.27,1.82,.07,.07,zinc)
    if(i===3)break
    for(let k=0;k<n;k++){
      const q=top+(k+1)*rise, v=z-dir*(k+.5)*run
      metal.box(u(1.05),q-.039,v,1.56,.078,run,k%5===0?bone:zinc)
      if(k===7)metal.box(u(1.79),q+.43,v,.065,1,.065,graphite)
    }
    for(const inset of [.37,1.71]){
      metal.beam([u(inset),top-.10,z],[u(inset),top+n*rise-.10,z-dir*gap],.116,graphite)
    }
    metal.beam([u(1.79),top+.95,z],[u(1.79),top+n*rise+.95,z-dir*gap],.044,oxide)
  }
}

function arcade({stone,metal}:Yard,s:number,x:number,span:number,top:number){
  // Пролёт, тень опорной балки, расширение подошвы. Между соседними
  // опорами просматривается нижняя эстакада на четыре этажа ниже.
  const length=span+25
  stone.box(x,top+3,-s,length*4,6,9,0x737570,9)
  stone.box(x,top-.69,-s,length*4,1.38,8.35,0x4c4e49,11)
  stone.box(x,top-66,-s,length*4,4.2,6,0x4f5655,9)
  for(const side of sides){
    for(const q of [0,1]){
      const u=x+side*(span*.5+q*length+5)
      stone.box(u,top-104,-s,10,205.6,7.4,0x747974,10)
      stone.box(u,top-5,-s,12,7.5,8,0x5c615d,9)
      stone.box(u,top-8.5,-s,13,.44,8.4,0x868372,7)
      metal.box(u,top-80,-s+3.75,.69,142,.31,graphite)
    }
  }
}

function flex({metal}:Yard,a:XYZ,b:XYZ,sag:number,r:number){
  let prev=a
  for(let i=1;i<=9;i++){
    const t=i/9
    const at:XYZ=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-4*t*(1-t)*sag,a[2]+(b[2]-a[2])*t]
    metal.beam(prev,at,r,pitch)
    prev=at
  }
}

// Вторая площадь: нижняя часть водоприёмника нависает кольцами над
// проходом. Центр пуст, сквозь шахту попадают дождь и свет грозы.
function intake({stone,metal}:Yard){
  const y=routeAt(303).y, n=20
  const p=(k:number,r:number,h:number):XYZ=>{
    const a=2*Math.PI*k/n
    return [11+Math.sin(a)*r,y+h,-303+Math.cos(a)*r]
  }
  for(let i=0;i<n;i++){
    for(const [r,r2,h,h2,col] of [
      [11,11,7,30,0x464e4c], [11,14,7,7,0x383d3a],
      [14,14,7,10,0x888878], [14,17,10,10,0x464842],
      [17,17,10,47,0x6a726f], [17,26,47,47,0x292f33],
      [26,26,47,152,0x79837e],
    ]){
      const shape:[XYZ,XYZ,XYZ,XYZ]=[p(i,r,h),p(i+1,r,h),p(i+1,r2,h2),p(i,r2,h2)]
      if(r===11 && r2===11)shape.reverse()
      stone.quad(...shape,col,1,(Math.abs(h-h2)+Math.abs(r-r2))/5)
    }
    metal.beam(p(i,13.89,6.97),p(i+1,13.89,6.97),.13,graphite)
    metal.beam(p(i,11.02,6.91),p(i+1,11.02,6.91),.12,i%3 ? bone : oxide)
    if(i%2===0){
      metal.beam(p(i,14.07,8.61),p(i+.49,14.07,8.61),.129,0xf0a25d)
      metal.beam(p(i,13.81,6.87),p(i,11,6.87),.15,zinc)
    }
    if(i%2===1){
      metal.beam(p(i,17.1,10.1),p(i,17.1,46.9),.43,graphite)
      metal.beam(p(i,17.1,10.1),p(i,14.05,7.12),.37,oxide)
    }
  }
  for(const side of sides){
    const u=11+side*25
    stone.box(u,y,-303,6.8,253,9,0x5a605b,7)
    stone.box(u,y+15,-303,8,3,10,0x828279)
    metal.beam([u,y+16,-303],[11+side*16,y+11,-303],.92,oxide)
  }
}

// Каскад у водосброса. Каждый излив начинается на губе собственного
// фартука. Столбы обрываются выше подводной трубы следующей локации.
function spillway({stone,metal}:Yard){
  for(const k of sides){
    for(let i=0;i<4;i++){
      const x=k*(13+5*i),top=10+7*i,z=-482-18*i,depth=12+i%2
      stone.box(x+k*10,top-30,z,14,58,16.3,0x686f6f,8)
      stone.box(x+k*8,top-1,z,16,2,depth,0x848786,5)
      stone.box(x+k*11,top+21,z,9,39,depth,0x485453,6)
      stone.box(x+k*1.3,top-.6,z,3.1,.38,depth+.34,0x555452,4)
      for(const side of sides){
        stone.box(x+k*7.69,top-3.5,z+side*(depth/2+.63),15,56,1.1,0x707874,6)
        metal.box(x+k*.21,top-4,z+side*(depth/2+.63),.69,53,.28,graphite)
      }
      if(i<2){
        for(const h of [-14,-26,-35]){
          stone.box(x+k*3,h,z,2.5,1.4,16,0x646e6a,5)
          metal.box(x+k*1.6,h+.28,z,.48,.41,16,oxide)
        }
      }
    }
    stone.box(k*17,-7,-563,19,71,16,0x545d5c,9)
    stone.box(k*17,27.5,-561,18,3,18,0x89908d,7)
    stone.box(k*17,62,-561,22,57,9,0x5d6866,9)
  }
}

// Приёмный мост: снизу видны опорные башмаки и крошечный
// человеческий проход. Между кабелями можно заметить сдвиг дальних пилонов.
function transfer(kit:Yard){
  const {stone,metal}=kit
  const y=routeAt(137).y
  const z=-143
  stone.box(-13,y+11,z,42.4,6.6,4.7,0x69746f,7)
  stone.box(-13,y+7.61,z,43.2,.3,4.86,0x484b46,7)
  stone.box(-13,y+8.64,z+2.86,42.5,.4,1.58,0x7f8277,7)
  for(const x of [-32,-25,-18,-11,-4,3]){
    metal.box(x,y+9.13,z+3.6,.071,1.15,.071,zinc)
    metal.box(x,y+11.5,z+2.37,1.07,5.51,.44,0x41423c)
    metal.beam([x,y+8.44,z+3.4],[x,y+7.24,z+.4],.142,graphite)
  }
  metal.box(-13,y+9.7,z+3.6,42,.059,.071,zinc)
  // Оборванную кабельную трассу подхватили поперечиной.
  for(let i=0;i<4;i++){
    const anchor:XYZ=[-10+i*.29,y+7.37,z+1.12]
    flex(kit,[-34,y+10+i*.51,z+12-i*.48],anchor,3.8+i*.49,.079+i*.018)
    flex(kit,anchor,[8,y+7+i*.24,z+11+i*.84],1.6+i*.58,.07)
  }
  metal.box(-9.57,y+7.39,z+1.12,2.1,.38,.76,oxide)
  // Второй пролет служит рамой силуэта на пустой стороне площади.
  for(const d of sides){
    const u=-13+16.68*d
    stone.box(u,y-1.6,-132,1.04,3.09,12,0x616555)
    metal.box(u,y+4.62,-132,.63,14.9,.61,graphite)
    metal.beam([u,y+12,-132],[d>0?8:-34,y+24,-143],.26,graphite)
    for(const delta of [-.57,.57]){
      const x=u+delta
      metal.box(x,y+4.62,-132,.19,14.9,.19,0x726857)
      for(const h of [1,2.1,7.44,11.02]){
        metal.box(u+delta/2,y+h,-132,.76,.128,.81,oxide)
      }
    }
  }
}

// Подвесы наружных шин вдоль краёв пролёта: вблизи видны хомуты,
// вдали — непрерывная вертикаль. Один пучок прижат к ферме, второй провисает.
function feeds(kit:Yard){
  const {metal}=kit
  for(const [s,k,span] of [[81,1,1],[103,-1,2],[165,1,1],[226,-1,2],[249,1,2],[271,-1,1],[332,1,1],[395,-1,1],[422,1,2]]){
    const {x,y,width}=routeAt(s)
    const u=x+k*(width/2+1.82),z=-s
    metal.box(u-k*.98,y-.52,z,2.68,.64,.76,graphite)
    metal.box(u,y+.66,z,.66,3.61,.71,0x555748)
    for(let i=0;i<2+span;i++){
      const v=z+(i-1)*.52
      metal.box(u,y-8,v,.19,170,.19,i===1?oxide:graphite)
    }
    for(const h of [-14,-4,.64,2.38,4,9,24,51]){
      metal.box(u,y+h,z+(.26*(span-1)),.42,.23,(2+span)*.52,0x706557)
    }
    metal.box(u-k*.37,y+1.65,z,.1,.79,.53,oxide)
    metal.box(u-k*.44,y+1.65,z,.05,.22,.35,0xd1a365)
    // Наклонный держатель передаёт вес узла на нижнюю полку моста.
    metal.beam([u,y-2.26,z],[u-2.36*k,y-1.06,z],.119,graphite)
    if(span===2){
      const other=routeAt(s+8), v=other.x+k*(other.width/2+1.82)
      flex(kit,[u,y+4,z],[v,y+11,z-8],3.72,.078)
      metal.box(v,y+6.6,z-8,.18,66,.18,pitch)
    }
  }
}

function drums({metal}:Yard){
  // Смотровые люки старых насосов: замкнутые фланцы заподлицо с
  // покрытием, не отдельные предметы посреди играбельной площади.
  for(const [s,x] of [[132,-19],[132,-7],[303,4],[303,18]]){
    const y=routeAt(s).y
    const p=(j:number,r:number,h:number):XYZ=>[x+Math.sin(j*Math.PI/12)*r,y+h,-s+Math.cos(j*Math.PI/12)*r]
    for(let j=0;j<24;j++){
      metal.quad(p(j,1.66,.018),p(j+1,1.66,.018),p(j+1,1.46,.045),p(j,1.46,.045),j%3===0?oxide:zinc)
      metal.quad(p(j,1.46,.045),p(j+1,1.46,.045),p(j+1,1.42,.025),p(j,1.42,.025),pitch)
      metal.quad(p(j,1.42,.025),p(j+1,1.42,.025),p(j+1,.11,.025),p(j,.11,.025),0x3e4543)
      if(j%2===0)metal.box(...p(j,1.56,.048),.083,.058,.083,pitch)
    }
    for(let i=-5;i<=5;i++){
      metal.box(x+i*.226,y+.039,-s,.12,.028,2*Math.sqrt(1.33**2-(i*.226)**2),0x626963)
    }
  }
}

// Обломанные консоли под трассой питания. Концы кабелей и дуга используют
// ту же разметку, что и крепления, включая участки с перепадом высоты.
// Стороны выбраны по видимости из-за поворота. На площадях пробивает
// у входа и выхода, не уводя к дальнему краю; последний узел над сливом.
export const faults=[
  [58,-1],[78,1],[101,1],[115,-1],[147,-1],[168,-1],[190,-1],
  [211,-1],[233,1],[254,-1],[272,-1],[289,-1],[321,1],[344,1],
  [364,-1],[385,1],[407,1],[427,-1],[450,-1],[476,1],[drain-4,1],
].map(([s,side],i)=>{
  const p=routeAt(s)
  const x=p.x+side*(p.width*.5-.85), y=p.y+2.18+.31*(i%4)
  return {x,y,z:-s,side}
})

function conduits(metal:Yard['metal']){
  for(const [index,{x,y,z,side}] of faults.entries()){
    const mount=x+side*1.27
    metal.box(mount,y-.21,z,.25,7.8,.29,graphite)
    metal.box(x+side*.46,y+3.46,z,1.98,.18,.28,zinc)
    metal.beam([mount,y+2.33,z],[x,y+3.43,z],.085,oxide)
    metal.box(x,y+3.17,z,.85,.58,.41,graphite)
    // Только лицевые грани решётки и полосы на стойке: весь каньон
    // вместе с новыми обрывами по-прежнему помещается в два меша.
    const inset=(u:number,v:number,w:number,h:number,t:number,c:number)=>{
      metal.quad([u-w,v-h,t],[u+w,v-h,t],[u+w,v+h,t],[u-w,v+h,t],c)
    }
    inset(x,y+3.16,.345,.195,z+.217,pitch)
    for(let i=0;i<4;i++)inset(x,y+3.03+.086*i,.31-.023*i,.019,z+.233,zinc)
    inset(mount,y-.21,.044,3.8,z+.156,oxide)
    metal.box(mount,y+.12,z,.47,.12,.34,zinc)
    if(index%4===1){
      // На каждой четвёртой опоре остался вводной ящик. Сколотые
      // изоляторы и петля кабеля читаются в боковом свете от пробоя.
      const u=mount, h=routeAt(-z).y+1.53
      metal.box(u,h,z+.19,.52,.76,.31,0x535748)
      inset(u,h,.227,.334,z+.351,0x242827)
      inset(u,h,.213,.318,z+.357,0x706d58)
      for(let j=0;j<4;j++)inset(u,h-.14-j*.038,.137,.011,z+.362,pitch)
      inset(u,h+.11,.11,.088,z+.362,0x332a24)
      inset(u,h+.117,.087,.063,z+.365,bone)
      inset(u-.018,h+.108,.058,.011,z+.369,oxide)
      for(const d of sides){
        const v=u+.142*d
        inset(u+.18*d,h+.281,.014,.013,z+.364,pitch)
        const fins=d===side ? 3 : 2
        metal.box(v,h+.51,z+.2,.052,.29,.052,pitch)
        for(let j=0;j<fins;j++)metal.box(v,h+.433+j*.069,z+.2,.122,.034,.122,j===1?0x75634f:bone)
        metal.beam([v,h+.645,z+.2],[v+d*.08,h+.78,z+.21],.026,oxide)
      }
      const loop:XYZ[]=[[u+.13*side,h-.37,z+.21],[u+.12*side,h-.73,z+.23],
        [u-.06*side,h-.86,z+.29],[u-.28*side,h-.78,z+.34],
        [u-.32*side,h-.53,z+.33],[u-.15*side,h-.37,z+.21]]
      for(let i=1;i<loop.length;i++)metal.beam(loop[i-1],loop[i],.039,pitch)
    }
    // Из развороченной коробки свисают две петли с оголённым концом.
    const wire:XYZ[]=[[x-.25,y+2.9,z],[x-.29,y+2.2,z+.03],
      [x+.05*side,y+1.49,z+.19],[x+.07,y+.61,z+.08],[x,y+.10,z],[x,y,z]]
    for(let i=1;i<wire.length;i++)metal.beam(wire[i-1],wire[i],i===5 ? .021 : .045,i===5 ? oxide : pitch)
    metal.beam([x+.23,y+2.9,z],[x+.39,y+1.62,z+.14],.032,pitch)
    metal.beam([x+.39,y+1.62,z+.14],[x+.28,y+.87,z+.17],.031,graphite)
    metal.beam([x+.28,y+.87,z+.17],[x+.11,y+.65,z+.33],.016,oxide)
    metal.beam([mount,y-3.8,z],[x,routeAt(-z).y-.35,z],.085,zinc)
  }
}

// A broken orbital lance sunk into a buttress beside the second open deck.
function lance({metal,stone}:Yard){
  stone.box(-25,-10,-343,15,212,22,0x535862)
  for(const y of [-23,-15,-7,1,9])stone.box(-17,y,-343,2,1.3,20,0x687179)
  const axis=(t:number,r:number,a:number):XYZ=>[-21+54*t-r*.47*Math.sin(a),-24+16*t+r*.87*Math.sin(a),-342+2*t+r*Math.cos(a)]
  for(let strand=0;strand<2;strand++){
    const p=(u:number)=>axis(u,.72+Math.max(0,u-.77)*19,u*16+strand*Math.PI)
    for(let i=0;i<32;i++){
      const u=i/32
      metal.beam(p(u),p((i+1)/32),.63*(1-.83*Math.max(0,(u-.82)/.18)),strand?0xc04527:0x912515)
    }
  }
  for(const t of [.09,.11,.14,.67,.7,.73])metal.beam(axis(t,0,0),axis(t+.012,0,0),1.42,0x67221c)
  for(const sign of [-1,1])metal.beam(axis(.12,0,0),axis(.27,4.7,sign*1.57),.48,0xb63b25)
}
export function canyon(kit:Yard){
  lance(kit)
  conduits(kit.metal)
  transfer(kit)
  feeds(kit)
  drums(kit)
  const {stone,metal}=kit
  const y=lift.bottom
  // Из горловины видна узкая полоса неба. Справа — первый доступный глазу
  // человеческий масштаб; следующий пролёт больше этого блока целиком.
  riser(kit,7.7,66,33,1,y)
  riser(kit,-8.6,58,23,-1,y)
  stairs(kit,7.7,66,1,y-1.5)
  for(const i of [0,1,2]){
    stone.box(0,y+7+i*2,-52-i*4,20,.96,2.1,0x737570,6)
    flex(kit,[-8.6,y+5+i,-61],[7.7,y+6+i,-69],1.66+i*.43,.065)
  }
  arcade(kit,94,-5,38,y+24)
  riser(kit,8,131,43,1,y)
  riser(kit,-34,126,30,-1,y)
  // Центральное ядро уводит путь влево, в распределительную галерею.
  const gallery=routeAt(192).x
  riser(kit,gallery+22,184,54,1,y+4)
  riser(kit,gallery-6,192,43,-1,y+4)
  for(let i=0;i<4;i++){
    const z=-179-i*8
    stone.box(gallery+8,y+10,z,30,1.27,3,0x646965,7)
    metal.box(gallery+8,y+9.28,z,29,.28,1.31,graphite)
    metal.box(gallery,y+9.01,z-.2,4.13,.37,1.05,pitch)
    // Сорванные линейные светильники с обрывками кабеля.
    for(const side of sides){
      const x=gallery+side*1.69
      metal.box(x,y+8.85,z-.2,.39,.16,.93,graphite)
      metal.beam([x,y+8.83,z-.21],[x-side*(.25+i*.06),y+8.33-i*.32,z+.02],.046,pitch)
      metal.beam([x,y+8.83,z+.19],[x-side*.66,y+8.7-i*.23,z+.19],.057,zinc)
    }
  }
  stairs(kit,gallery+22,193,1,y+.69)
  // Двойной подвесной переход. Магистрали висят между парами фундаментов.
  arcade(kit,230,-18,43,y+13)
  arcade(kit,272,-9,50,y+30)
  for(const d of sides){
    const x=-13+d*11
    stone.box(x,y-42,-258,5.5,172,10.3,0x69716c,8)
    stone.box(x,y+21,-258,6.1,3.1,11,0x7d7e6e)
    metal.box(x-d*2.7,y+6,-258,.64,73,3,pitch)
    for(const off of [-2,0,2]){
      flex(kit,[-18+d*26,y+13,-230+off],[x,y+21,-258+off],7.2+off*.45,.17)
      flex(kit,[x,y+21,-258+off],[-9+d*30,y+29,-272+off],6.9+off*.45,.17)
    }
  }
  intake(kit)
  const east=routeAt(369).x
  riser(kit,routeAt(346).x-9,351,32,-1,y+6)
  riser(kit,east+7,365,45,1,y+6)
  stairs(kit,east+7,369,1,y+4)
  arcade(kit,401,12,51,y+28)
  riser(kit,8.4,446,19,1,-17)
  riser(kit,-16,438,21,-1,-17)
  for(const d of sides){
    const x=d*8.6
    stone.box(x,-90,-470,3,154,7,0x656969,6)
    metal.box(x,-20,-466.4,1.43,14,.22,graphite)
  }
  stone.box(0,-11.8,-470,21,3.3,7,0x717672,7)
  spillway(kit)
  // Дальняя стена из одинаковых пилонов. Высота определяется положением
  // магистрали; разрывы оставляем у двух раскрытий маршрута.
  for(const d of sides){
    for(let j=0;j<15;j++){
      if(j===2 || j===7 || j===8)continue
      const x=d*(82+(j%3)*9),z=-(61+31*j+d*8)
      stone.box(x,1,z,26,325,27,0x687470,13)
      stone.box(x-d*13,1,z-6,1.76,340,5,0x4d5650,8)
      for(const h of [-38,26])stone.box(x-d*9,h,z,16,3,31,0x797d74,6)
    }
  }
}
