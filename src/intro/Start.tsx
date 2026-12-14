import { displayName } from '../profile'
import s from '../App.module.css'
import ui from './Start.module.css'

type Props = {
  ready: boolean
  failed: boolean
  found: boolean
  resume: () => void
  deploy: () => void
}

export function Start({ ready, failed, found, resume, deploy }: Props) {
  return <>
    {(found || failed) && <section className={s.hero}>
      <p className={s.role}><i/>Fullstack Developer · 4 года опыта</p>
      <h1 className={ui.name}>{displayName}</h1>
      <div className={s.actions}>
        <button className={s.primary} onClick={resume}>
          Открыть резюме
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <path d="M2 10h15m-6-6 6 6-6 6"/>
          </svg>
        </button>
        {!failed && <button className={s.secondary} onClick={deploy} disabled={!ready}>
          Высадить робота
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M9 1v11m-5-5 5 5 5-5M2 15.5h14"/>
          </svg>
        </button>}
      </div>
      {failed && <p className={s.note}>3D-сцена недоступна. Все материалы есть в резюме.</p>}
    </section>}
    {!failed && <div className={ui.target} data-found={found} role="status">
      <div className={ui.radar} aria-hidden="true">
        <div className={ui.sweep}/>
        <div className={ui.ranges}/>
        {found && <i/>}
      </div>
      <span>{found ? 'Обнаружены признаки жизни' : 'Поиск сигнала'}</span>
    </div>}
  </>
}
