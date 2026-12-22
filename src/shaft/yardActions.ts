import type { Player } from './motion.ts'
import { lanternSite,nearDoll,nearServicePanel } from './serviceWalk.ts'
import { nearFinalLantern } from './returnLantern.ts'
import { reachableItem } from './treeCart.ts'
import { broomTarget,carriesBlower,nearestBroom } from './yardSweeping.ts'
import { yardProps } from './repairYard.ts'
import { deckHeight } from './starter.ts'

export function nearUpperPanel(p:Pick<Player,'x'|'y'|'z'|'grounded'>,reachBonus=0) {
  const [x,z,width]=yardProps.cabinet
  const dx=p.x-x,dz=p.z-z
  // The door faces east; the cabinet itself cannot be operated through its back.
  return p.grounded && Math.abs(p.y-deckHeight)<.5 && dx>width/2+.065 && Math.hypot(dx,dz)<2.06+reachBonus
}

type ActionOptions={reachBonus?:number;online?:boolean;relayUsable?:boolean}

export function yardAction(player: Player,upperPanelAvailable=false,{reachBonus=0,online=true,relayUsable=true}:ActionOptions={}) {
  if (nearFinalLantern(player,reachBonus)) return 'returnLantern'
  const blowerHeld=carriesBlower(player.broom)
  if(player.broom.held&&!blowerHeld)return broomTarget(player.broom,player.x,player.z,player.grounded,player.y)
  const nearbyProp = reachableItem(player,reachBonus)
  const prop = !online && (nearbyProp==='desk'||nearbyProp==='radio') ? null : nearbyProp
  if (prop === 'rolling') return prop
  if (online && nearDoll(player,1.85+reachBonus)) return 'doll'
  if (relayUsable && nearServicePanel(player,reachBonus)) return 'pylonPanel'
  if (online && player.grounded && player.liftProgress===0 && Math.abs(player.y-lanternSite.y)<.56 &&
      Math.hypot(player.x-lanternSite.x,player.z-lanternSite.z)<2.03+reachBonus) return 'serviceLantern'
  if (upperPanelAvailable && nearUpperPanel(player,reachBonus)) return 'upperPanel'
  const broom = broomTarget(player.broom, player.x, player.z, player.grounded, player.y,reachBonus)
  if(blowerHeld && prop)return prop
  if(prop && broom && nearestBroom(player.broom,player.x,player.z,player.y,reachBonus)?.rest)return prop
  return broom ?? prop
}
