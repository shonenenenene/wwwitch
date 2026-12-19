type Point={x:number;y:number;z:number}
export type InteractionAim={yaw:number;pitch:number}
export type InteractionInput='keys'|'touch'

// Horizontal reach only; facing, occlusion and floor checks still apply.
export const interactionReachBonus=(mode:InteractionInput)=>mode==='touch'?.62:.24

// Camera yaw/pitch are YXZ. A broad forward cone tolerates the nearby edges of
// an object, but no horizontal rotation can turn a rear action into a valid one.
export function facesInteractionPoint(p:Point,aim:InteractionAim,x:number,y:number,z:number,cosine=.48) {
  const dx=x-p.x,dy=y-p.y-1.7,dz=z-p.z
  const square=dx*dx+dy*dy+dz*dz
  if(square<.0004)return true
  const flatX=-Math.sin(aim.yaw),flatZ=-Math.cos(aim.yaw)
  const horizontal=dx*flatX+dz*flatZ
  const facing=horizontal*Math.cos(aim.pitch)+dy*Math.sin(aim.pitch)
  return facing>0 && facing*facing>=cosine*cosine*square
}
