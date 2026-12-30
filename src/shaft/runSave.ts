import { placeAtDeployment } from '../intro/flight.ts'
import { type Player, type Input, neutral, reset } from './motion.ts'
import { type IntroQuest, type SavedPhase } from './introQuest.ts'
import { type DarkGear, resetDarkGear } from './darkGear.ts'
import { activeEquipment, selectEquipment, takeTool } from './equipment.ts'
import { freshShade, shadeDriftDuration, shadeStations } from './shadeEncounters.ts'
import { checkpoints } from './route.ts'
import { descent, serviceFloorHeight } from './serviceWalk.ts'
import { placeAtTower } from './returnLantern.ts'

export const runKey='wwwitch-run-v1'
type Session={player:Player;input:Input;quest:IntroQuest;gear:DarkGear}
type Slot=Pick<Storage,'getItem'|'setItem'|'removeItem'>
type Progress={
  checkpoint:number; tower:boolean; phase:SavedPhase; treeSeen:boolean; greeted:boolean
  broom:boolean; blower:boolean; flare:boolean; lit:boolean
  hand:ReturnType<typeof activeEquipment>; shades:boolean[]; removedLitter?:number[]
}

function valid(data:Progress):boolean{
  return !!data && Number.isInteger(data.checkpoint) && data.checkpoint>=0 && data.checkpoint<checkpoints.length &&
    ['life','search','computer','fault','relay','powered','read'].includes(data.phase) &&
    (!data.checkpoint || (!data.tower && data.phase==='read')) &&
    [data.tower,data.treeSeen,data.greeted,data.broom,data.blower,data.flare,data.lit].every(v=>typeof v==='boolean') &&
    (!data.lit || data.flare) &&
    (data.hand===null || (['broom','blower','flare'].includes(data.hand) && data[data.hand])) &&
    Array.isArray(data.shades) && data.shades.length===shadeStations.length && data.shades.every(v=>typeof v==='boolean')
}

function snapshot({player:p,quest,gear}:Session):Progress|null{
  if(p.falling || gear.engulf || (p.liftProgress>0 && p.liftProgress<1))return null
  // Resume before the unstable vortex, or on the centreline of the automated ride.
  const checkpoint=p.liftProgress===0?0:p.checkpoint===7?6:p.checkpoint
  return {
    checkpoint,tower:checkpoint===0 && serviceFloorHeight(p.x,p.z)===descent.bottom,
    phase:quest.savedPhase,treeSeen:quest.treeSeen,greeted:quest.greeted,
    removedLitter:[...p.broom.cleanup.removed],
    broom:p.broom.owned[0],blower:p.broom.owned[1],flare:gear.equipped,lit:gear.equipped && gear.lit,
    hand:activeEquipment(p.broom,gear),shades:gear.shades.map(shade=>!freshShade(shade)),
  }
}

export function createRunSave(storage?:Slot){
  const db=()=>storage??window.localStorage
  let current:Progress|null=null,enabled=false,elapsed=0,persistent=true
  try{
    const data=JSON.parse(db().getItem(runKey)??'null')
    if(valid(data))current=data
  }catch{ persistent=false }
  let last=JSON.stringify(current)
  return {
    get current(){return current},
    get persistent(){return persistent},
    enable(){enabled=true;elapsed=1},
    disable(){enabled=false},
    clear(){
      enabled=false;current=null;last='null'
      try{db().removeItem(runKey);persistent=true}catch{persistent=false}
    },
    // Frame updates are sampled. Pause, pagehide and key events flush immediately.
    capture(session:Session,dt?:number){
      if(!enabled)return
      if(dt!==undefined && (elapsed+=dt)<.6)return
      elapsed=0
      const next=snapshot(session)
      if(!next || !valid(next))return
      const raw=JSON.stringify(next)
      if(raw===last)return
      current=next
      last=raw
      try{db().setItem(runKey,raw);persistent=true}catch{persistent=false}
    },
    restore({player,input,quest,gear}:Session){
      if(!current)return false
      const data=current
      quest.reset(data.phase,data)
      Object.assign(input,neutral(),{waterBoost:false,gridPowered:quest.powered,liftUnlocked:quest.liftUnlocked})
      reset(player,input,data.checkpoint,false)
      if(data.tower)placeAtTower(player,input)
      else if(!data.checkpoint)placeAtDeployment(player,input)
      player.serviceLamp=quest.lamp
      if(Array.isArray(data.removedLitter)){
        for(const id of data.removedLitter)if(Number.isInteger(id)&&id>=0)player.broom.cleanup.removed.add(id)
      }
      resetDarkGear(gear)
      if(data.broom)takeTool(player.broom,0)
      if(data.blower)takeTool(player.broom,1)
      if(data.flare){
        gear.equipped=gear.hasFlare=true
        gear.remaining=Infinity
        gear.lit=gear.recovered=data.lit
      }
      selectEquipment(player.broom,gear,data.hand)
      gear.shades.forEach((shade,i)=>{
        if(data.shades[i]){shade.dispersed=true;shade.airAge=shadeDriftDuration}
      })
      return true
    },
  }
}
