import type { Player } from './motion.ts'
import { lanternSite,nearDoll,nearServicePanel } from './serviceWalk.ts'
import { nearFinalLantern } from './returnLantern.ts'
import { reachableItem } from './treeCart.ts'
import { broomTarget,nearestBroom } from './yardSweeping.ts'
import { yardProps } from './repairYard.ts'
import { deckHeight } from './starter.ts'

export function nearUpperPanel(p:Pick<Player,'x'|'y'|'z'|'grounded'>) {
  const [x,z,width]=yardProps.cabinet
  const dx=p.x-x,dz=p.z-z
  // The door faces east; the cabinet itself cannot be operated through its back.
  return p.grounded && Math.abs(p.y-deckHeight)<.5 && dx>width/2+.065 && Math.hypot(dx,dz)<2.06
}

export function yardAction(player: Player,upperPanelAvailable=false) {
  if(player.broom.held)return broomTarget(player.broom,player.x,player.z,player.grounded,player.y)
  if (nearFinalLantern(player)) return 'returnLantern'
  const prop = reachableItem(player)
  if (prop === 'rolling') return prop
  if (nearDoll(player)) return 'doll'
  if (nearServicePanel(player)) return 'pylonPanel'
  if (player.grounded && player.liftProgress===0 && Math.abs(player.y-lanternSite.y)<.56 &&
      Math.hypot(player.x-lanternSite.x,player.z-lanternSite.z)<2.03) return 'serviceLantern'
  if (upperPanelAvailable && nearUpperPanel(player)) return 'upperPanel'
  const broom = broomTarget(player.broom, player.x, player.z, player.grounded, player.y)
  if(prop && broom && nearestBroom(player.broom,player.x,player.z,player.y)?.rest)return prop
  return broom ?? prop
}
