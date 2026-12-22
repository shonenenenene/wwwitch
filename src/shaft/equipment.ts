import type { BroomState } from './yardSweeping.ts'
import type { DarkGear } from './darkGear.ts'

const tools = ['broom','blower'] as const
const cycle = [null,...tools,'flare'] as const
type Equipment = typeof cycle[number]

export function activeEquipment(b:BroomState,g:DarkGear):Equipment{
  if(b.held)return tools[b.rack]
  return g.equipped && !g.stowed ? 'flare' : null
}

// The physical tools retain separate rest points when switching racks.
function focus(b:BroomState,rack:number){
  if(b.rack!==rack){
    const rest=b.drop
    b.drop=b.spareDrop
    b.spareDrop=rest
    b.rack=rack
  }
}

function clearGrip(b:BroomState){
  b.blowing=false
  b.airJet=b.sweepAt=null
  b.charge=b.windup=0
  b.readyAt=-Infinity
  b.held=false
}

export function takeTool(b:BroomState,rack:number){
  clearGrip(b)
  focus(b,rack)
  b.owned[rack]=true
  if(rack===1)b.inShaft=false
  b.drop=null
  b.held=true
}

export function releaseTool(b:BroomState){
  b.owned[b.rack]=false
  clearGrip(b)
}

export function stowFlare(g:DarkGear){
  if(!g.equipped || g.stowed)return
  g.stowed=true
  g.swing=g.charge=g.heldAge=0
  g.igniting=false
  if(g.lit)g.recovered=true
}

export function selectEquipment(b:BroomState,g:DarkGear,next:Equipment){
  clearGrip(b)
  if(next==='flare')g.stowed=false
  else stowFlare(g)
  if(next==='broom' || next==='blower'){
    focus(b,tools.indexOf(next))
    b.held=true
  }
}

export function cycleEquipment(b:BroomState,g:DarkGear,direction:1|-1){
  const start=cycle.indexOf(activeEquipment(b,g))
  for(let i=1;i<cycle.length;i++){
    const next=cycle[(start+direction*i+cycle.length)%cycle.length]
    if(next==='flare' && !g.equipped)continue
    // The projectile simulation owns the current rack until the tool lands.
    if(next && next!=='flare' && (!b.owned[tools.indexOf(next)] || b.flight || b.shaftLaunch))continue
    selectEquipment(b,g,next)
    return true
  }
  return false
}
