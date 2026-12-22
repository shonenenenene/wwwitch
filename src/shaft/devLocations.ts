import { resetDarkGear, type DarkGear } from './darkGear.ts'
import { neutral, reset, type Input, type Player } from './motion.ts'
import { layers } from './route.ts'

const anchors=[0,1,9,13] as const
export const devLocations=anchors.map((checkpoint,layer)=>({checkpoint,layer,label:layers[layer]}))
type DevLocation=(typeof devLocations)[number]

export function placeAtDevLocation(player:Player,input:Input,gear:DarkGear,destination:DevLocation){
  Object.assign(input,neutral(),{waterBoost:false})
  reset(player,input,destination.checkpoint,true)
  resetDarkGear(gear,!gear.engulf)
}
