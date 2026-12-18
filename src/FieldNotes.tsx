import { useEffect, useState } from 'react'
import { displayName } from './profile'
import { station04 } from './shaft/station04'
import { useLanguage } from './i18n'
import { fieldCopy, reportFrames } from './fieldText'
import s from './Sheet.module.css'

const seconds = 60

export function Report({ close }: { close: () => void }) {
  const language=useLanguage(), copy=fieldCopy[language], report=reportFrames(language)
  const [time, setTime] = useState(0)
  const [paused, setPaused] = useState(false)
  const index = Math.min(report.length - 1, Math.floor(time * report.length / seconds))
  const frame = report[index]
  useEffect(() => {
    if (paused) return
    const timer = window.setInterval(() => {
      if (!document.hidden) setTime(t => t + .25)
    }, 250)
    return () => clearInterval(timer)
  }, [paused])
  useEffect(() => { if (time >= seconds) close() }, [time, close])

  return <div className={s.report}>
    <small>{copy.archive} &nbsp; / &nbsp; 0{index + 1} — 0{report.length}</small>
    <article>
      <small>{frame.subtitle}</small>
      <h2 id="page-heading" className={index === 0 ? s.name : undefined}>{frame.heading}</h2>
      <p className={s.lead}>{frame.text}</p>
      <span>{frame.stack}</span>
    </article>
    <div className={s.playback}>
      <button onClick={() => setPaused(!paused)}>{paused ? copy.resume : copy.pause}</button>
      <input type="range" min={0} max={seconds} step={.25} value={time} aria-label={copy.seek}
        onChange={ev => setTime(ev.currentTarget.valueAsNumber)}/>
      <small>00:{String(Math.floor(time)).padStart(2,'0')}</small>
    </div>
  </div>
}

export function Desk({ navigate, close }: { navigate: (next: 'resume' | 'report') => void, close: () => void }) {
  const copy=fieldCopy[useLanguage()].desk
  return <>
    <h2 id="page-heading">{copy.title}</h2>
    <small>{copy.latest} · <span className={s.name}>{displayName}</span></small>
    <p className={s.lead}>{copy.entry}</p>
    <p>{copy.map(station04)}</p>
    <p>{copy.door}</p>
    <h3>{copy.terminal}</h3>
    <div className={s.options}>
      <button onClick={() => navigate('resume')}>{copy.cv} ↗</button>
      <button onClick={() => navigate('report')}>{copy.record}</button>
    </div>
    <button className={s.action} onClick={close}>{copy.back} →</button>
  </>
}
