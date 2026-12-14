import { useEffect, useState } from 'react'
import { displayName, records } from './profile'
import s from './Sheet.module.css'

// Черновая раскадровка. Содержание рабочих эпизодов общее с резюме.
const report = [
  { heading: displayName, subtitle: 'Передача смены', stack: 'Fullstack-разработчик',
    text: `Привет. Я ${displayName}, инженер станции. Пока ты осваиваешься, покажу, что здесь делал. Начнём со стола. Видишь лист с кнопками?` },
  ...records,
  { heading: 'Два удара', subtitle: 'Связь между постами', stack: 'Конец записи',
    text: 'Раньше мы с напарником так перекликались. Два удара по трубе означают «я здесь». Вот, кажется, и всё. Если заблудишься, постучи два раза.' },
]
const seconds = 60

export function Report({ close }: { close: () => void }) {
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
    <small>Архив смен &nbsp; / &nbsp; 0{index + 1} — 0{report.length}</small>
    <article>
      <small>{frame.subtitle}</small>
      <h2 id="page-heading" className={index === 0 ? s.name : undefined}>{frame.heading}</h2>
      <p className={s.lead}>{frame.text}</p>
      <span>{frame.stack}</span>
    </article>
    <div className={s.playback}>
      <button onClick={() => setPaused(!paused)}>{paused ? 'Продолжить' : 'Пауза'}</button>
      <input type="range" min={0} max={seconds} step={.25} value={time} aria-label="Перемотка отчёта"
        onChange={ev => setTime(ev.currentTarget.valueAsNumber)}/>
      <small>00:{String(Math.floor(time)).padStart(2,'0')}</small>
    </div>
  </div>
}

export function Desk({ navigate, close }: { navigate: (next: 'resume' | 'report') => void, close: () => void }) {
  return <>
    <h2 id="page-heading">Журнал смены</h2>
    <small>Последняя запись · <span className={s.name}>{displayName}</span></small>
    <p className={s.lead}>Сброс опять забрал всю воду. Ушёл в нижнюю насосную. Вернусь к поливу.</p>
    <p>На схеме карандашом отмечен путь через лифт «01». На полях — рисунки одного дерева, от ростка с двумя листьями до бонсая за окном.</p>
    <p>На двери нацарапано «Два удара — я здесь».</p>
    <h3>Компьютер</h3>
    <div className={s.options}>
      <button onClick={() => navigate('resume')}>Открыть резюме ↗</button>
      <button onClick={() => navigate('report')}>Посмотреть запись · 1 мин</button>
    </div>
    <button className={s.action} onClick={close}>Вернуться в вагончик →</button>
  </>
}

export function Bonsai({ close }: { close: () => void }) {
  return <>
    <h2 id="page-heading">Бонсай</h2>
    <small>Подача воды прервана</small>
    <p className={s.lead}>На ветке свежий срез. Ствол обвит медной проволокой. Кто-то недавно ухаживал за деревом.</p>
    <p>Земля сухая. В бачке есть аварийный запас, но без проточной воды теплица перегревается. Крышка открылась автоматически.</p>
    <p>Медная трубка тянется к лифту «01». На бирке — «Нижняя насосная».</p>
    <button className={s.action} onClick={close}>Продолжить поиски →</button>
  </>
}
