import { useLayoutEffect,useRef } from 'react'
import type { createMissionNotice } from './missionNotice'
import s from './App.module.css'

export function MissionNote({goal,text,notice,visible}:{
  goal:string;text:string;notice:ReturnType<typeof createMissionNotice>;visible:boolean
}){
  const row=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    if(row.current && notice.present(goal))row.current.dataset.missionUpdating='true'
  },[goal,notice,visible])

  // Keep the live region mounted on a normal objective change; only the visual
  // row is keyed so a short succession of updates restarts the pulse cleanly.
  return <div aria-live="polite" aria-atomic="true">
    {visible && <div key={goal} ref={row} data-mission-note={goal} className={`${s.subgoal} ${s.missionNote}`}>
      <span className={s.missionSweep} aria-hidden="true"/>
      <span className={s.missionWarning} aria-hidden="true" onAnimationEnd={event=>{
        const line=event.currentTarget.parentElement
        if(line)delete line.dataset.missionUpdating
      }}>!</span>
      <span className={s.missionCopy}>{text}</span>
    </div>}
  </div>
}
