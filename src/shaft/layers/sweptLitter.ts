import { blowerStrength } from '../blowerAir.ts'
import { broomGround,collideBroom,type CartLocation } from '../broomCollision.ts'
import { deckHeight } from '../starter.ts'
import { insideSweep,type BroomState } from '../yardSweeping.ts'

function body(){
  return {moved:false,lost:false,falling:false,heavy:false,clearance:.026,hit:-1,generation:0,
    x:0,y:0,z:0,vx:0,vz:0,turn:0,age:0,stack:0}
}

// Integrate only displaced pieces. Each stroke converges at the end of the
// bristles' arc, leaving small offsets so adjacent sheets can overlap.
export function sweptLitter(count:number){
  const pool=Array.from({length:count},body)
  let last=0,airDt=0,sound=0,heard=-1,played=0
  function reset(time:number){
    for(const p of pool)Object.assign(p,body())
    last=time;sound=0;heard=-1;played=0
  }
  function advance(time:number,cart?:CartLocation){
    const elapsed=Math.min(3,Math.max(0,time-last))
    airDt=Math.min(.09,elapsed);last=time
    let moving=false
    for(const p of pool){
      if(!p.moved || p.lost || (!p.falling && !p.vx && !p.vz))continue
      moving=true
      for(let left=elapsed;left>0;left-=1/90){
        const dt=Math.min(left,1/90)
        if(p.falling){
          p.age+=dt
          p.y-=dt*Math.min(p.heavy?18:4.2,p.age*(p.heavy?12:6))
          p.x+=dt*(p.vx+(p.heavy?0:.82*Math.sin(p.age*5+p.turn)))
          p.z+=dt*p.vz;p.turn+=dt*(p.heavy?4:2)
          if(p.y<deckHeight-16){p.lost=true;break}
          continue
        }
        const drag=p.heavy?7:9,k=Math.exp(-drag*dt)
        const dx=p.vx*(1-k)/drag,dz=p.vz*(1-k)/drag
        const floor=broomGround(p.x+dx,p.z+dz)
        if(floor!==null && floor>=p.y-.19){
          if(floor>p.y+.09 || collideBroom({x:p.x,y:p.y+.15,z:p.z},dx,0,dz,p.clearance,cart)){
            p.vx=p.vz=0;break
          }
          p.y=floor
        }else{
          p.falling=true;p.vx*=.43;p.vz*=.43
        }
        p.x+=dx;p.z+=dz;p.turn+=dx*1.6+dz*2.7
        p.vx*=k;p.vz*=k
        if(!p.falling && Math.abs(p.vx)+Math.abs(p.vz)<.041){
          p.vx=p.vz=0
          for(const other of pool)if(other!==p && other.moved && !other.lost && !other.falling &&
            Math.hypot(p.x-other.x,p.z-other.z)<.086)p.stack=Math.min(.056,Math.max(p.stack,other.stack+.008))
          break
        }
      }
    }
    return moving
  }
  function strike(b:BroomState){
    if(heard!==b.strokes){heard=b.strokes;played=0;sound|=1}
  }
  function sample(id:number,generation:number,x:number,z:number,landed:boolean,heavy:boolean,
    b:BroomState|undefined,from:number,to:number,cart?:CartLocation,clearance=.026){
    const p=pool[id]
    if(p.lost && p.generation!==generation)Object.assign(p,body())
    p.clearance=clearance
    const ox=x,oz=z
    if(p.moved){x=p.x;z=p.z}
    const jet=b && (landed||p.moved) && !p.falling && !p.lost ? blowerStrength(b,x,z,cart) : 0
    if(b && jet>0 && airDt>0){
      if(!p.moved){p.generation=generation;p.heavy=heavy;p.y=broomGround(x,z)??b.y;b.collected++}
      p.moved=true;p.x=x;p.z=z;p.stack=0
      const spread=.10*Math.sin(id*9.41+p.turn*.24)
      const k=(heavy?24:105)*jet*airDt
      p.vx-=Math.sin(b.yaw+spread)*k;p.vz-=Math.cos(b.yaw+spread)*k
    }else if(b && b.rack!==1 && (landed||p.moved) && !p.falling && p.hit!==b.strokes && insideSweep(b,x,z,from,to,cart)){
      const c=Math.cos(b.yaw),s=Math.sin(b.yaw)
      const side=b.direction*(.72+.115*Math.sin(id*17)),front=b.sweepAt!+.24+.106*Math.cos(id*9)
      const drag=heavy?7:9
      p.moved=true;p.hit=b.strokes;p.generation=generation;p.heavy=heavy
      p.x=x;p.z=z;p.y=broomGround(x,z)??b.y;p.stack=0
      p.vx=drag*(b.x+c*side-s*front-x)
      p.vz=drag*(b.z-s*side-c*front-z)
      b.collected++
      const cue=heavy?4:2
      sound|=cue & ~played
      played|=cue
    }
    const speed=Math.min(1,Math.hypot(p.vx,p.vz)*.31)
    return {amount:p.lost?0:1,x:p.moved?p.x-ox:0,z:p.moved?p.z-oz:0,
      lift:p.moved?p.y-deckHeight+p.stack+(p.falling?0:speed*(heavy?.017:.048)):0,
      turn:p.turn,flip:p.falling?p.age*5:speed*.24,falling:p.falling}
  }
  return {advance,reset,strike,sample,placed:(id:number)=>pool[id].moved&&!pool[id].lost,
    takeSound(){const result=sound;sound=0;return result}}
}
