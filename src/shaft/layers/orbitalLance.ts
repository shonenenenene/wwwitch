import { Group, Mesh, Vector3, type Material } from 'three'
import { Batch, type XYZ } from '../batch.ts'
import { drumFace, forkOffset, impact, lanceLength, punctures, shaftAxis } from '../lance.ts'
import { randomSequence } from '../random.ts'
import { smooth } from '../route.ts'

const across=forkOffset.clone().normalize()
const depth=new Vector3().crossVectors(shaftAxis,across)
const tau=2*Math.PI

// The two blades share a tang. Behind the throat a pair of fluted ridges
// spiral into a continuous shaft, tapering to a long counterweight.
function forge(b:Batch){
  function point(t:number,side:number,r:number,a:number):XYZ{
    const open=1-smooth(5,22,t)
    const twist=Math.max(0,t-19)*.158
    const width=side*(.56+(forkOffset.length()-.56)*open)
    const x=width*Math.cos(twist)+r*Math.cos(a)
    const z=width*Math.sin(twist)+r*Math.sin(a)
    const v=impact.clone().addScaledVector(shaftAxis,t).addScaledVector(across,x).addScaledVector(depth,z)
    v.z+=open*(drumFace(impact.x+forkOffset.x*side)-impact.z)
    return v.toArray()
  }
  function sleeve(rings:number[][],side:number,n:number){
    const tones=[0x6a0814,0xab0a21,0xe42332,0xfb4c48,0xb60c24,0x81091b,0x530615,0x960c20]
    for(let i=1;i<rings.length;i++){
      const [a,r]=rings[i-1],[c,q]=rings[i]
      for(let j=0;j<n;j++){
        const angle=(s:number,k:number)=>tau*k/n+.158*Math.max(0,s-19)
        const p=(s:number,radius:number,k:number)=>point(s,side,radius,angle(s,k))
        b.quad(p(a,r,j),p(a,r,j+1),p(c,q,j+1),p(c,q,j),rings[i][2]??tones[j%8],
          .32,Math.abs(c-a)*.32)
      }
    }
  }
  for(const sign of [-1,1]){
    const blade=[[-4,.018],[0,.52],[3,.82],[7,.94],[11,.88],[14,.75],[17,.63],[19,.65],[21,.74]]
    for(let i=22;i<=48;i++)blade.push([i,.73-.012*(i-22)])
    sleeve(blade,sign,8)
  }
  const main=[[20,.58],[21,.91],[22,.81],[23,.87],[25,.71]]
  for(let i=26;i<=90;i++)main.push([i,.71+.09*Math.sin((i-26)*.067)])
  main.push([92,.67],[94,.48],[lanceLength,.02])
  sleeve(main,0,12)
  for(const t of [22.5,23.3,48,49.2,51,84,85.2]){
    const r=t<48?1.31:t<60?1.04:.88
    sleeve([[t-.3,r*.72],[t,r,0x720416],[t+.13,r,0xff6153],[t+.38,r*.74,0x9c0922]],0,12)
  }
}

function fractures(b:Batch){
  const rand=randomSequence(714)
  // Trace the surrounding facets, not a flat decal floating off a round wall.
  const at=(x:number,y:number,d=.055):XYZ=>[x,y,drumFace(x)+d]
  for(const {x:cx,y:cy} of punctures){
    const radial=(a:number,r:number,h:number)=>at(cx+Math.cos(a)*r,cy+Math.sin(a)*r,h)
    let rim=1.1
    for(let i=0;i<18;i++){
      const a=i*tau/18,c=(i+1)*tau/18,next=i===17?1.1:.88+rand()*.63
      b.quad(at(cx,cy),radial(a,rim,.11),radial(c,next,.11),at(cx,cy),0x08070b)
      b.quad(radial(a,rim,.11),radial(a,rim+.3,.23),radial(c,next+.13,.16),radial(c,next,.11),i%3?0x464049:0x96847a)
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
