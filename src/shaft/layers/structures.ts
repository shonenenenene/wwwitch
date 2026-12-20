import type { Kit } from '../architecture'
import type { XYZ } from '../batch'
import { dawnLandmarks } from './dawnLandmarks.ts'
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
    x+radius*Math.cos(a)*Math.cos(.22)+depth*Math.sin(.22),y+radius*Math.sin(a),
    depth*Math.cos(.22)-s-radius*Math.cos(a)*Math.sin(.22),
  ]
  for(let i=0;i<64;i++){
    const a=i*tau/64,b=a+tau/64
    const c=a+(i%4===0 ? .002 : 0)
    const shade=Math.sin(a)>.26?0x626963:0xa3a999
    stone.quad(pt(c,r-w,d),pt(c,r,d),pt(b,r,d),pt(b,r-w,d),i%4===0?lime:chalk,1.3,1)
    stone.quad(pt(a,r-w,d),pt(b,r-w,d),pt(b,r-w,-d),pt(a,r-w,-d),shade,1,1.7)
    stone.quad(pt(b,r,d),pt(a,r,d),pt(a,r,-d),pt(b,r,-d),lime)
    stone.quad(pt(b,r-w,-d),pt(b,r,-d),pt(a,r,-d),pt(a,r-w,-d),steel)
    metal.beam(pt(a,r-w-.23,-d*.61),pt(b,r-w-.23,-d*.61),.08,0xffefbf)
    if(i%4===0){
      metal.beam(pt(a,r-w,d+.17),pt(a,r,d+.17),.10,steel)
      metal.beam(pt(a,r-.8,d+.26),pt(a,r-.16,d+.26),.18,paint)
    }
  }
}

function stairway({stone,metal}:Pick<Kit,'stone'|'metal'>){
  // The collision slope passes through the middle of each tread, keeping the view steady.
  // Submerged foundation ties the first tread into the spill basin.
  const bottom=routeAt(exit),landing=routeAt(stairTop)
  stone.box(0,bottom.y-48.02,-(stairTop+exit)/2,bottom.width,96,stairTop-exit,steel)
  // Extend the stair supports into the dark water beneath the landing.
  for(const s of [874,880]){
    const {width,y}=routeAt(s)
    stone.box(0,y-.26,-s,width,.45,.72,0x596568)
    for(const side of sides){
      const x=side*(width*.5-.48)
      stone.box(x,y-48,-s,.52,95.7,.67,0x424e52)
      metal.beam([x,y-3.8,-s],[x*.48,y-.34,-s],.12,steel)
    }
  }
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

// Markings follow the incline. The old flat strips could almost share the road plane.
function deckMark(metal:Kit['metal'],s:number,offset:number,width:number,depth:number,colour:number){
  const at=(along:number,side:number):XYZ=>{
    const route=routeAt(along)
    return [route.x+offset+side*width*.5,route.y+.026,-along]
  }
  metal.quad(at(s-depth*.5,-1),at(s-depth*.5,1),at(s+depth*.5,1),at(s+depth*.5,-1),colour)
}

function promenade({stone,metal,white}:Kit){
  // The repeated fragments lead from a shaded spillway into the open.
  stairway({stone,metal})
  for(const side of sides){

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
      const {width}=routeAt(s)
      const u=side*(width*.5-.8)
      for(let j=0;j<5;j++)deckMark(metal,s,u-side*j*.089,.046,.08,steel)
    }
  }
  for(const s of [901.16,907,936,950,974,985]){
    const {width}=routeAt(s)
    deckMark(metal,s,0,width-.9,.081,steel)
    deckMark(metal,s+.15,0,width-.9,.03,steel)
  }
  metal.box(0,-28.46,-995.8,18.86,.052,.07,steel)
  metal.box(0,-27.97,-995.8,18.86,.067,.088,steel)
  for(let i=-4;i<=4;i++)metal.box(i*2.27,-28.5,-995.8,.08,1.08,.08,steel)
}

export function skyline(kit:Kit,monuments=kit.stone){
  const {stone,metal}=kit
  promenade(kit)
  aperture(kit,14,-2,1032,32,3.8,2.45)
  aperture(kit,12,-2,1041,31.5,1.4,.74)
  for(const side of sides){
    const x=14+side*16
    stone.box(x,-59,-1032-side*3.49,5,69,6.85,lime)
    stone.box(x,-26.1,-1032-side*3.49,5.75,1,7.05,steel)
    metal.box(x,-25.5,-1032-side*3.49,5.81,.28,7.07,paint)
  }
  // Four distinct civic silhouettes, with a continuous slice of dawn between them.
  // The actual stair, promenade and sun aperture stay part of the original route.
  dawnLandmarks(monuments)
}
