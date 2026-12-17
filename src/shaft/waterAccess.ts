import type { Input as Controls, Player as Actor } from './motion.ts'
import { routeAt } from './poolRoute.ts'
import { clamp, smooth } from './route.ts'

// Archived pump room. Its door state is local to the old simulation.
type Input = Controls & { waterAction?:boolean }
type Player = Actor & { access:WaterAccess }

export const hatchS=569, poolEntryS=574, poolExitS=812
export const poolBounds={left:-64,right:42,floor:-104,roof:-42}
const bypass={x:38,s:753.4,eye:-71.48}
export const pumpFootprint={outer:29, inner:34.5, back:42, s:761, floor:-73.3, roof:-67.2}
export type WaterAccessFrame={hatch:number,outer:number,inner:number,flood:number,outlet:number}
export type WaterAccess=WaterAccessFrame & {opening:boolean; outletRequested:boolean; cycle:number; direction:-1|0|1}
export function initialWaterAccess(s:number,keepOutlet=false):WaterAccess {
  const opening=s>hatchS
  const outletRequested=keepOutlet || s>=poolExitS
  return {hatch:Number(opening),opening,outer:1,inner:0,flood:1,outlet:Number(outletRequested),outletRequested,cycle:0,direction:0}
}
export const tourWaterAccess=(hatch:number,s=0):WaterAccessFrame=>({hatch,outer:1,inner:0,flood:1,outlet:clamp((s-793)/13)})
const skin=.36
const station=pumpFootprint
const isChamber=(x:number,s:number)=>x>=station.outer && x<station.inner && s>758 && s<764
const isCabin=(x:number,s:number)=>x>=station.inner && x<station.back && s>751 && s<774

// A local surface exists only behind the station walls. Do not dry the hall above its roof.
export function localPumpDepth(x:number,eye:number,s:number,a:WaterAccessFrame):number|null {
  if(s<751 || s>774 || eye<station.floor || eye>station.roof) return null
  if(isCabin(x,s)) return -3
  return isChamber(x,s) ? station.floor+(station.roof-station.floor+.05)*a.flood-eye : null
}
export function walksInPump(p:Player){
  const d=localPumpDepth(p.x,p.y+1.7,-p.z,p.access)
  if(d===null) return false
  // Switch locomotion once, when the lock becomes shallower than a standing robot.
  // Testing against its bobbing head would repeatedly swap the controls while draining.
  return isCabin(p.x,-p.z) || p.access.flood<.27
}

type WaterAction='hatch'|'drain'|'flood'|'outlet'
const waterLabels:Record<WaterAction,string>={
  hatch:'Открыть гермолюк', drain:'Осушить шлюз', flood:'Затопить шлюз', outlet:'Открыть затвор выхода',
}
function reachableWaterAction(p:Player):WaterAction|null {
  const s=-p.z, a=p.access
  if(s>hatchS-4.5 && s<=hatchS && !a.opening) {
    const axis=routeAt(hatchS)
    if(Math.hypot(p.x-axis.x-1.6,p.y-axis.y,s-(hatchS-1.35))<3.6) return 'hatch'
  }
  if(!a.direction && p.x>=30 && p.x<=33.55 && s>758.35 && s<763.65 &&
      localPumpDepth(p.x,p.y+1.7,s,a)!==null) return a.cycle===0 ? 'drain' : 'flood'
  if(!a.outletRequested && isCabin(p.x,s) && walksInPump(p) &&
      Math.hypot(p.x-bypass.x,p.y+1.7-bypass.eye,s-bypass.s)<2.45) return 'outlet'
  return null
}

export function waterActionLabel(p:Player):string|null {
  const action=reachableWaterAction(p)
  return action ? waterLabels[action] : null
}

export function updateWaterAccess(p:Player,input:Input,dt:number){
  const a=p.access
  if(input.waterAction){
    const action=reachableWaterAction(p)
    if(action==='hatch')a.opening=true
    else if(action==='outlet')a.outletRequested=true
    else if(action)a.direction=action==='drain' ? 1 : -1
    input.waterAction=false
  }
  if(a.opening && a.hatch<1)a.hatch=Math.min(1,a.hatch+dt/1.35)
  if(a.outletRequested && a.outlet<1)a.outlet=Math.min(1,a.outlet+dt/2.1)
  if(a.direction){
    a.cycle=clamp(a.cycle+a.direction*dt/4.7)
    a.outer=1-smooth(0,.17,a.cycle)
    a.flood=1-smooth(.17,.79,a.cycle)
    a.inner=smooth(.79,1,a.cycle)
    if(a.cycle===0 || a.cycle===1)a.direction=0
  }
}

type Box=readonly [number,number,number,number,number,number] // x, eye Y, s
const boxes:Box[]=[]
const add=(x0:number,x1:number,y0:number,y1:number,s0:number,s1:number)=>boxes.push([x0,x1,y0,y1,s0,s1])

const {outer,inner,back,floor,roof}=station
// Station has a short pressure lock protruding into the hall and a larger dry cabin behind.
for(const [x0,x1,s0,s1] of [[outer,inner,758,764],[inner,back,751,774]]) {
  add(x0,x1,floor-.23,floor,s0,s1)
  add(x0,x1,roof,roof+.21,s0,s1)
  add(x0,x1,floor,roof,s0-.12,s0+.12)
  add(x0,x1,floor,roof,s1-.12,s1+.12)
}
for(const [x,s0,s1] of [[outer,758,764],[inner,751,774]]) {
  add(x-.12,x+.12,floor,roof,s0,759)
  add(x-.12,x+.12,floor,roof,763,s1)
  add(x-.12,x+.12,-67.5,roof,759,763)
}
// Solid fixtures leaving a person-wide strip around the service counter and open gearbox.
add(36.8,40.55,floor,-69.2,766.4,771.3)
add(36.2,39.8,floor,floor+1,751.2,752.15)
add(37.25,38.75,-71.98,-70.8,752.78,753.4)
// Wall-side pedestal below the station's footprint (not the whole space underneath).
add(40.74,42,-94.03,-74.93,749.4,775.6)
// Front grille of the single west-wall impeller; the wall remains reachable outside its rim.
const grille={x:-62.35,s:701,eye:-73,r:22.48}
const trunk={eye:-96.5,s:701,east:39.22,elbow:7,r:2.35}
const elbowArc=Array.from({length:8},(_,i)=>{
  const t=i/7
  return [trunk.east-trunk.elbow*(1-t)**2,trunk.s+trunk.elbow*t*t] as const
})
function sharesPipeVolume(x:number,y:number,s:number){
  // The sleeve crosses the floor west/east, then curves through a real bend toward the pumps.
  // Its collars are at the joints only, so a swimmer can pass close above either straight run.
  const westRadius=x<-59 ? 4-1.48*clamp((x+64)/5) : 2.35
  const dy=y-trunk.eye, ds=s-trunk.s
  if(x<=trunk.east-trunk.elbow && ds*ds+dy*dy<(westRadius+skin)**2)return true
  const dx=x-trunk.east, r2=(trunk.r+skin)**2
  if(s>=trunk.s+trunk.elbow && s<=746.6 && dx*dx+dy*dy<r2)return true
  if(x>29.5 && s>698.2 && s<710.8 && dy*dy<r2){
    for(let i=1;i<elbowArc.length;i++){
      const [x0,s0]=elbowArc[i-1],[x1,s1]=elbowArc[i]
      const a=x1-x0,b=s1-s0,t=clamp(((x-x0)*a+(s-s0)*b)/(a*a+b*b))
      if((x-x0-t*a)**2+(s-s0-t*b)**2+dy*dy<r2)return true
    }
  }
  // The two visible vertical straight sections, shy of the curved shoulders.
  return (y>-94.6 && y<-67.9 && dx*dx+(s-747.7)**2<(1.88+skin)**2) ||
    (y>-88.8 && y<-68.4 && (x-39.97)**2+(s-777.88)**2<(1.53+skin)**2)
}
function hits(x:number,y:number,s:number,a:WaterAccessFrame,walk:boolean) {
  if(x<grille.x+skin && (s-grille.s)**2+(y-grille.eye)**2<(grille.r+skin)**2)return true
  if(!walk && sharesPipeVolume(x,y,s))return true
  const feet=walk ? y-1.7+.05 : y-skin
  if(boxes.some(([l,r,b,t,n,f])=>x>l-skin && x<r+skin && y+skin>b && feet<t && s>n-skin && s<f+skin))return true
  const gap=(door:number,open:number)=>Math.abs(x-door)<.13+skin && s>759-skin && s<763+skin &&
      y+skin>floor && feet<-67.5 && open<.98
  return gap(outer,a.outer) || gap(inner,a.inner)
}

export function moveInHall(p:Player,x:number,eye:number,s:number,walking:boolean) {
  const px=p.x, py=p.y+1.7, ps=-p.z
  const near=routeAt(poolEntryS), far=routeAt(poolExitS)
  // Block the solid end walls; lining up with the mouths is a real action, not an X/Y snap.
  if(ps>=poolEntryS && s<poolEntryS+skin && Math.hypot(x-near.x,eye-near.y-1.7)>3.05-skin) s=poolEntryS+skin
  if(ps<=poolExitS && s>poolExitS-skin && (p.access.outlet<1 ||
    Math.abs(x-far.x)>far.width/2-skin || Math.abs(eye-far.y-1.7)>5-skin)) s=poolExitS-skin
  const lo=poolBounds.floor+skin, hi=poolBounds.roof-skin
  x=clamp(x,poolBounds.left+skin,poolBounds.right-skin)
  eye=clamp(eye,lo,hi)
  // Solve the independent axes, keeping the tangent velocity against walls and fixtures.
  if(hits(x,py,ps,p.access,walking))x=px
  if(hits(x,py,s,p.access,walking))s=ps
  if(hits(x,eye,s,p.access,walking))eye=py
  if(x===px)p.vx=0
  if(s===ps)p.vz=0
  if(eye===py)p.vy=0
  return {x,eye,s}
}
