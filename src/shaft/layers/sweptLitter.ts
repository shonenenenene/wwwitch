import { blowerStrength } from '../blowerAir.ts'
import { broomGround,collideBroom,type CartLocation } from '../broomCollision.ts'
import { deckHeight } from '../starter.ts'
import { insideSweep,type BroomState } from '../yardSweeping.ts'

function body(){
  return {moved:false,lost:false,falling:false,heavy:false,clearance:.026,hit:-1,generation:0,
    x:0,y:0,z:0,vx:0,vy:0,vz:0,turn:0,age:0,stack:0,shown:0,tilt:0,depth:.02,radius:.06,pressure:0,support:-1,landed:false,lastGust:-1}
}

// Integrate only displaced pieces. Each stroke converges at the end of the
// bristles' arc, leaving small offsets so adjacent sheets can overlap.
export function sweptLitter(count:number){
  const pool=Array.from({length:count},body)
  let removed=new Set<number>()
  let last=0,airDt=0,sound=0,heard=-1,played=0
  function reset(time:number,cleanup?:BroomState['cleanup']){
    for(const p of pool)Object.assign(p,body())
    removed=cleanup?.removed??new Set<number>()
    if(cleanup)cleanup.total=count
    for(const id of removed){
      if(!pool[id]){removed.delete(id);continue}
      pool[id].lost=true
      pool[id].generation=-1
    }
    last=time;sound=0;heard=-1;played=0
  }
  // Only an irreversible drop counts. A gust can bring another wrapper
  // through the same wind slot, which still contributes at most once.
  function fall(id:number){
    const p=pool[id]
    p.falling=true;p.age=0
    removed.add(id)
  }
  // Resolve contacts only when a piece comes to rest. A support must already
  // be stationary, so a moving pile can separate without circular supports.
  function settle(p:ReturnType<typeof body>){
    p.stack=p.tilt=0;p.support=-1
    for(let i=0;i<pool.length;i++){
      const q=pool[i]
      if(q===p || q.lost || q.falling || !q.landed || q.vx || q.vy || q.vz || Math.abs(q.y-p.y)>.07)continue
      const dx=p.x-q.x,dz=p.z-q.z,reach=p.radius+q.radius
      const overlap=1-(dx*dx+dz*dz)/(reach*reach)
      const top=q.y-p.y+q.stack+q.depth
      if(overlap<.16 || top<=p.stack)continue
      p.stack=top
      p.support=i
      p.tilt=(dz>=0?1:-1)*Math.min(.33,top*3.1)*(1.12-overlap)
    }
  }
  function advance(time:number,cart?:CartLocation){
    const elapsed=Math.min(3,Math.max(0,time-last))
    airDt=Math.min(.09,elapsed);last=time
    let moving=false
    for(let id=0;id<pool.length;id++){
      const p=pool[id]
      if(!p.moved || p.lost)continue
      if (p.support>=0){
        const base=pool[p.support]
        const reach=p.radius+base.radius
        if(!base.landed||base.lost||base.falling||base.vx||base.vy||base.vz||
          (base.x-p.x)**2+(base.z-p.z)**2>reach*reach ||
          Math.abs(base.y+base.stack+base.depth-p.y-p.stack)>.002){
          p.y+=p.shown;p.stack=p.shown=p.tilt=0;p.support=-1;p.vy=-.01
        }
      }
      if(!p.falling && !p.vx && !p.vz && !p.vy)continue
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
        const airborne=p.vy!==0
        const drag=airborne ? (p.heavy?1.2:1.55) : (p.heavy?7:9),k=Math.exp(-drag*dt)
        const dx=p.vx*(1-k)/drag,dz=p.vz*(1-k)/drag
        let floor=broomGround(p.x+dx,p.z+dz)
        if(airborne){
          p.vy-=dt*(p.heavy?13:9)
          const dy=p.vy*dt
          const hit=collideBroom({x:p.x,y:p.y+p.clearance+.01,z:p.z},dx,dy,dz,p.clearance,cart)
          if(hit && hit.ny<.5){
            floor=broomGround(p.x,p.z)
            const inward=Math.min(0,p.vx*hit.nx+p.vy*hit.ny+p.vz*hit.nz)
            p.vx-=1.24*hit.nx*inward;p.vz-=1.24*hit.nz*inward
            p.vy-=1.24*hit.ny*inward
          }else{p.x+=dx;p.z+=dz}
          p.y+=hit && hit.ny<-.5 ? 0 : dy
          p.turn+=dt*(p.heavy?5:9)
          p.vx*=k;p.vz*=k
          if(floor!==null && p.y<=floor && p.vy<0){
            p.y=floor;p.vy=p.vy< -3?-p.vy*.24:0
            if(!p.vy && !p.vx && !p.vz){settle(p);break}
          }else if(floor===null && p.y<deckHeight-.25)fall(id)
          continue
        }
        if(floor!==null && floor>=p.y-.19){
          if(floor>p.y+.09 || collideBroom({x:p.x,y:p.y+.15,z:p.z},dx,0,dz,p.clearance,cart)){
            p.vx=p.vz=0;settle(p);break
          }
          p.y=floor
        }else if(floor===null){
          fall(id);p.vx*=.43;p.vz*=.43
        }else{
          // A lower tread is still part of the platform.
          p.vy=-.01
        }
        p.x+=dx;p.z+=dz;p.turn+=dx*1.6+dz*2.7
        p.vx*=k;p.vz*=k
        if(!p.falling && Math.abs(p.vx)+Math.abs(p.vz)<.041){
          p.vx=p.vz=0
          settle(p)
          break
        }
      }
    }
    // Ease wrappers up onto their support and off again during a nudge.
    for(const p of pool){
      if(p.shown===p.stack)continue
      const step=elapsed*1.35
      p.shown+=Math.min(step,Math.max(-step,p.stack-p.shown))
      moving=true
    }
    return moving
  }
  function strike(b:BroomState){
    if(heard!==b.strokes){heard=b.strokes;played=0;sound|=1}
  }
  function sample(id:number,generation:number,x:number,z:number,landed:boolean,heavy:boolean,
    b:BroomState|undefined,from:number,to:number,cart?:CartLocation,clearance=.026,depth=heavy?.072:.021,radius=heavy?.071:.065){
    const p=pool[id]
    if(p.lost && p.generation!==generation)Object.assign(p,body())
    p.clearance=clearance;p.depth=depth;p.radius=radius
    p.landed=landed||p.moved
    if(!p.moved && landed && (p.x!==x||p.z!==z)){p.x=x;p.z=z;p.y=broomGround(x,z)??deckHeight}
    const ox=x,oz=z
    if(p.moved){x=p.x;z=p.z}
    const jet=b && (landed||p.moved) && !p.falling && !p.lost ? blowerStrength(b,x,z,cart) : 0
    if(jet<=.004)p.pressure=0
    if(b && jet>.004 && airDt>0){
      if(!p.moved){p.generation=generation;p.heavy=heavy;p.y=broomGround(x,z)??b.y;b.collected++}
      p.moved=true;p.x=x;p.z=z;p.support=-1;p.stack=p.tilt=0
      // A tap slides the piece. Only sustained pressure nearby can lift it.
      if(last-p.lastGust>airDt+.001)p.pressure=0
      p.lastGust=last
      p.pressure+=airDt*Math.min(.55,jet)
      const floor=broomGround(x,z)
      const lift=jet>.38 && p.pressure>(heavy?.115:.078)
      if(lift && floor!==null && p.y<floor+.08 && p.vy<=0){
        p.vy=(heavy?5.45:7.15)*Math.sqrt(jet)+.24*Math.sin(id)
        p.pressure=0
      }
      const side=(x-b.x)*Math.cos(b.yaw)-(z-b.z)*Math.sin(b.yaw)
      const spread=.034*Math.sin(id*9.41+p.turn*.24)+Math.max(-.16,Math.min(.16,.27*side))
      const boost=lift||p.vy>0?1:Math.min(1,.24+3*p.pressure)
      const k=(heavy?43:91)*jet*airDt*boost
      p.vx-=Math.sin(b.yaw+spread)*k;p.vz-=Math.cos(b.yaw+spread)*k
      const limit=Math.max(1,Math.hypot(p.vx,p.vz)/(heavy?7:11))
      p.vx/=limit;p.vz/=limit
    }else if(b && b.rack!==1 && (landed||p.moved) && !p.falling && p.hit!==b.strokes && insideSweep(b,x,z,from,to,cart)){
      const c=Math.cos(b.yaw),s=Math.sin(b.yaw)
      const side=b.direction*(.72+.115*Math.sin(id*17)),front=b.sweepAt!+.24+.106*Math.cos(id*9)
      const drag=heavy?7:9
      p.moved=true;p.hit=b.strokes;p.generation=generation;p.heavy=heavy
      p.x=x;p.z=z;p.y=broomGround(x,z)??b.y;p.support=-1;p.stack=p.tilt=0
      p.vx=drag*(b.x+c*side-s*front-x)
      p.vz=drag*(b.z-s*side-c*front-z)
      const impulse=b.force*(heavy?.76:1)
      p.vx+=impulse*(c*b.direction*5-s*4)
      p.vz-=impulse*(s*b.direction*5+c*4)
      p.vy=impulse*(5.2+.65*Math.sin(id))
      b.collected++
      const cue=heavy?4:2
      sound|=cue & ~played
      played|=cue
    }
    const speed=Math.min(1,Math.hypot(p.vx,p.vz)*.31)
    return {amount:p.lost?0:1,x:p.moved?p.x-ox:0,z:p.moved?p.z-oz:0,
      lift:p.moved?p.y-deckHeight+p.shown+(p.falling?0:speed*(heavy?.017:.048)):0,
      turn:p.turn,flip:p.falling?p.age*5:p.vy?Math.sin(p.turn)*1.15:speed*.24+p.tilt,falling:p.falling}
  }
  return {advance,reset,strike,sample,placed:(id:number)=>pool[id].moved&&!pool[id].lost,
    takeSound(){const result=sound;sound=0;return result}}
}
