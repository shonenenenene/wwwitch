import { Group, Mesh, Vector3, type Material } from 'three'
import { Batch, type XYZ } from '../batch.ts'
import { drumFace, forkOffset, impact, lanceLength, punctures, shaftAxis } from '../lance.ts'
import { randomSequence } from '../random.ts'
import { smooth } from '../route.ts'

const across=forkOffset.clone().normalize()
const depth=new Vector3().crossVectors(shaftAxis,across)
const tau=2*Math.PI

// A diamond-section blade opens into a hollow, twisted yoke. Two separate
// forged ribbons turn around one another all the way to the back point.
function forge(b:Batch){
  const width=forkOffset.length()
  const profile=[
    [-1.85,.03,width],[0,.48,width],[6,.69,width],[11,.74,width],
    [13.5,1.13,width],[14.4,1.34,width],[15.7,.76,width-.12],
    [17,.72,width-.24],[18,.88,width-.05],[19,1.43,width+.11],
    [19.48,1.69,width+.28],[20,1.31,width],[21,1.05,width-.26],
  ]
  for(let t=21.5;t<lanceLength;t+=.5){
    const key=smooth(21,39,t),tip=1-smooth(lanceLength-15,lanceLength,t)
    profile.push([t,(1.28-.29*key)*tip,(3.2-2.55*key)*tip])
  }
  profile.push([lanceLength,.01,0])
  const colors=[0x860615,0xcd1221,0xff5f52,0xffc497,0xa00618,0x640615,0x420415,0x71091a,
    0xd31427,0xfd4e45,0xff8871,0x8e061a]
  const contour=[[1,0],[.88,.13],[.19,.68],[0,.72],[-.16,.62],[-.88,.12],
    [-1,0],[-.88,-.13],[-.26,-.56],[0,-.72],[.15,-.65],[.91,-.12]]
  for(const side of [-1,1]){
    const section=([t,r,gap]:number[])=>{
      const u=Math.max(0,t-20)
      const twist=u*(.204+.043*smooth(4,80,u))
      const c=Math.cos(twist),s=Math.sin(twist)
      const base=impact.clone().addScaledVector(shaftAxis,t)
      base.z+=Math.min(0,t)*.38+(1-smooth(8,20,t))*(drumFace(impact.x+side*forkOffset.x)-impact.z)
      return contour.map(([x,z]):XYZ=>{
        const spur=Math.max(0,1-Math.abs(t-19.48)/.58)*Math.max(0,x)*1.48
        const a=side*(gap+r*x+spur),h=side*z*r*(1+.65*smooth(18,25,t))
        return base.clone().addScaledVector(across,a*c-h*s).addScaledVector(depth,a*s+h*c).toArray()
      })
    }
    let prev=section(profile[0])
    for(let i=1;i<profile.length;i++){
      const next=section(profile[i])
      for(let j=0;j<contour.length;j++){
        const k=(j+1)%contour.length
        b.quad(prev[j],prev[k],next[k],next[j],colors[j],.3,(profile[i][0]-profile[i-1][0])*.22)
      }
      prev=next
    }
  }
}

function fractures(b:Batch){
  const rand=randomSequence(714)
  // Trace the surrounding facets, not a flat decal floating off a round wall.
  const at=(x:number,y:number,d=.055):XYZ=>[x,y,drumFace(x)+d]
  for(const {x:cx,y:cy} of punctures){
    const radial=(a:number,r:number,h:number)=>at(cx+Math.cos(a)*r,cy+Math.sin(a)*r,h)
    let rim=1.24
    for(let i=0;i<18;i++){
      const a=i*tau/18,c=(i+1)*tau/18,next=i===17?1.24:.93+rand()*.91
      b.quad(at(cx,cy),radial(a,rim,.11),radial(c,next,.11),at(cx,cy),0x08070b)
      b.quad(radial(a,rim,.11),radial(a,rim+.3,.23),radial(c,next+.13,.16),radial(c,next,.11),i%3?0x464049:0x96847a)
      const edge=radial(a,rim+.46,.18)
      const tip=radial(a+.12,rim+.53,.31+rand()*.83)
      b.quad(edge,radial(c,next+.23,.23),tip,edge,i%2?0x5f6067:0x92897f)
      b.quad(edge,tip,radial(a,rim,.11),edge,0x26222c)
      rim=next
    }
    function split(x:number,y:number,angle:number,n:number,width:number){
      for(let k=0;k<n;k++){
        const a=angle+(rand()-.5)*1.25,dx=Math.cos(a),dy=Math.sin(a)
        const len=.25+rand()*.55,u=x+dx*len,v=y+dy*len
        if(v< impact.y-5.05 || u< -3 || u>19)break
        const w=width*(1-k/n)
        b.quad(at(x-dx*.09-dy*w,y-dy*.09+dx*w),at(x-dx*.09+dy*w,y-dy*.09-dx*w),
          at(u+dy*w*.64,v-dx*w*.64),at(u-dy*w*.64,v+dx*w*.64),0x0b090f)
        if(k===4 && n>=8)split(u,v,a+(rand()>.5?1:-1)*.86,5,width*.47)
        x=u;y=v
      }
    }
    for(let i=0;i<12;i++)split(cx,cy,tau*(i+rand()*.4)/12,6+Math.floor(rand()*10),.095+rand()*.11)
  }
}

export function mountLance(parent:Group,finish:Material,stone:Material){
  const blade=new Batch(),damage=new Batch()
  forge(blade);fractures(damage)
  blade.attach(parent,finish)
  const mesh=parent.children.at(-1) as Mesh
  mesh.name='Orbital lance'
  damage.attach(parent,stone)
  parent.children.at(-1)!.name='Concrete fractures'
}
