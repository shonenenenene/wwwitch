import type { Batch, XYZ } from '../batch'
import { print } from './garagePrints.ts'
import { dark, drum, iron } from './machinery.ts'

const body=0xbbbcae, top=0xd4d3bc, graphite=0x303a39, trim=0x668686
const deck=1.001

// Матовое лабораторное стекло. Холодные грани и узкий блик вместо прозрачности:
// колбы должны читаться и на фоне светлой обшивки, и на фоне тумана.
function flask(m:Batch,x:number,z:number,scale:number,liquid:number){
  const foot=deck+.006
  const ring=(i:number,r:number,h:number):XYZ=>[
    x+scale*r*Math.sin(i*Math.PI/5),foot+scale*h,z+scale*r*Math.cos(i*Math.PI/5),
  ]
  const profile=[[.056,0],[.062,.009],[.045,.061],[.043,.065],[.019,.133],[.018,.19],[.023,.193]]
  for(let i=0;i<10;i++){
    for(let j=1;j<profile.length;j++){
      const [r,h]=profile[j-1],[nr,nh]=profile[j]
      const tint=i===5 ? 0xbecbc0 : j===2 ? liquid : j===3 ? 0xc3cbb3 : i%5<2 ? 0x4f635d : 0x7d9690
      m.quad(ring(i,r,h),ring(i+1,r,h),ring(i+1,nr,nh),ring(i,nr,nh),tint)
    }
  }
  drum(m,1,x,foot+.197*scale,z,.023*scale,.009*scale,0xb6bbb2,dark)
  for(let i=0;i<5;i++){
    const h=.025+i*.015
    m.box(x,foot+h*scale,z-(.066-h*.317)*scale,(i%2 ? .014 : .026)*scale,.002,.003,0xe6e1ca)
  }
}

function samples(m:Batch,x:number,z:number){
  // Резиновая подкладка и короткая подставка с тремя кюветами и пустым гнездом.
  m.box(x+.499,deck+.003,z+.009,.345,.006,.472,0x394643)
  flask(m,x+.417,z+.116,1.13,0x985e2e)
  flask(m,x+.589,z+.116,.99,0x4c7773)
  m.box(x+.5,deck+.019,z-.098,.223,.028,.093,0x866347)
  for(let i=0;i<4;i++){
    const u=x+.429+i*.047
    m.box(u,deck+.034,z-.098,.028,.004,.028,graphite)
    if(i===2)continue
    m.box(u,deck+.066,z-.098,.023,.064,.023,0xb4ccc4)
    m.box(u,deck+.055,z-.098,.024,.039,.024,[0xad6931,0x788b76,0,0x45736a][i])
    m.box(u,deck+.098,z-.098,.021,.002,.021,0x627674)
    m.box(u+.008,deck+.07,z-.111,.003,.05,.002,0xcfd4bd)
  }
}

// Настольный GENESYS 20: отдельная крышка отсека образца слева, справа —
// наклонная мембранная клавиатура и двухстрочный ЖК-дисплей, а не стекло печи.
export function spectrophotometer(m:Batch,posters:Batch,x:number,z:number) {
  const b=m.box.bind(m)
  const u=x+.081
  for(const s of [-1,1])for(const q of [-1,1])b(u+s*.175,1.011,z+q*.17,.041,.02,.041,dark)
  b(u,1.039,z,.448,.038,.436,graphite)
  b(u,1.079,z,.452,.053,.445,body)
  b(u,1.165,z+.133,.452,.119,.179,body)
  // Верхний скос под клавиатуру. У двух боковых граней противоположный обход.
  const a:XYZ=[u-.226,1.1055,z-.2225],c:XYZ=[u+.226,1.1055,z-.2225]
  const p:XYZ=[u-.226,1.2245,z+.0435],q:XYZ=[u+.226,1.2245,z+.0435]
  m.quad(c,a,p,q,top)
  m.quad(a,[a[0],a[1],p[2]],p,p,0x979e94)
  m.quad(c,q,q,[c[0],c[1],q[2]],0x818b80)
  for(const s of [-1,1])for(let i=0;i<7;i++)
    b(u+s*.226,1.16,z+.073+i*.018,.003,.065,.006,iron)
  const face=(dx:number,dz:number,dy=.003):XYZ=>[x+dx,1.1055+(dz+.2225)*.119/.266+dy,z+dz]
  m.patch(face(.006,-.098),[-.226,0,0],[0,.087,.194],[0,0,0,0],graphite)
  posters.patch(face(.006,-.099,.005),[-.201,0,0],[0,.043,.096],print.spectro)
  posters.patch(face(.006,-.024,.005),[-.103,0,0],[0,.014,.031],print.genesys)
  // Плотно закрытая крышка кюветного отделения, шарнир и выступ для пальца.
  m.patch(face(.213,-.102),[-.157,0,0],[0,.092,.206],[0,0,0,0],graphite)
  m.patch(face(.213,-.102,.006),[-.147,0,0],[0,.0876,.196],[0,0,0,0],trim)
  b(x+.213,1.207,z-.003,.137,.018,.016,iron)
  b(x+.213,1.133,z-.194,.083,.012,.022,0x333e3e)
  b(x+.213,1.142,z-.194,.071,.009,.027,0x96a3a0)
  b(x+.208,1.071,z+.225,.05,.026,.026,dark)
  samples(m,x,z)
}
