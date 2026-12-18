export const firstMissionDelay=1

// The HUD can unmount on pause or during inspection. Keep this latch for the run,
// separate from caption translation and the sound cue.
export function createMissionNotice(delay=0) {
  let shown:string|null=null, remaining=Math.max(0,delay)
  return {
    get ready(){return remaining===0},
    advance(seconds:number) {
      if(remaining===0 || seconds<=0 || !Number.isFinite(seconds))return false
      remaining=remaining-seconds<1e-8 ? 0 : remaining-seconds
      return remaining===0
    },
    present(id:string) {
      if(remaining>0 || id===shown)return false
      shown=id
      return true
    },
    clear(delay=0){shown=null;remaining=Math.max(0,delay)},
  }
}
