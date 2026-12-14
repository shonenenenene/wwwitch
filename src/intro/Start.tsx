import { displayName } from '../profile'
import ui from './Start.module.css'

type Props = {
  ready: boolean
  failed: boolean
  found: boolean
  resume: () => void
  deploy: () => void
}

export function Start({ ready, failed, found, resume, deploy }: Props) {
  const status = failed ? '3D-сцена недоступна' : found ? 'Обнаружены признаки жизни' : 'Поиск сигнала'

  return <>
    {!failed && <svg className={ui.sight} data-found={found} aria-hidden="true"
      viewBox="0 0 100 100" fill="none" stroke="currentColor">
      <path vectorEffect="non-scaling-stroke" d="M1 15V1h14m70 0h14v14m0 70v14H85m-70 0H1V85M1 50h6m86 0h6M50 1v6m0 86v6"/>
      <path vectorEffect="non-scaling-stroke" d="M43 50h4m6 0h4M50 43v4m0 6v4"/>
    </svg>}

    <section className={ui.console} data-scanning={!found && !failed}>
      <p className={ui.signal} role="status">
        <svg width="23" height="16" viewBox="0 0 23 16" stroke="currentColor" strokeWidth="3" aria-hidden="true">
          {failed
            ? <path d="M5 2l12 12M5 14 17 2"/>
            : <><path d="M2 15v-4"/><path d="M8 15V8"/><path d="M14 15V5"/><path d="M20 15V1"/></>}
        </svg>
        <span key={status}>{status}</span>
      </p>
      <h1 className={ui.name}>{displayName}</h1>
      <p className={ui.role}>Fullstack Developer <span>/</span> 4 года опыта</p>
      <button className={ui.action} disabled={!ready && !failed} onClick={failed ? resume : deploy}>
        {failed ? 'Открыть резюме' : 'Высадить робота'}
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d={failed ? 'M4 11h14m-6-6 6 6-6 6' : 'M11 2v12m-5-5 5 5 5-5M3 16v3h16v-3'}/>
        </svg>
      </button>
    </section>
  </>
}
