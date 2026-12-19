import type { Kit } from '../architecture'
import type { XYZ } from '../batch'
import { regions } from '../cabin/regions.ts'
import { paper } from '../printAtlas.ts'
import { yardProps } from '../repairYard.ts'
import { randomSequence } from '../random.ts'
import { print } from './garagePrints.ts'
import { dark, iron } from './machinery.ts'

const rust=0x845032, oldPaint=0x435345
type Rect=readonly [number,number,number,number]

// Листы задаются отдельно от основания. Их можно заменить, сохранив загибы и рваные края.
export function notices({metal:m,photos,posters,paper:art}:Kit) {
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
  function sheet(region:Rect,v:number,y:number,width:number,angle:number,tear:number) {
    const h=width*(region[3]-region[1])/(region[2]-region[0])
    const u=face+.024+.004*layer++
    const c=Math.cos(angle),s=Math.sin(angle)
    // Два сгиба в нижней трети бумаги. Только край отходит от дерева.
    const point=(qx:number,qy:number,lift=0):XYZ=>[
      u+lift,y+qx*width*s+qy*h*c,z+v-qx*width*c+qy*h*s,
    ]
    const tint=[0xe5d5ba,0xe6dbca,0xf6ebd6][layer-1]
    const fold=[-.19,-.24,-.31][layer-1]
    // Координаты печати следуют каждому углу листа, включая неровный нижний край.
    const corner=(u:number,v:number,lift=0):[XYZ,number,number]=>[point(u,v,lift),u+.5,.5-v]
    art.patchPolygon([corner(-.5,fold),corner(.5,fold),corner(.5,.5),corner(-.5,.5)],region,tint)
    const n=[14,19,11][layer-1]
    let a=-.5,prev=corner(a,-.5+(layer===1?.36:.02)*tear,.022)
    for(let i=1;i<=n;i++){
      const q=i/n-.5
      const damage=layer===1 ? .35*Math.max(0,1-i/4) :
        layer===2 ? .29*Math.max(0,1-Math.abs(i-15)/2)+.081*(q+.5) : .11*q*q
      const cut=tear*(damage+(layer===3?.036:.069)*rand())
      const next=corner(q,-.5+cut,.008+.021*Math.sin(i*.72+layer)**2+.086*damage)
      art.patchPolygon([prev,next,corner(q,fold),corner(a,fold)],region,tint)
      prev=next
      a=q
    }
    const tack=point(.018,.487,.009)
    b(...tack,.018,.033,.031,layer%2 ? 0x803b26 : 0x39463d)
    if(layer===1){
      m.quad(point(-.37,.431,.006),point(-.177,.412,.006),
        point(-.158,.546,.006),point(-.35,.558,.006),0xb9a376)
    }
  }

  sheet(paper.portrait,1.077,1.218,.878,-.084,.52)
  sheet(paper.forgiveness,-1.066,1.392,.955,.047,.57)
  sheet(paper.skates,.035,1.46,.993,-.019,.18)

  // Повторяем силуэт жёлтого объявления на снимке, включая оборванный левый край.
  // Три оставшихся корешка отстают от досок на разное расстояние.
  const point=(u:number,v:number,lift=0):XYZ=>[
    face+.047+lift,1.079-v*.00159,z+.467-u*.00159,
  ]
  function yellow(corners:number[][],color:number){
    art.patchPolygon(corners.map(([u,v,lift])=>[point(u,v,lift),u/604,v/423]),paper.free,color)
  }
  yellow([[0,67],[0,224],[579,202],[557,45]],0xffefc6)
  const edge=[[0,235],[17,246],[43,229],[72,225],[98,249],[114,272],
    [249,268],[495,262],[514,230],[534,247],[558,257],[586,253]]
  for(let i=1;i<edge.length;i++){
    const [l,low]=edge[i-1],[r,high]=edge[i]
    const seam=(u:number)=>224-u*22/579
    yellow([[l,seam(l)],[l,low,.008],[r,high,.008],[r,seam(r)]],0xf2dfa8)
  }
  for(const [i,[l,r]] of [[246,330],[334,412],[416,495]].entries()){
    const top=(u:number)=>268-(u-249)*6/246
    const lift=[.058,.026,.072][i]
    yellow([[l,top(l),.008],[l+5,421,lift],[r+4,421,lift+.009],[r,top(r),.008]],
      i===1 ? 0xe7d59f : 0xf6e2ae)
  }
  for(const [u,v] of [[37,85],[528,63]])b(...point(u,v,.008),.018,.024,.023,iron)
}
