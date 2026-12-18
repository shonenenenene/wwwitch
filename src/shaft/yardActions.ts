import type { Player } from './motion.ts'
import { nearServicePanel } from './serviceWalk.ts'
import { reachableItem } from './treeCart.ts'
import { broomTarget } from './yardSweeping.ts'

export function yardAction(player: Player) {
  const prop = reachableItem(player)
  if (prop === 'rolling') return prop
  if (nearServicePanel(player)) return 'pylonPanel'
  const broom = broomTarget(player.broom, player.x, player.z, player.grounded)
  return broom ?? prop
}
