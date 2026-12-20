import { routeAt, smooth } from './route.ts'

// The two high-current rails fire half a cycle apart beneath the glass.
export const period=13.6
export const propagationSpeed=48
export const rails = [645, 746].map((s, i) => {
  const {x,y}=routeAt(s)
  return {x:x-58,y:y-29,z:-s,s,offset:i*period/2}
})
type Rail = typeof rails[number]
export function pulsePhase(time:number, rail:Rail) {
  const t=time-rail.offset
  const cycle=Math.floor(t/period)
  const age=t-cycle*period
  return {age,cycle}
}

export function pressure(time:number,s:number,rail:Rail) {
  const distance=Math.abs(s-rail.s)
  const {age,cycle}=pulsePhase(time-distance/propagationSpeed,rail)
  const volume=1-smooth(5,94,distance)
  const force=volume*Math.exp(-age*4.9)
  return {age,cycle,volume,force}
}

export function tremor(time:number,s:number){
  let y=0,roll=0
  for(const rail of rails){
    const {age,force}=pressure(time,s,rail)
    y+=force*(.051*Math.sin(age*71)+.023*Math.sin(age*32))
    roll+=force*.007*Math.sin(age*49)
  }
  return {y,roll}
}
