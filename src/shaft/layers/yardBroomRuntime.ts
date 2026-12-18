import { Group, Vector3, type Camera, type Material } from 'three'
import { Batch } from '../batch.ts'
import { yardProps } from '../repairYard.ts'
import { deckHeight } from '../starter.ts'
import { broomStrokeSeconds, insideSweep, returnBroomIfAway, type BroomState } from '../yardSweeping.ts'
import { broom } from './yardBins.ts'

/** One shared brush mesh for its rack and hand; one small fixed slot per scrap. */
export function yardBroomRuntime(material:Material, slots:number) {
  const brush=new Group(), batch=new Batch(), direction=new Vector3()
  brush.name='CourtBroom'
  broom(batch,0,0); batch.attach(brush,material)
  brush.scale.set(1.43,1.18,1.24)
  const [rackX,rackZ]=yardProps.sweeper
  const park=()=>{ brush.position.set(rackX,0,rackZ); brush.rotation.set(0,0,0) }
  park()
  const cleared=new Int32Array(slots).fill(-2147483648)
  const started=new Float64Array(slots).fill(-Infinity)
  const dx=new Float32Array(slots), dz=new Float32Array(slots)
  let current:BroomState|undefined,stroke=0,clock=0,strokeStart=-Infinity,contact=false,hit=false,revision=0
  function frame(state:BroomState,camera:Camera,time:number,active:boolean,reduced:boolean){
    clock=time
    if(state!==current){
      current=state; stroke=state.strokes; strokeStart=-Infinity; hit=false; contact=false
      cleared.fill(-2147483648); started.fill(-Infinity); revision++
    }
    if(active)returnBroomIfAway(state,camera.position.x,camera.position.z)
    if(state.strokes!==stroke){
      stroke=state.strokes; strokeStart=time; hit=false
    }
    const age=time-strokeStart
    contact=active && state.held && !hit && age>=(reduced ? 0 : .10)
    if(contact){hit=true;revision++}
    if(!state.held){park();brush.visible=true;return}
    brush.visible=active
    if(!active)return
    camera.getWorldDirection(direction)
    const yaw=Math.atan2(-direction.x,-direction.z),c=Math.cos(yaw),s=Math.sin(yaw)
    const p=Math.min(1,Math.max(0,age/broomStrokeSeconds))
    // A right-handed arc across the floor, then the wrist eases back to its resting position.
    const swing=reduced ? 0 : Math.sin(Math.PI*p)**2
    const u=.74-1.10*swing, forward=1.04+.26*swing
    const lift=.085-.058*swing
    brush.position.set(camera.position.x+c*u-s*forward,camera.position.y-1.7-deckHeight+lift,camera.position.z-s*u-c*forward)
    brush.rotation.set(.45+.12*swing,yaw,.02-.52*swing,'YXZ')
  }
  const visual={amount:1,x:0,z:0,lift:0}
  function slot(id:number,generation:number,x:number,z:number,landed:boolean,reduced:boolean) {
    if(contact && current && landed && cleared[id]!==generation && insideSweep(current,x,z)){
      cleared[id]=generation;started[id]=clock;current.collected++
      dx[id]=Math.cos(current.yaw)*-.49-Math.sin(current.yaw)*.12
      dz[id]=Math.sin(current.yaw)*.49-Math.cos(current.yaw)*.12
    }
    const u=cleared[id]!==generation ? 0 : reduced ? 1 : Math.max(0,Math.min(1,(clock-started[id])/.34))
    const smooth=u*u*(3-2*u)
    visual.amount=1-smooth;visual.x=dx[id]*smooth;visual.z=dz[id]*smooth;visual.lift=.045*Math.sin(u*Math.PI)
    return visual
  }
  return {brush,frame,slot,version:()=>revision,time:()=>clock}
}
