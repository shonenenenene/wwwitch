import type { Kit } from '../architecture'
import type { XYZ } from '../batch'
import { end, exit, routeAt, stairTop } from '../route.ts'

export { canyon } from './blackShaft.ts'
export { submerged } from './underpass.ts'

const tau=Math.PI*2
const chalk=0xb9bbae, lime=0x9ca49a, steel=0x586365, paint=0xb37748
const sides=[-1,1]

// A segmented concrete aperture on the sun axis, with a second, finer ring
// behind the first. The opening frames the break in the clouds from the deck.
function aperture({stone,metal}:Kit,x:number,y:number,s:number,r:number,w:number,d:number){
  const pt=(a:number,radius:number,depth:number):XYZ=>[
    x+radius*Math.cos(a),y+radius*Math.sin(a),depth-s,
  ]
  for(let i=0;i<64;i++){
    const a=i*tau/64,b=a+tau/64
    const c=a+(i%4===0 ? .002 : 0)
    const shade=Math.sin(a)>.26?0x626963:0xa3a999
    stone.quad(pt(c,r-w,d),pt(c,r,d),pt(b,r,d),pt(b,r-w,d),i%4===0?lime:chalk,1.3,1)
    stone.quad(pt(a,r-w,d),pt(b,r-w,d),pt(b,r-w,-d),pt(a,r-w,-d),shade,1,1.7)
    stone.quad(pt(b,r,d),pt(a,r,d),pt(a,r,-d),pt(b,r,-d),lime)
    stone.quad(pt(b,r-w,-d),pt(b,r,-d),pt(a,r,-d),pt(a,r-w,-d),steel)
    metal.beam(pt(a,r-w-.08,-d*.61),pt(b,r-w-.08,-d*.61),.13,0xffefbf)
    if(i%4===0){
      metal.beam(pt(a,r-w,d+.04),pt(a,r,d+.04),.13,steel)
      metal.beam(pt(a,r-.8,d+.1),pt(a,r-.16,d+.1),.22,paint)
    }
  }
}

function observatory({stone,metal,red}:Kit,x:number,y:number,s:number,k:number){
  const point=(a:number,r:number,h:number):XYZ=>[x+Math.cos(a)*r*k,y+h*k,-s+Math.sin(a)*r*k]
  // Rounded meridian: flared neck, rolled lip, recessed glass and a domed roof.
  const profile=[
    [1.46,-68,0x939d98],[1.46,-6,0x939d98],[1.54,-5,0xa2aba1],
    [1.82,-4.25,0x87938b],[2.25,-3.74,0x697771],[3.17,-3.25,0x505c5c],
    [4.67,-2.61,0x697772],[6.26,-2.08,0x8b9488],[7.28,-1.76,0x808a83],
    [7.71,-1.51,0x989d90],[7.86,-1.3,0xb6b8aa],[7.91,-1.12,0xcac9b8],
    [7.86,-.94,0xddd8c3],[7.64,-.82,0xbcbba7],[7.38,-.79,0x646e6a],
    [6.8,-.72,0x18272c],[6.58,.59,0x172328],[7.62,.66,0x6a726a],
    [7.96,.79,0xb6baab],[8.09,.98,0xd3cdbc],[8.08,1.18,0xe2dfcc],
    [7.91,1.4,0xdedbc8],[7.43,1.63,0xc8c9bc],[6.2,1.97,chalk],
    [4.57,2.28,chalk],[3.11,2.47,lime],[1.82,2.54,steel],[0,2.54,steel],
  ]
  const detail=96
  const shade=(c:number,a:number)=>{
    const l=.76+.24*Math.cos(a-2.53)
    return (Math.floor((c>>16)*l)<<16)|(Math.floor(((c>>8)&255)*l)<<8)|Math.floor((c&255)*l)
  }
  for(let i=0;i<detail;i++){
    const a=i*tau/detail,b=(i+1)*tau/detail
    const at=(theta:number,j:number)=>point(theta,profile[j][0],profile[j][1])
    for(let j=0;j<profile.length-1;j++){
      const c=profile[j][2],d=profile[j+1][2]
      const batch=j<6 ? stone : metal
      batch.quad(at(a,j),at(a,j+1),at(b,j+1),at(b,j),
        [shade(c,a),shade(d,a),shade(d,b),shade(c,b)],.18,j===0?9:.42)
    }
    const band=(r:number,h:number,width:number,color:number)=>
      metal.beam(point(a,r,h),point(b,r,h),width*k,color)
    band(7.92,-1.12,.04,0x475456)
    band(8.1,1.07,.037,steel)
    band(4.69,-2.63,.068,0x273337)
    band(2.33,-3.73,.09,0x303b3c)
    band(1.47,-5.7,.061,steel)
    if(i%4===0)metal.beam(at(a,15),at(a,16),.065*k,steel)
    if(i%24<7 || i%24===9)band(7.94,-1.09,.036,0xffe6ac)
    if(i%12===2 || i%12===3)band(6.76,-.28,.092,0xffe0ac)
    if(i%8===0){
      metal.beam(at(a,6),at(a,8),.11*k,steel)
      metal.beam(at(a,22),at(a,25),.049*k,0x7d8983)
    }
    if(i%6===0)metal.beam(point(a,1.51,-5.4),point(a,1.51,-43),.055*k,steel)
  }
  for(const [offset,height] of [[0,6.1],[1.24,2.8],[-1.2,1.96]]){
    const u=x+offset*k
    metal.box(u,y+2.67*k,-s,.52*k,.38*k,.5*k,steel)
    metal.box(u,y+(2.6+height/2)*k,-s,.088*k,height*k,.088*k,steel)
    metal.box(u,y+(2.6+height)*k,-s,.17*k,.47*k,.17*k,paint)
  }
  red.push([x,y+8.98*k,-s])
}

function stairway({stone,metal}:Pick<Kit,'stone'|'metal'>){
  // The collision slope passes through the middle of each tread, keeping the view steady.
  // Submerged foundation ties the first tread into the spill basin.
  const bottom=routeAt(exit),landing=routeAt(stairTop)
  stone.box(0,bottom.y-6.02,-(stairTop+exit)/2,bottom.width,12,stairTop-exit,steel)
  const approach=(s:number,side:number,h:number):XYZ=>{
    const floor=routeAt(s)
    return [side*(floor.width*.5-.08),floor.y+h,-s]
  }
  for(let s=874;s<exit;s+=2){
    stone.quad(approach(s,-1,-.04),approach(s,1,-.04),
      approach(s+2,1,-.04),approach(s+2,-1,-.04),0x6d7773,2,.56)
    for(const side of sides){
      metal.beam(approach(s,side,-.06),approach(s,side,1.06),.076,steel)
      metal.beam(approach(s,side,1.06),approach(s+2,side,1.06),.07,steel)
    }
  }
  const steps=34
  const section=(i:number,side:number,h=0):XYZ=>{
    const s=exit+(stairTop-exit)*i/steps
    const {x,y,width}=routeAt(s)
    return [x+side*width*.5,y+h,-s]
  }
  const rise=(landing.y-bottom.y)/steps
  for(let i=0;i<steps;i++){
    const a=section(i,-1,rise/2),b=section(i,1,rise/2)
    const c=section(i+1,1,-rise/2),d=section(i+1,-1,-rise/2)
    stone.quad(a,b,c,d,i%5===0?0x9ca49a:0xb4b3a5,2,.14)
    stone.quad(section(i,-1,-rise/2),section(i,1,-rise/2),b,a,steel,2,.12)
    metal.beam(a,b,.021,i%6===0?paint:0x788385)
    for(const side of sides){
      const edge:[XYZ,XYZ,XYZ,XYZ]=[section(i,side,rise/2),section(i+1,side,-rise/2),
        section(i+1,side,-5),section(i,side,-5)]
      if(side>0)edge.reverse()
      stone.quad(...edge,0x78817e,.13,1.5)
      if(i%4===0)metal.beam(section(i,side,-.13),section(i,side,1.08),.068,steel)
    }
  }
  for(const side of sides){
    for(const h of [.48,1.06])metal.beam(section(0,side,h),section(steps,side,h),.062,steel)
    metal.beam(section(0,side,1.06),section(0,side,-2.9),.094,steel)
  }
}

function promenade({stone,metal,white}:Kit){
  // The repeated fragments lead from a shaded spillway into the open.
  stairway({stone,metal})
  for(const side of sides){
    stone.box(side*10.15,-53,-884,9,47,16,lime)
    stone.box(side*10.15,-29.4,-884,9.3,.3,16.3,chalk)
    for(let i=0;i<4;i++){
      const x=side*9.15,s=896+i*4.32
      stone.box(x,-54,-s,3,68-i*1.6,2.07,lime)
      stone.box(x,-32,-s,3.2,.27,2.26,steel)
    }
    // A slim service strip beside the pedestrian surface.
    for(const s of [904,916,930,942,954,967,981,991]){
      const {x,y,width}=routeAt(s)
      const u=x+side*(width*.5+.37)
      metal.box(u,y+.19,-s,.38,1.92,.32,steel)
      metal.box(u,y+1.04,-s,.42,.18,.37,0xffe6ae)
      metal.box(u,y+.83,-s,.39,.11,.34,paint)
      white.push([u,y+1.07,-s])
    }
    for(let s=stairTop+2;s<end+5;s+=3){
      const {x,y,width}=routeAt(s)
      const u=x+side*(width*.5-.8)
      for(let j=0;j<5;j++)metal.box(u-side*j*.089,y+.012,-s,.046,.014,.08,steel)
    }
  }
  for(const s of [901,907,936,950,974,985]){
    const {x,y,width}=routeAt(s)
    metal.box(x,y+.008,-s,width-.9,.015,.081,steel)
    metal.box(x,y+.009,-s-.15,width-.9,.016,.03,steel)
  }
  // Slim cantilevered walls frame the entrance, then give way to open sky.
  stone.box(-21,-37,-923,14,100,21,0x909a91,14)
  stone.box(-16,-33,-941,6,78,13,lime)
  stone.box(-12.4,-15,-941,1.24,39,2,steel)
  stone.box(-8.5,-17,-922,24,2.7,4,chalk)
  stone.box(3,-17,-922,1.25,2.8,4.14,paint)
  for(let i=0;i<4;i++){
    stone.box(-14,-16-i*4,-923,2.84,.85,19,steel)
  }
  metal.box(0,-28.46,-995.8,18.86,.052,.07,steel)
  metal.box(0,-27.97,-995.8,18.86,.067,.088,steel)
  for(let i=-4;i<=4;i++)metal.box(i*2.27,-28.5,-995.8,.08,1.08,.08,steel)
}

export function skyline(kit:Kit){
  const {stone,metal}=kit
  promenade(kit)
  aperture(kit,14,-4,1032,28,3.5,2.45)
  aperture(kit,14,-4,1041,27.5,1.4,.74)
  for(const side of sides){
    const x=14+side*16
    stone.box(x,-59,-1032,5,69,6.85,lime)
    stone.box(x,-26.1,-1032,5.75,1,7.05,steel)
    metal.box(x,-25.5,-1032,5.81,.28,7.07,paint)
  }
  observatory(kit,20,-21,945,1.32)
  observatory(kit,-26,-12,987,1.74)
  observatory(kit,65,-21,1009,.95)
  // Viaducts disappear in mist. Offset the two horizons to keep the sun clear.
  for(const side of sides){
    for(let i=0;i<12;i++){
      const s=881+i*19,x=side*(54+7*Math.sin(i*3.1+side)+i*2)
      const h=side<0 ? 23+Math.cos(i*2)*28 : 10+Math.sin(i*1.8)*27
      stone.box(x,h-78,-s,14,156,12,0x819088,14)
      stone.box(x-side*7,h-76,-s-3,2,151,3,steel)
      stone.box(x+side*35,h-39,-s-7,17,178,15,0x788780,18)
      stone.box(side*43,-57,-s,4,73,4,steel)
    }
    stone.box(side*43,-20,-994,6,2.5,234,lime)
    stone.box(side*43,-18.68,-994,6.3,.3,234,chalk)
    for(let j=0;j<7;j++){
      const x=side*(38+j*7)
      stone.box(x,-68,-1066,4,94,5,0x89958d)
    }
    stone.box(side*61,-21,-1066,57,3.6,6,lime)
  }
}
