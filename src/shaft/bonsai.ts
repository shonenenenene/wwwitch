import { Vector3 } from 'three'
import type { Batch, XYZ } from './batch'
import { randomSequence } from './random.ts'

type Knot = [x:number, y:number, z:number, radius:number]
const tau = Math.PI*2
const bark = [0x493c30,0x64513c,0x473b30,0x7d6449,0x594636,0x392f27,0x554437,0x45372d,0x6a543f,0x4c3a2f]
const needles = [0x2d4032,0x3b5139,0x51683f,0x697f4a,0x849558,0xa0ac68]

export function bonsai(leaves: Batch, x: number, z: number, copper: number) {
  const rand = randomSequence(117)
  const point = (a:number, b:number, c:number): XYZ => [x+a,b,z+c]

  // Ствол и ветви с общими сечениями. Перенос оси вдоль изгибов сохраняет
  // непрерывные борозды коры даже на почти горизонтальных участках.
  function limb(path:Knot[], crown?:[rx:number,rz:number,h:number], finish?:'cut'|'wired') {
    const centers = path.map(([a,b,c])=>new Vector3(x+a,b,z+c))
    const side = new Vector3(0,0,1)
    const rings = centers.map((center,k)=>{
      const prev=centers[Math.max(0,k-1)], next=centers[Math.min(k+1,path.length-1)]
      const axis=next.clone().sub(prev).normalize()
      side.addScaledVector(axis,-axis.dot(side)).normalize().applyAxisAngle(axis,.13)
      const u=side.clone(), v=axis.clone().cross(u), r=path[k][3]
      return (t:number,scale=1,offset=0):XYZ => center.clone()
        .addScaledVector(u,r*scale*Math.cos(t)).addScaledVector(v,r*scale*Math.sin(t))
        .addScaledVector(axis,offset).toArray()
    })
    const sides=path[0][3]>.14 ? 10 : 6
    const rims=rings.map(ring=>Array.from({ length:sides },(_,j)=>ring(tau*j/sides,j%2 ? 1 : .86)))
    for(let k=1;k<rings.length;k++) {
      for(let j=0;j<sides;j++) {
        const n=(j+1)%sides
        leaves.quad(rims[k-1][j],rims[k][j],rims[k][n],rims[k-1][n],bark[j])
      }
    }
    if(crown) {
      const [a,b,c]=path[path.length-1]
      pad(a,b,c,...crown,centers[path.length-2].toArray())
    }
    if(finish==='cut') {
      const end=rings.length-1, ring=rings[end]
      const inner=(i:number)=>ring(tau*i/sides,.71,-.012)
      for(let j=0;j<sides;j++) {
        leaves.quad(rims[end][j],rims[end][(j+1)%sides],inner(j+1),inner(j),0xa7825a)
        leaves.planarTriangle(inner(j),inner(j+1),ring(0,.15,-.015),0x6e5138,1)
      }
    }
    if(finish==='wired') {
      // Провод повторяет реальный конус ветви, а не цилиндр вокруг вертикали.
      let prev=rings[0](0,1.04)
      for(let k=1;k<rings.length;k++) {
        for(let i=1;i<=16;i++) {
          const t=tau*i/16, a=rings[k-1](t,1.04), b=rings[k](t,1.04)
          const next:XYZ=[a[0]+(b[0]-a[0])*i/16,a[1]+(b[1]-a[1])*i/16,a[2]+(b[2]-a[2])*i/16]
          leaves.beam(prev,next,.012,copper)
          prev=next
        }
      }
    }
  }

  limb([[-.17,.35,0,.49],[-.2,.69,.02,.4],[-.46,1,.09,.31],[-.41,1.23,.07,.29],
    [.09,1.62,-.13,.23],[.31,1.87,-.16,.22],[.26,2.1,-.05,.2],[-.23,2.53,.1,.16],
    [-.28,2.76,.13,.14],[.26,3.16,.03,.095],[.42,3.36,.1,.073],[.16,3.81,.06,.036]],[.97,.86,.35])
  // Расходящиеся по грунту лапы и два заросших спила.
  for(let i=0;i<9;i++) {
    const t=tau*i/9, len=.75+rand()*.21
    limb([[-.27,.83,.03,.165],[-.22+.41*Math.cos(t),.66,.35*Math.sin(t),.13],
      [-.17+.59*Math.cos(t+.21),.566,.55*Math.sin(t+.21),.084],
      [-.13+len*Math.cos(t),.50,len*.91*Math.sin(t),.031]])
  }
  limb([[-.39,1.11,.07,.19],[-.67,1.24,.24,.14],[-.76,1.4,.29,.108]],undefined,'cut')
  limb([[.29,1.89,-.14,.14],[.46,2,-.37,.095],[.49,2.13,-.45,.078]],undefined,'cut')

  // Каждая подушка опирается на свою развилку; крона видна с обеих дорожек.
  limb([[.08,1.64,-.11,.164],[-.51,1.92,-.16,.126],[-.95,1.96,.07,.096],[-1.38,2.24,.17,.071],[-1.50,2.47,.16,.038]],[.88,.72,.37],'wired')
  limb([[-.95,1.96,.07,.078],[-1.03,2.23,-.46,.06],[-1.28,2.58,-.68,.026]],[.63,.53,.31])
  limb([[.26,2.06,-.06,.146],[.76,2.37,.05,.101],[1.23,2.46,.26,.081],[1.44,2.88,.18,.04]],[.81,.78,.39])
  limb([[.76,2.37,.05,.078],[1.04,2.4,-.54,.065],[1.11,2.67,-1,.026]],[.71,.63,.29])
  limb([[-.21,2.53,.09,.119],[-.31,2.67,.66,.085],[.06,2.82,1.02,.054],[.11,2.98,1.2,.03]],[.89,.58,.36])
  limb([[-.29,2.74,.11,.105],[-.82,3.01,.36,.076],[-1.09,3.3,.5,.031]],[.77,.71,.33])
  limb([[.25,3.15,.03,.074],[-.36,3.23,-.64,.06],[-.41,3.46,-.91,.033]],[.76,.53,.35])
  limb([[.37,3.34,.1,.061],[.88,3.35,.43,.042],[1.02,3.53,.52,.025]],[.51,.58,.28])

  // У подушек плотный тёмный низ и неровный ажурный край из наклонных пучков.
  function pad(a:number,b:number,c:number,rx:number,rz:number,h:number,stem:XYZ) {
    const edge=(t:number,d:number,y:number) => {
      const r=d*(.92+.08*Math.cos(t*5+a)+.06*Math.sin(t*3+c))
      return point(a+rx*r*Math.cos(t),b+h*y,c+rz*r*Math.sin(t))
    }
    // Развилки под кроной видны вблизи снизу, с высоты глаз.
    for(const angle of [a+.4,a+2.7,a+4.4]) {
      const bend=edge(angle,.39,-.44)
      leaves.beam(stem,bend,.026,0x4e3e30)
      leaves.beam(bend,edge(angle+.19,.68,.12),.016,0x5d4935)
      leaves.beam(bend,edge(angle-.34,.54,.11),.012,0x3b3428)
    }
    const top=point(a,b+.77*h,c), base=point(a,b-.27*h,c)
    const rim=Array.from({length:15},(_,j)=>edge(j*tau/15,.91,rand()*.17-.08))
    const shoulder=rim.map((_,j)=>edge(j*tau/15,.62,.49+rand()*.18))
    for(let i=0;i<rim.length;i++) {
      const n=(i+1)%rim.length
      leaves.planarTriangle(base,rim[i],rim[n],needles[i%2],1)
      leaves.quad(rim[i],rim[n],shoulder[n],shoulder[i],needles[1+i%2])
      leaves.planarTriangle(shoulder[i],shoulder[n],top,needles[3+i%2],1)
    }
    for(let i=0;i<Math.round(305*rx*rz);i++) {
      const t=rand()*tau, d=Math.sqrt(rand())
      const y=.86-d*d+(rand()-.5)*.52
      const [u,v,w]=edge(t,d,y)
      const s=.052+rand()*.104, angle=t+rand()*1.7
      const dx=s*Math.cos(angle), dz=s*Math.sin(angle)
      const color=needles[Math.max(0,Math.min(5,Math.floor(y*3.4+rand()*1.6+1)))]
      // Внутренний угол пучка утоплен в подушку: ни одной висящей хвоинки.
      const anchor=edge(t,d*.72,.46*(1-d))
      leaves.quad(anchor,[u-dz*.53,v+s*.33,w+dx*.53],
        [u+dx,v+s*.55,w+dz],[u+dz*.53,v-s*.51,w-dx*.53],color)
    }
  }
}
