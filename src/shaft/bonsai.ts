import { CatmullRomCurve3, Vector3 } from 'three'
import type { Batch, XYZ } from './batch'
import { randomSequence } from './random.ts'

type Knot = [x:number, y:number, z:number, radius:number]
const tau = Math.PI*2
const bark = [0x63442e,0x805b43,0x71503a,0x513628,0x402e25,0x684534,0x543b2e,0x835b40,0x473225,0x906749,0x725039,0x60412e]
const needles = [0x182b1a,0x2a4926,0x38622b,0x568434,0x71a33d,0x92bd4d,0xb5ce60]

const smooth=(t:number)=>{
  t=Math.min(1,Math.max(0,t))
  return t*t*(3-2*t)
}
function mixTint(a:number,b:number,t:number) {
  const ch=(s:number)=>Math.round(((a>>s)&255)*(1-t)+((b>>s)&255)*t)
  return ch(16)*0x10000+ch(8)*0x100+ch(0)
}

export function bonsai(leaves: Batch, x: number, z: number, copper: number) {
  const rand = randomSequence(117)
  const point = (a:number,b:number,c:number):XYZ => [x+a,b,z+c]

  // Ствол и ветви с общими сечениями. Перенос оси вдоль изгибов сохраняет
  // непрерывные борозды коры даже на почти горизонтальных участках.
  function limb(path:Knot[], crown?:[rx:number,rz:number,h:number], finish?:'cut'|'wired'|'trunk'|'weathered') {
    const main=finish==='trunk'
    const steps=main ? 3 : 1
    const knots=path.map(([a,b,c])=>new Vector3(...point(a,b,c)))
    const centers=main ? new CatmullRomCurve3(knots).getPoints((path.length-1)*steps) : knots
    const side = new Vector3(0,0,1)
    const rings = centers.map((center,k)=>{
      const prev=centers[Math.max(0,k-1)], next=centers[Math.min(k+1,centers.length-1)]
      const axis=next.clone().sub(prev).normalize()
      side.addScaledVector(axis,-axis.dot(side)).normalize().applyAxisAngle(axis,main ? .088*Math.cos(k*.24) : .15)
      const u=side.clone(), v=axis.clone().cross(u), i=Math.min(path.length-2,Math.floor(k/steps))
      const r=path[i][3]+(path[i+1][3]-path[i][3])*(k/steps-i)
      return (t:number,scale=1,offset=0):XYZ => center.clone()
        .addScaledVector(u,r*scale*Math.cos(t)).addScaledVector(v,r*scale*Math.sin(t))
        .addScaledVector(axis,offset).toArray()
    })
    const sides=main ? 24 : 9
    const rims=rings.map((ring,k)=>Array.from({length:sides},(_,j)=>
      ring(tau*j/sides,(j%2 ? 1 : .9)+.044*Math.sin(k*1.3+j*3))))
    const rows=main ? 13 : rings.length-1
    const span=main ? 1008 : 314
    const left=main ? 8 : 8+Math.round(Math.abs(path[0][0]*1397)%670)
    const weathered=finish==='weathered'
    const barkTone=(k:number,j:number)=>{
      const ridge=j>sides/2 ? j-sides : j
      const center=-1.05+k*.101+.29*Math.sin(k*.39)
      // Старый скол: кромки растворяются и по длине ствола, и поперёк борозд.
      const scar=main ? smooth((k+.55)/3.45)*smooth((17.5-k)/7.25)*
        smooth((2.9-Math.abs(ridge-center))/1.94) : smooth(k/(rings.length-1))*.82
      const base=bark[j%bark.length]+0x111111
      const wood=0xb88e65+Math.round(4*Math.sin(k*.74+j*.62))*0x010101
      return mixTint(base,wood,scar*.88)
    }
    for(let k=1;k<rings.length;k++) {
      for(let j=0;j<sides;j++) {
        const n=(j+1)%sides
        const shade=Math.round(Math.sin(.8*k+j*1.7)*7)+24
        const v=632-(k-1)%rows*620/rows
        const rect=[left+j*span/sides,v-620/rows,left+(j+1)*span/sides,v]
        leaves.patchCorners(rims[k-1][j],rims[k-1][n],rims[k][n],rims[k][j],rect,
          main || weathered ? [barkTone(k-1,j),barkTone(k-1,n),barkTone(k,n),barkTone(k,j)] :
            bark[j%bark.length]+shade*0x010101)
      }
    }
    // Узкие трещины в высохшем участке идут по изгибу ствола и сходят на нет.
    if(main)for(const [start,end,angle] of [[1,9,-.21],[4,13,-.45],[6,14,-.057]]){
      const crack=(k:number,t:number)=>rings[k](angle+.052*Math.sin(k*1.3)+t,1.008)
      for(let k=start;k<end;k++){
        const w=(row:number)=>.023*Math.sin(Math.PI*(row-start)/(end-start))
        leaves.quad(crack(k,0),crack(k,w(k)),crack(k+1,w(k+1)),crack(k+1,0),0x6e5138)
      }
    }
    if(crown) {
      const [a,b,c]=path[path.length-1]
      pad(a,b,c,...crown,centers[centers.length-2].toArray())
    }
    if(finish==='cut' || weathered) {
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
        for(let i=1;i<=12;i++) {
          const t=tau*i/12, a=rings[k-1](t,1.04), b=rings[k](t,1.04)
          const next:XYZ=[a[0]+(b[0]-a[0])*i/12,a[1]+(b[1]-a[1])*i/12,a[2]+(b[2]-a[2])*i/12]
          leaves.beam(prev,next,.008,copper)
          prev=next
        }
      }
    }
  }

  // Резкий левый изгиб, обратный ход над ним и короткая вершина.
  limb([[-.31,.683,.018,.22],[-.399,.793,.02,.203],[-.6,.951,.047,.173],
    [-.81,1.224,.073,.139],[-.953,1.367,.048,.148],[-.783,1.457,-.012,.133],
    [-.451,1.678,-.062,.129],[-.229,1.781,-.061,.12],[-.036,1.795,-.018,.102],
    [.082,1.901,.04,.087],[.011,2.095,.071,.069],[-.209,2.278,.033,.052],
    [-.349,2.403,-.023,.041],[-.42,2.536,-.052,.019]],[.536,.409,.279],'trunk')
  limb([[-.916,1.341,.061,.125],[-1.064,1.386,.088,.092],[-1.147,1.477,.11,.053],
    [-1.16,1.566,.082,.021]],undefined,'weathered')
  limb([[-.622,.96,.012,.09],[-.688,.811,-.038,.052],[-.657,.685,-.15,.036]])
  for(let i=0;i<8;i++){
    const a=tau*i/8,r=.388+rand()*.138
    const root=(l:number,h:number,t:number,w:number):Knot=>[-.331+l*Math.cos(a+t),h,l*.8*Math.sin(a+t),w]
    const bend=root(.281,.734+rand()*.043,.11,.052)
    limb([root(.099,.87,0,.088),root(.195,.784,.04,.076),bend,root(r,.682,.35,.017)])
    limb([[bend[0],bend[1],bend[2],.032],root(r*.83,.724,-.14,.026),root(r,.685,-.241,.009)])
  }

  // Длинная нижняя лапа идёт вправо почти горизонтально. Под ней видны развилки.
  limb([[-.32,1.745,-.047,.098],[.029,1.683,-.028,.086],[.416,1.484,.072,.062],
    [.707,1.425,.102,.049],[.902,1.508,.029,.026]],[.414,.346,.204],'wired')
  limb([[.413,1.474,.062,.059],[.279,1.343,.189,.044],[.133,1.4,.285,.022]],[.445,.282,.229])
  limb([[.706,1.43,.107,.041],[.535,1.371,.281,.03],[.463,1.496,.359,.018]],[.354,.245,.196])
  limb([[.416,1.485,.072,.038],[.644,1.526,-.219,.032],[.676,1.678,-.322,.016]],[.396,.301,.22])
  limb([[.892,1.505,.039,.023],[1.028,1.435,.189,.018],[1.093,1.468,.237,.013]],[.238,.191,.132])

  // Второй ярус открыт слева. Задние ветви дают объём со стороны лавки.
  limb([[-.209,1.767,-.058,.084],[-.51,1.854,-.043,.069],[-.79,1.784,.051,.041],
    [-.898,1.876,.127,.017]],[.313,.281,.18])
  limb([[-.511,1.85,-.046,.044],[-.602,1.97,-.192,.031],[-.663,2.027,-.316,.015]],[.316,.283,.189])
  limb([[-.075,1.806,.006,.049],[-.033,1.674,-.308,.034],[-.124,1.699,-.425,.013]],[.331,.243,.18])
  limb([[.013,2.046,.063,.071],[.306,2.052,.049,.048],[.583,1.948,.016,.033],
    [.659,1.999,-.056,.018]],[.303,.332,.213])
  limb([[.32,2.058,.055,.053],[.415,2.104,.183,.034],[.442,2.198,.221,.019]],[.327,.293,.193])
  limb([[.176,2.052,.063,.04],[.138,2.209,-.181,.027],[.217,2.284,-.269,.014]],[.394,.284,.218])
  limb([[-.219,2.288,.031,.038],[-.467,2.179,.234,.032],[-.542,2.238,.291,.019]],[.326,.258,.169])
  limb([[-.224,2.271,.033,.056],[-.079,2.208,.214,.035],[.013,2.321,.283,.018]],[.368,.242,.22])
  limb([[-.357,2.416,-.016,.031],[-.697,2.388,-.057,.029],[-.811,2.452,-.112,.014]],[.304,.31,.162])
  limb([[-.427,1.694,-.068,.068],[-.42,1.758,.051,.058],[-.4,1.817,.123,.041]],undefined,'cut')

  // Подушки хвои разбиты на отдельные побеги с тёмной изнанкой и светлыми кончиками.
  function pad(a:number,b:number,c:number,rx:number,rz:number,h:number,stem:XYZ) {
    const turn=rand()*tau
    const n=rx>.39 ? 7 : 5
    for(let i=0;i<=n;i++){
      const angle=turn+i*tau/n, outer=i!==n
      const spread=outer ? .49+rand()*.19 : 0
      const u=a+rx*spread*Math.cos(angle),w=c+rz*spread*Math.sin(angle)
      const v=b+h*(outer ? rand()*.39-.19 : .37)
      const size=outer ? .32+rand()*.117 : .56
      const edge=(t:number,d:number,y:number)=>point(
        u+rx*size*Math.cos(t)*d,v+h*size*y,w+rz*size*Math.sin(t)*d)
      const bottom=edge(0,0,-.52),top=edge(0,0,1.08)
      const fork=point(a+(u-a)*.64,b-h*.5,c+(w-c)*.64)
      leaves.beam(stem,fork,.014,0x533629)
      leaves.beam(fork,edge(0,0,.1),.01,0x785333)
      leaves.beam(fork,edge(angle+1.6,.59,.19),.006,0x593a29)
      const rim=Array.from({length:9},(_,j)=>edge(j*tau/9,.77+rand()*.2,rand()*.32-.21))
      for(let j=0;j<rim.length;j++){
        const next=rim[(j+1)%rim.length]
        const core=[140,903,232,1009]
        const light=.5+.5*Math.cos(j*tau/rim.length+.8)
        leaves.patchPolygon([[bottom,.5,1],[rim[j],0,0],[next,1,0]],core,
          mixTint(needles[0],needles[1],light*.73))
        leaves.patchPolygon([[rim[j],0,1],[top,.5,0],[next,1,1]],core,
          mixTint(needles[1],0x526847,light*.55))
      }
      // На концах старых побегов видны короткие оливковые почки, а не новые плоские веера.
      if(outer && i%2===0) {
        const tip=edge(angle+.37,.94,.66), foot=edge(angle+.34,.76,.39)
        const r=.011, c=Math.cos(angle)*r, s=Math.sin(angle)*r
        const base=(j:number):XYZ=>[
          foot[0]+c*Math.cos(j*tau/3)-s*Math.sin(j*tau/3), foot[1]-.006*Math.sin(j*tau/3),
          foot[2]+s*Math.cos(j*tau/3)+c*Math.sin(j*tau/3),
        ]
        for(let j=0;j<3;j++)leaves.planarTriangle(base(j),base(j+1),tip,
          [0x819154,0x596c42,0x71834d][j],1)
      }
      // Три расходящихся побега одного веера. На краях хвоя вырезана по альфе.
      const count=Math.round(24*rx*size/.17)
      for(let j=0;j<count;j++){
        const t=j*2.39996+turn, d=Math.sqrt((j+.5)/count)
        const y=.88-d*d, root=edge(t,.61*d,y*.42-.23)
        const shade=Math.floor(1.65+2.97*y+rand()*1.4+(outer ? 0 : .49))
        for(let k=-1;k<=1;k++){
          const r=d+.112+rand()*.173
          const tip=edge(t+k*.26,r,y+.165+rand()*.63)
          const base=edge(t+k*.28-.31,d*.87,y*.83+.02)
          const left=(j+k)%2 ? 18 : 426
          const color=mixTint(needles[Math.min(6,shade+(k===0 ? 1 : 0))],0x6a814b,
            .06+.14*(.5+.5*Math.cos(t*2.7+j*.29)))
          const spray=[left,670,left+336,1014]
          if(k===0){
            // Приподнятая жилка, два плеча и просветы между иглами в атласе.
            const end=(s:number):XYZ=>[tip[0]+s*(base[0]-root[0]),tip[1],tip[2]+s*(base[2]-root[2])]
            const fold:XYZ=[
              tip[0]*.78+root[0]*.22,tip[1]*.83+root[1]*.17+.018+h*.083,
              tip[2]*.78+root[2]*.22,
            ]
            leaves.patchPolygon([[root,0,1],[base,1,1],[end(.57),1,0],[fold,.56,.46],[end(-.51),0,0]],
              spray,color)
          }else {
            // Убираем часть перекрывающихся карт, сохраняя столько же тонких краёв с обеих сторон.
            const slot=j%10
            if(slot===1 || slot===6 || (k<0 ? slot===2 || slot===9 : slot===4 || slot===7 || slot===8))continue
            leaves.patchPolygon([[root,0,1],[base,1,1],[tip,.5,0]],spray,color)
          }
        }
      }
    }
  }
}
