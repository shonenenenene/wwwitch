type Schedule = (fn:()=>void,delay:number)=>()=>void
const schedule:Schedule=(fn,delay)=>{
  const timer=setTimeout(fn,delay)
  return ()=>clearTimeout(timer)
}

// Не буферизуем клики: новый поворот возможен только по новому нажатию
// после того, как конверт долетел, а стрелка успела закончить оборот.
export function createRecordFlipGate(onReady:()=>void,now=()=>performance.now(),later:Schedule=schedule) {
  let sequence=0
  let pending:{turn:number,started:number,acknowledged:boolean,cancel?:()=>void}|undefined

  return {
    start() {
      if(pending)return null
      const turn=++sequence
      pending={turn,started:now(),acknowledged:false}
      return turn
    },
    settled(turn:number) {
      const current=pending
      if(!current || current.turn!==turn || current.acknowledged)return
      current.acknowledged=true
      const complete=()=>{
        if(pending!==current)return
        pending=undefined
        onReady()
      }
      const left=Math.max(0,560-(now()-current.started))
      if(left>0)current.cancel=later(complete,left)
      else complete()
    },
    reset() {
      pending?.cancel?.()
      pending=undefined
      sequence=0
    },
  }
}
