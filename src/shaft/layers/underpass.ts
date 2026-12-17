import type { Kit } from '../architecture'
import type { XYZ } from '../batch'
import { exit, sections } from '../route.ts'
import { intake, pipeMouth, swimProfile } from '../swim.ts'
import { pumpRooms } from './turbine.ts'

const ring=[[-1,-.68],[-.68,-1],[.68,-1],[1,-.68],[1,.68],[.68,1],[-.68,1],[-1,.68]]
const iron=0x304042, trim=0x697f7e, enamel=0x87f9fa, oxide=0x975e3c
function section(s:number){
  const {x,eye,half,rise}=swimProfile(s)
  const point=(u:number,v:number,pad=0):XYZ=>[
    x+u*(half-pad),eye+v*((v<0 ? Math.max(rise,1.7) : rise)-pad),-s,
  ]
  const edge=(i:number,pad=0)=>point(ring[i%8][0],ring[i%8][1],pad)
  return {point,edge}
}

// Узкая труба разрывается над двумя насосными залами размером с ущелье.
// По бокам за решёткой можно различить дальние коллекторы и колёса.
// Вариация шага задаётся подводными шлюзами, а не случайным разбросом.
function shell({stone,metal,white}:Kit){
  for(const span of sections){
    if(span.s<intake || span.s>=exit)continue
    const tube=span.s<pipeMouth
    const steps=Math.ceil((span.to-span.s)/(tube?3.9:10))
    for(let i=0;i<steps;i++){
      const s=span.s+i*(span.to-span.s)/steps,t=span.s+(i+1)*(span.to-span.s)/steps
      const a=section(s),b=section(t)
      const open=s>=841
      const window=!tube && ((s>=592 && s<689) || (s>=727 && s<799))
      for(let j=0;j<8;j++){
        // В последнем наклонном лотке вместо потолка — поверхность воды.
        if(open && j>=4 && j<=6)continue
        const along=j===3 || j===7
        const face=j===1 || j===5
        const voidBelow=!tube && s<822 && j===1
        const grate=voidBelow || (window && (along || j===5))
        const p=a.edge(j),q=a.edge(j+1),r=b.edge(j+1),u=b.edge(j)
        const w=Math.hypot(q[0]-p[0],q[1]-p[1])
        if(!grate){
          const dark=tube ? 0x384442 : 0x3e5557
          const color=along ? (i%3===0?0x74837e:0x606f6b) : face ? (j===1?0x707b70:dark) : 0x4c5f60
          stone.quad(p,q,r,u,color,w/5,(t-s)/5)
        }else{
          // Крупноячеистый защитный каркас показывает реальный предел хода.
          for(let k=1;k<5;k++){
            const l=j===3?1:-1
            const d=.68*(k/2-1)
            const f=along?l:d, g=along?d:j===1?-1:1
            metal.beam(a.point(f,g),b.point(f,g),k===2?.077:.045,iron)
          }
          if(i%2===0)metal.beam(p,r,.096,0x3f5154)
          else metal.beam(q,u,.096,0x3f5154)
        }
        const rib=tube?.086:.17
        metal.beam(p,q,rib,i%3===0?trim:iron)
        metal.beam(p,u,tube?.059:.12,iron)
        if(tube){
          metal.beam(a.edge(j,-.04),a.edge(j+1,-.04),.123,0x485753)
          metal.beam(a.edge(j,.075),a.edge(j+1,.075),.027,0x798985)
        }
      }
      for(const sign of [-1,1]){
        // Оптоволокно и обжатая труба следуют за осью даже на повороте.
        metal.beam(a.point(sign,-.57,.14),b.point(sign,-.57,.14),.12,oxide)
        metal.beam(a.point(sign,-.49,.12),b.point(sign,-.49,.12),.055,0x889488)
        if(tube){
          metal.beam(a.point(sign,.42,.12),b.point(sign,.42,.12),.086,trim)
          metal.beam(a.point(sign,.34,.14),b.point(sign,.34,.14),.048,iron)
        }
        if(!open || s<860){
          const h=tube?.61:.24
          const v=a.point(sign,h,.09)
          const light=a.point(sign,h,.208)
          metal.beam(v,[v[0],v[1]-.14,v[2]-.87],.17,iron)
          if((i%2===0 || sign>0) && (!window || sign>0 || s>770)){
            metal.beam(light,[light[0],light[1]-.14,light[2]-.87],.082,enamel)
            white.push([light[0]-.1*sign,light[1]-.07,light[2]-.42])
          }
        }
        if(!tube && s<841){
          // Вода за сеткой видна на десятки метров вниз. Лестница старой
          // галереи и несколько потухших окон дают точку отсчёта масштаба.
          const [x,y,z]=a.point(sign,-1)
          const pole=x+sign*3.1
          stone.box(pole,y-55,z,3.8,107,3.6,0x46514f,8)
          if(i%2===0){
            metal.box(pole-sign*2.13,y-48,z,.59,86,.49,0x83533c)
            for(let f=0;f<3;f++){
              metal.box(pole-sign*1.98,y-12-f*16,z,.32,.6,3.8,trim)
              if(f===0)white.push([pole-sign*2.5,y-12,z])
            }
          }
        }
      }
    }
  }
}

function discharge({stone,metal,red}:Kit){
  // Поток пробивает скруглённое основание короны. Вход и выход оставлены пустыми.
  for(let i=0;i<32;i++){
    const a=2*Math.PI*i/32
    const x=25*Math.sin(a),z=-525+25*Math.cos(a)
    if(Math.abs(x)<10 && z>-525)continue
    stone.box(x,-45,z,4.75,19,4.75,0x5d686a,6)
    stone.box(x,-35,z,4.94,1.3,4.94,0x797b75,6)
    metal.box(x,-50,z,4.96,.6,4.96,iron)
    if(i%2===0)red.push([x,-34.18,z])
  }
}

function abyss({stone,metal,red,white}:Kit){
  // Шахты по обе стороны от сетчатого коллектора. Разреженные огни на
  // следующих ярусах уходят во мрак; сплошной горизонтальной дороги нет.
  for(const [s,x] of [[638,20],[760,-19]]){
    const side=s===638?-1:1
    for(const dir of [-1,1]){
      const flank=x+dir*56
      for(let i=-2;i<=2;i++){
        const z=-s+i*20
        stone.box(flank,-107,z,11,214,11,0x546362,12)
        stone.box(flank-dir*5.7,-88,z,1.12,156,5.2,0x3e504d)
        for(let level=0;level<4;level++){
          const y=-35-level*28
          stone.box(flank-dir*5.9,y,z,4.2,1.7,20.1,0x687977)
          metal.box(flank-dir*7.42,y+1.1,z,.45,.67,11.3,0x39464a)
          if((i+level)%3===0)red.push([flank-dir*7.98,y+1.5,z])
        }
      }
    }
    for(const drop of [0,22,44]){
      metal.beam([x-51,-103-drop,-s-16],[x+51,-103-drop,-s-16],1.2,0x4b5957)
      stone.box(x,-105-drop,-s-16,106,2.1,7,0x43504f,6)
      white.push([x+side*11,-102-drop,-s-16])
    }
    // Старая подвесная кабина, оборвавшийся трос, оранжевая рама.
    const u=x+side*32,v=-s-11
    stone.box(u,-68,v,6.1,4.9,5.7,0x604e40)
    for(const j of [-1,1]){
      metal.box(u+j*3,-67.35,v,.44,1.4,4.4,0x172327)
      metal.box(u+j*3,-69.3,v,.47,.47,5.85,oxide)
      metal.beam([u+j*2.3,-65.6,v],[u+j*2,-19,v],.082,iron)
    }
    metal.box(u,-65.47,v,6.75,.41,6.25,trim)
    white.push([u-side*3.2,-66.1,v])
  }
}

export function submerged(kit:Kit){
  discharge(kit)
  shell(kit)
  abyss(kit)
  pumpRooms(kit)
}
