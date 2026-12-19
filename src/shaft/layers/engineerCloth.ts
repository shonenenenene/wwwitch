import { BufferGeometry, Color, DataTexture, Float32BufferAttribute, LinearMipmapLinearFilter, Mesh, RepeatWrapping, type Material, type Vector3 } from 'three'
import { type XYZ } from '../batch.ts'
import { randomSequence } from '../random.ts'
import { breeze } from '../yardLife.ts'
import { tau } from '../forms.ts'

const sand=[0xccaf81,0xa9906d,0xc3aa82,0xd4be9b,0x927c5d,0xc7af88,0xb09b7d,0x887558]

export function canvasWeave(){
  const data=new Uint8Array(128*128*4),rand=randomSequence(423)
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    const slub=13*Math.sin(x*2.7)+15*Math.sin(y*2.84)+11*Math.cos(y*.28+x*.39)
    const v=Math.min(255,215+slub+80*(rand()-.5)-(rand()<.017?75:0))
    const i=4*(128*y+x)
    data[i]=data[i+1]=data[i+2]=v;data[i+3]=255
  }
  const map=new DataTexture(data,128,128)
  map.wrapS=map.wrapT=RepeatWrapping
  map.generateMipmaps=true;map.minFilter=LinearMipmapLinearFilter;map.needsUpdate=true
  return map
}

// Each tape is sewn into a ring of the cloak. The first row never moves.
// Store the travelling wave as two quadrature shapes, plus the steady gust,
// so only three weights change per frame, even for the torn and split ends.
export function engineerCloth(material:Material){
  const rand=randomSequence(408), color=new Color()
  const positions:number[]=[],colors:number[]=[],indices:number[]=[],uv:number[]=[]
  const gust:number[]=[],wave:number[]=[],curl:number[]=[],jetX:number[]=[],jetY:number[]=[],jetZ:number[]=[]
  function tape([x,y,z]:XYZ,a:number,length:number,width:number,spread:number,wind:number){
    const base=positions.length/3,rows=7,cols=4
    const dye=sand[Math.floor(rand()*sand.length)]
    const phase=tau*rand(),twist=(rand()-.5)*2.5
    const torn=rand()>.5 ? 1 : 2
    for(let i=0;i<=rows;i++){
      const t=i/rows, sway=t**1.72, fold=phase+5.4*t
      const angle=a+twist*t+.28*Math.sin(fold)
      const reach=spread*Math.sin(t*1.9)+t*.017*Math.sin(fold)
      const ripple=phase-t*(4.7+length*4)+x*8-y*2
      for(let j=0;j<cols;j++){
        const s=j/(cols-1)-.5
        const across=s*width*(1-.18*t+.12*Math.sin(fold*2+j))
        const billow=.006*Math.cos(j*2.7+fold)*(.2+.8*t)
        const fray=i<rows ? 0 : (j===torn ? .034 : .009*rand())
        const dy=length*t-fray
        positions.push(x+Math.sin(a)*reach+Math.cos(angle)*across+Math.sin(angle)*billow,
          y-dy+.008*s*Math.sin(fold),z+Math.cos(a)*reach-Math.sin(angle)*across+Math.cos(angle)*billow)
        uv.push(phase+across*4,t*length*4)
        const weight=sway*length*wind*(.79+.2*Math.sin(phase))
        // The leeward tails stream out. On the other side the coat
        // deflects the gust along the body past the elbows and knees.
        const acrossWind=x<0 ? .74 : .29
        gust.push(-acrossWind*weight,.34*weight,(x<0 ? .22 : .54)*weight)
        jetX.push(weight*.52,0,0);jetY.push(0,weight*.34,0);jetZ.push(0,0,weight*.42)
        for(const [k,buffer] of [wave,curl].entries()){
          const phi=ripple+k*Math.PI/2+s*.76
          buffer.push(weight*.145*Math.sin(phi),weight*.145*Math.cos(phi),weight*.165*Math.cos(phi+.62))
        }
        const light=(.53+.47*Math.sin(.63+1.9*t))*(.91+.14*Math.sin(fold+j*2.7)+.09*rand())
        color.setHex(dye).multiplyScalar(light)
        colors.push(color.r,color.g,color.b)
        if(i && j){
          const n=base+i*cols+j
          indices.push(n-cols-1,n-1,n,n-cols-1,n,n-cols)
        }
      }
    }
  }
  // Shoulder mantle, alternating long under-skirt and short overlapping yokes.
  for(const [y,z,w,d,count,len,step] of [
    [.909,.252,.295,.185,42,.641,.085],
    [.948,.275,.293,.177,38,.542,.103],
    [.984,.292,.277,.17,36,.496,.111],
    [1.022,.315,.241,.15,32,.413,.136],
    [1.053,.343,.191,.127,28,.356,.139],
  ]){
    for(let i=0;i<count;i++){
      const a=tau*(i+.33*rand())/count,f=Math.cos(a),s=Math.sin(a)
      if(f>.86)continue
      const side=Math.abs(s)
      tape([w*s,y+rand()*.015,z+d*f],a,len*(.67+rand()*.52)*(.56+.44*side),.029+.044*rand(),
        step*(.68+rand()*.44)*side,.65+.35*side)
    }
  }
  for(const sign of [-1,1]){
    // Aprons on the outside of each thigh, some falling below the seat.
    for(let i=0;i<23;i++){
      const t=i/22
      tape([sign*(.207+.078*t),.622+.043*rand(),.036+t*.42],sign*(1.59-.31*t),
        .285+.27*rand(),.03+.04*rand(),.037+rand()*.045,.94)
    }
    // Fringes sewn to each sleeve, clear of the exposed fingertips.
    for(let i=0;i<25;i++){
      const t=i/24
      tape([sign*(.239-.057*t),.927-.175*t,.409+.116*t],sign*(.34+rand()),
        .186+.213*rand(),.024+.036*rand(),.054+.048*rand(),.92)
    }
    for(let i=0;i<15;i++){
      const t=i/14
      tape([sign*(.173+.108*t),.445+.029*rand(),.574-.052*t],sign*t*1.4,
        .134+.154*rand(),.018+.028*rand(),.024,.73)
    }
  }
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(positions,3))
  geo.setAttribute('color',new Float32BufferAttribute(colors,3))
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  geo.morphTargetsRelative=true
  geo.morphAttributes.position=[gust,wave,curl,jetX,jetY,jetZ].map(a=>new Float32BufferAttribute(a,3))
  const mesh=new Mesh(geo,material)
  mesh.name='Engineer • wind strips'
  const weights=mesh.morphTargetInfluences!
  function update(time:number,still:boolean,jet?:Vector3){
    const power=still ? 0 : Math.sqrt(breeze(time))
    const q=still?0:jet?.length()??0
    const phase=5.1*time+.67*Math.sin(time*1.87)+q*.51*Math.sin(time*9.3)
    const flutter=power+.3*q
    weights[0]=power
    weights[1]=flutter*Math.cos(phase)
    weights[2]=flutter*Math.sin(phase)
    weights[3]=still?0:jet?.x??0
    weights[4]=still?0:Math.max(-.1,jet?.y??0)+.43*q
    weights[5]=still?0:jet?.z??0
  }
  return {mesh,update}
}
