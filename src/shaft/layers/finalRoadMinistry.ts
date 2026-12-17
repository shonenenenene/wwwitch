import type { Kit } from '../architecture'
import type { Batch, XYZ } from '../batch'

type Palette = Pick<Kit, 'stone' | 'metal'>
const chalk = 0xb9b7af, cast = 0xaaa79f, joint = 0x96948d
const soffit = 0x807e77, shadow = 0x827f78

// Free-standing stair/lift towers, not a colonnade. Small, stone-filled
// slots are recessed into each trunk; there is no glass or bright trim.
function core(stone:Batch,x:number,s:number,ground:number,top:number) {
  const width=9.6, depth=10, split=.84, half=(width-split)/2
  const z=-s, h=top-ground
  // The foundation ends inside the cap, not in the same plane as its top.
  const stemTop=ground-.76
  stone.box(x,(stemTop-70)/2,z,12.6,stemTop+70,14,soffit,12)
  stone.box(x,ground-.85,z,15.2,1.7,16.3,cast)
  for(const sign of [-1,1]) {
    stone.box(x+sign*(half+split)/2,ground+h/2-.055,z,half,h+.11,depth,cast,7)
  }
  stone.box(x,ground+h/2-.04,z,split+.18,h+.08,depth-1.6,shadow)
  for(let y=ground+2;y<top-1;y+=3.8) {
    stone.box(x,y,z,split+.16,.46,depth-.55,joint)
  }
  stone.box(x,top+.3,z,width+.5,.76,depth+.5,chalk)
  stone.box(x-.65,top+1.23,z+.45,width-1.7,1.31,depth-2.25,joint)
}

// A two-storey office bridge. u runs along the bridge, v across its width;
// rotate the entire assembly, including all reveals, between tiers.
function bridge(stone:Batch,x:number,s:number,base:number,length:number,cross:boolean) {
  const width=11.2
  type Corner = [number,number]
  const p=(u:number,y:number,v:number):XYZ => cross ? [x+v,base+y,-s-u] : [x+u,base+y,-s+v]
  const ring=(l:number,w:number):Corner[]=>{
    const a=l/2,b=w/2,ch=.64
    return [[-a,-b+ch],[-a+ch,-b],[a-ch,-b],[a,-b+ch],
      [a,b-ch],[a-ch,b],[-a+ch,b],[-a,b-ch]]
  }
  function slab(level:number,height:number,l:number,w:number,tone:number) {
    const plan=ring(l,w)
    const lower=plan.map(([u,v])=>p(u,level,v)), upper=plan.map(([u,v])=>p(u,level+height,v))
    for(let i=0;i<8;i++) {
      const j=(i+1)%8
      const shade=i===1||i===0?joint:i===2||i===3?cast:tone
      stone.quad(lower[i],upper[i],upper[j],lower[j],shade,
        Math.hypot(plan[i][0]-plan[j][0],plan[i][1]-plan[j][1])/7,height/7)
    }
    for(const [a,b,c,d] of [[1,0,7,6],[1,6,5,2],[2,5,4,3]]) {
      stone.quad(upper[a],upper[b],upper[c],upper[d],tone,3,1.4)
      stone.quad(lower[d],lower[c],lower[b],lower[a],soffit,3,1.4)
    }
  }

  // The texture sees one connected exterior plane per storey, cut into
  // fields around the openings. The reveal and rear of each pocket are
  // actual surfaces; no coplanar overlays, dark ribbons or extra material.
  function wall(bottom:number,top:number) {
    const plan=ring(length-.84,width-.84)
    for(let i=0;i<8;i++) {
      const [u,v]=plan[i], [u2,v2]=plan[(i+1)%8]
      const du=u2-u,dv=v2-v,size=Math.hypot(du,dv)
      const tone=i===1||i===2?joint:cast
      const at=(d:number,y:number,inset=0):XYZ=>
        p(u+(du*d-dv*inset)/size,y,v+(dv*d+du*inset)/size)
      const field=(l:number,r:number,lo:number,hi:number,tint:number,inset=0)=>
        stone.quad(at(l,lo,inset),at(l,hi,inset),at(r,hi,inset),at(r,lo,inset),
          tint,(hi-lo)/7,(r-l)/7)
      // Broad blank end walls contribute to the silhouette. Narrow vertical
      // concrete piers between the horizontal notches keep the bars massive.
      if(i!==1 && i!==5) {
        field(0,size,bottom,top,tone)
        continue
      }
      const bays=Math.round(size/7.2), pitch=size/bays
      const y1=bottom+.62, y2=top-.49, deep=.83, across=2.65
      field(0,size,bottom,y1,tone)
      field(0,size,y2,top,tone)
      let last=0
      for(let j=0;j<bays;j++) {
        const a=pitch*(j+.5)-across/2,b=a+across
        field(last,a,y1,y2,tone)
        last=b
        const bl=at(a,y1),tl=at(a,y2),tr=at(b,y2),br=at(b,y1)
        const ibl=at(a,y1,deep),itl=at(a,y2,deep),itr=at(b,y2,deep),ibr=at(b,y1,deep)
        stone.quad(bl,tl,itl,ibl,[tone,tone,shadow,shadow],.25,.25)
        stone.quad(tl,tr,itr,itl,soffit,.38,.16)
        stone.quad(tr,br,ibr,itr,[tone,tone,shadow,shadow],.25,.25)
        stone.quad(br,bl,ibl,ibr,[tone,tone,joint,joint],.38,.16)
        field(a,b,y1,y2,shadow,deep)
      }
      field(last,size,y1,y2,tone)
    }
  }

  slab(0,1.27,length,width,cast)
  wall(1.23,3.8)
  slab(3.75,.93,length-.32,width-.16,chalk)
  wall(4.63,7.02)
  slab(6.97,1.16,length,width,chalk)
  slab(8.03,.54,length-2.8,width-2.5,joint)
}

// Reinterpretation of the Georgian SSR Ministry of Highway Construction.
// Reference: Tbilisi Architecture Archive, archival views and building section:
// https://taa.net.ge/en/archive-geo/ministry-of-road-construction/
// Three vertical services carry the five interwoven office bars. Grade recedes
// under the projecting spans, keeping the negative space open from the walk.
export function finalRoadMinistry({stone}:Palette) {
  // Retaining walls on separate planes. Where the terraces interpenetrate,
  // the exposed south faces are deliberately stepped by .55 m.
  stone.box(-86,-48.5,-1020,28,30,44,joint,11)
  stone.box(-86,-33.16,-1020,28.5,.76,44.5,cast,10)
  stone.box(-62,-54,-1006.55,25,33,16,joint,11)
  stone.box(-62,-37.32,-1006.55,25.25,.43,16.3,cast)
  core(stone,-50,1006,-36,23.8)
  core(stone,-86,1006,-32.8,21.6)
  core(stone,-86,1033,-32.8,8.7)
  bridge(stone,-68.5,1006,-17.5,87,false)
  bridge(stone,-79,1033,-15.8,63,false)
  bridge(stone,-50,1017.8,-1.7,54.8,true)
  bridge(stone,-86,1018.6,-.35,56.7,true)
  bridge(stone,-67.5,1008.1,13.3,83,false)
}
