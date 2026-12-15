import type { Kit } from '../architecture'
import type { Batch, XYZ } from '../batch'
import { regions } from '../cabin/regions.ts'
import { yardProps } from '../repairYard.ts'
import { randomSequence } from '../random.ts'
import { print } from './garagePrints.ts'
import { dark, iron } from './machinery.ts'

const rust=0x845032, oldPaint=0x435345
type Rect=readonly [number,number,number,number]

// Листы задаются отдельно от основания. Их можно заменить, сохранив загибы и рваные края.
export function notices({metal:m,photos,posters}:Kit) {
  const [x,z,w,d]=yardProps.board
  const face=x+w/2
  const b=m.box.bind(m)
  const rand=randomSequence(206)
  b(x,1.171,z,w,2.34,d,oldPaint)
  for(let i=0;i<9;i++){
    const v=z+1.52-i*.38
    const wood=[0x826850,0x806444,0x67513a,0x907b5e]
    photos.patch([face+.006,1.164,v],[0,0,-.372],[0,1.78,0],regions.wood,wood[i%4])
    photos.patch([x-w/2-.004,1.17,v],[0,0,.378],[0,2.265,0],regions.tin,0x737d68)
    for(let j=0;j<21;j++){
      const len=.02+.45*rand()**3
      b(face+.008,1.94-rand()*(1.55-len)-len*.5,v+.351*(rand()-.5),
        .006,len,.006+rand()*.015,j%3===0 ? 0x907756 : 0x50402d)
    }
  }
  for(const s of [-1,1]){
    const v=z+s*(d/2-.054)
    b(x,1.212,v,.327,2.424,.112,iron)
    b(x,.075,z+s*1.611,.428,.15,.41,0x7d7868)
    b(face+.067,2.324,z+s*1.383,.305,.078,.099,iron)
    for(let i=0;i<25;i++)
      b(x+.165,.236+rand()**2*2.08,v+(rand()-.5)*.084,.008,.02+rand()*.104,.027,rust)
  }
  b(face+.27,2.362,z,.074,.096,2.826,dark)
  b(face+.262,2.316,z,.097,.044,2.701,0xc0ad7a)
  b(face+.017,.331,z,.09,.13,d,iron)
  b(face+.017,1.988,z,.059,.068,d,oldPaint)
  posters.patch([face+.014,2.166,z],[0,0,-3.39],[0,.331,0],print.board,0xc1b599)
  for(let i=0;i<64;i++){
    const v=z+(rand()-.5)*3.45
    b(face+.064,.291+rand()*.089,v,.01,.024,.115*rand(),i%3 ? rust : 0x543d2e)
  }

  // Остатки клея, обрывки старой афиши и кнопки на оголившихся досках.
  for(let i=0;i<44;i++){
    const v=z+(rand()-.5)*3.03, y=.56+rand()*1.23
    const u=face+.013,a=.028+rand()**2*.205,h=.021+rand()*.115
    m.quad([u,y,v+a*.48],[u,y-h*.65,v-a*.39],[u,y+h,v-a*.5],[u,y+h*.73,v+a*.54],
      [0x9a8b67,0x776752,0x574535,0xc3b28e][i%4])
    if(i%3===0)b(u+.004,y+h*.67,v,.013,.024,.022,dark)
  }

  let layer=0
  function sheet(batch:Batch,region:Rect,v:number,y:number,width:number,h:number,angle:number,tear:number) {
    const u=face+.024+.004*layer++
    const c=Math.cos(angle),s=Math.sin(angle)
    // Два сгиба в нижней трети бумаги. Только край отходит от дерева.
    const point=(qx:number,qy:number,lift=0):XYZ=>[
      u+lift,y+qx*width*s+qy*h*c,z+v-qx*width*c+qy*h*s,
    ]
    const [l,t,r,bot]=region
    const tint=[0xc3af88,0xcab994,0xa99e80,0xb6ab93][layer%4]
    const fold=-.19
    const split=bot-(bot-t)*(.5+fold)
    batch.patchCorners(point(-.5,fold),point(.5,fold),point(.5,.5),point(-.5,.5),[l,t,r,split],tint)
    const n=14
    let a=-.5,prev=point(a,-.42,.022)
    for(let i=1;i<=n;i++){
      const q=i/n-.5
      const cut=tear*(.14*rand()+.148*Math.max(0,1-i*.19))
      const next=point(q,-.5+cut,.013+.021*Math.sin(i*.72)**2+.048*q*q)
      batch.patchCorners(prev,next,point(q,fold),point(a,fold),
        [l+(r-l)*(a+.5),split,l+(r-l)*(q+.5),bot-cut*(bot-t)],i%4 ? tint : 0xbbaa8b)
      prev=next
      a=q
    }
    const tack=point(.018,.439,.009)
    b(...tack,.018,.033,.031,layer%2 ? 0x803b26 : 0x39463d)
    if(layer%2===1){
      m.quad(point(-.37,.431,.006),point(-.177,.412,.006),
        point(-.158,.546,.006),point(-.35,.558,.006),0xb9a376)
    }
  }

  sheet(posters,print.rally,1.066,1.295,.807,1.047,-.128,.91)
  sheet(posters,print.lift,.344,1.571,.653,.644,.036,.64)
  sheet(posters,print.sale,-1.137,1.452,.686,.729,-.059,1)
  sheet(photos,regions.plan,-.588,.878,.713,.638,-.172,.76)
  sheet(posters,print.found,.105,1.027,.511,.591,.212,.93)
  sheet(photos,regions.calendar,1.173,.709,.539,.339,.071,.38)
}
