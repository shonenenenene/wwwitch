export type TreeInspection = 'outside' | 'looking' | 'returning'
export type InspectionView = { yaw:number; pitch:number }

export function turnInspection(view:InspectionView,dx:number,dy:number,factor:number) {
  view.yaw=Math.min(.27,Math.max(-.27,view.yaw-dx*factor))
  view.pitch=Math.min(.22,Math.max(-.18,view.pitch-dy*factor))
}

// Drag-to-look does not depend on lock support. Only a genuine lock loss means Escape.
export function createInspectionPointer() {
  let captured=false
  return {
    start(locked:boolean){captured=locked},
    lost(locked:boolean){
      const result=captured && !locked
      captured=locked
      return result
    },
  }
}
