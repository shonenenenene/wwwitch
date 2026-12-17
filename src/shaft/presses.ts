import { routeAt, smooth } from './route.ts'

// Two staggered rams. Each impact starts a disturbance moving along the pipe.
export const period=13.6
export const propagationSpeed=48
export const presses = [645, 746].map((s, i) => {
  const {x,y}=routeAt(s)
  return {x:x+89,y:y-29,z:-s,s,offset:i*period/2}
})
type Press = typeof presses[number]
export function pressMotion(time:number, press:Press) {
  const t=time-press.offset
  const cycle=Math.floor(t/period)
  const age=t-cycle*period
  const lift=smooth(1.25,5.9,age)*(1-smooth(11.62,period,age)**2)
  const feed=smooth(4.1,9.3,age)
  return {age,cycle,lift,feed}
}

// Three loads share a belt. The flattened one falls out of view before reuse.
// Only the closing stroke can compress a load. Lifting never expands it.
export function loadPose(motion:ReturnType<typeof pressMotion>,slot:number){
  const lane=((slot-motion.cycle)%3+3)%3
  const x=(lane-motion.feed)*65
  const height=motion.age<4.1 ? 20 : Math.min(20,2.8+motion.lift*64)
  // Keep the belt velocity at take-off. Tipping lifts the trailing edge clear.
  const flight=lane===0 ? Math.max(0,motion.age-7.47) : 0
  return {
    x:flight>0 ? -65*smooth(4.1,9.3,7.47)-17.1*flight : x, y:-4.905*flight*flight, roll:flight*.86,
    height:lane===0 ? 2.8 : height, visible:lane===1 || (lane===0 && flight<6.1),
  }
}

export function pressure(time:number,s:number,press:Press) {
  const distance=Math.abs(s-press.s)
  const {age,cycle}=pressMotion(time-distance/propagationSpeed,press)
  const volume=1-smooth(5,94,distance)
  const force=volume*Math.exp(-age*4.9)
  return {age,cycle,volume,force}
}

export function tremor(time:number,s:number){
  let y=0,roll=0
  for(const press of presses){
    const {age,force}=pressure(time,s,press)
    y+=force*(.051*Math.sin(age*71)+.023*Math.sin(age*32))
    roll+=force*.007*Math.sin(age*49)
  }
  return {y,roll}
}
