import { useLayoutEffect, useRef } from 'react'
import { captionFadeSeconds } from './shaft/captionLane'
import type { IntroQuest } from './shaft/introQuest'
import { useLanguage } from './i18n'
import s from './Caption.module.css'

// Paint opacity from the same clock that advances dialogue, not a wall-clock CSS timer:
// a pause, skipped line, slow GPU or locale switch cannot desynchronise the fade.
export function Caption({quest}:{quest:IntroQuest}){
  const element=useRef<HTMLParagraphElement>(null)
  const lang=useLanguage(), speech=quest.speech
  useLayoutEffect(()=>{
    const node=element.current
    if(!node || !speech)return
    const id=speech.id
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
    let raf=0
    const paint=()=>{
      const frame=quest.speech
      if(!frame||frame.id!==id)return
      const t=Math.max(0,Math.min(1,frame.age/captionFadeSeconds,(frame.duration-frame.age)/captionFadeSeconds))
      node.style.opacity=reduced.matches?'1':String(t*t*(3-2*t))
      raf=requestAnimationFrame(paint)
    }
    paint();return ()=>cancelAnimationFrame(raf)
  },[quest,speech?.id])
  return <div className={s.region} role="status" aria-live="polite" aria-atomic="true">
    {speech&&<p ref={element} key={speech.id} className={s.line}
      data-caption-id={speech.id} data-caption-duration={speech.duration} data-caption-queued={speech.queued}
      data-operator-caption={speech.group!=='radio'?'':undefined} data-radio-caption={speech.group==='radio'?'':undefined}>
      {speech.group==='radio'&&<span className={s.radio}>{lang==='ru'?'Кукла':'Doll'} · </span>}
      {speech.text}
    </p>}
  </div>
}
