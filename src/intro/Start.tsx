import type { RefObject } from 'react'
import { pick, useLanguage } from '../i18n'
import { displayName } from '../profile'
import ui from './Start.module.css'

type Props = {
  tracker?: RefObject<HTMLDivElement | null>
  ready: boolean
  failed: boolean
  found: boolean
  resume: () => void
  deploy: () => void
}

export function Start({ ready, failed, found, resume, deploy, tracker }: Props) {
  const language=useLanguage()
  const t=(ru:string,en:string)=>pick(language,ru,en)
  const life=t('Обнаружены признаки жизни','Life signs detected')
  const status = failed ? t('3D-сцена недоступна','3D scene unavailable')
    : found ? t('Цель: ФЛОРА-11','Target: FLORA-11') : t('Поиск сигнала','Searching for signal')

  return <>
    {!failed && <div ref={tracker} className={ui.sight} data-found={found} data-life-tracker="" aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor">
        <path vectorEffect="non-scaling-stroke" d="M1 15V1h14M85 1h14v14M99 85v14H85M15 99H1V85"/>
      </svg>
      {found && <span className={ui.lock} data-life-lock="">{life}</span>}
    </div>}

    <section className={ui.console} data-scanning={!found && !failed}>
      <p className={ui.signal} role="status">
        <svg width="23" height="16" viewBox="0 0 23 16" stroke="currentColor" strokeWidth="3" aria-hidden="true">
          {failed
            ? <path d="M5 2l12 12M5 14 17 2"/>
            : <><path d="M2 15v-4"/><path d="M8 15V8"/><path d="M14 15V5"/><path d="M20 15V1"/></>}
        </svg>
        <span key={status}>{status}</span>
        {found && !failed && <span className={ui.srOnly}>{life}</span>}
      </p>
      <h1 className={ui.name}>{displayName}</h1>
      <p className={ui.role}>Fullstack Developer <span>/</span> {t('4 года опыта','4 years of experience')}</p>
      <button className={ui.action} disabled={!ready && !failed} onClick={failed ? resume : deploy}>
        {failed ? t('Открыть резюме','Open résumé') : t('Высадить робота','Deploy robot')}
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d={failed ? 'M4 11h14m-6-6 6 6-6 6' : 'M11 2v12m-5-5 5 5 5-5M3 16v3h16v-3'}/>
        </svg>
      </button>
    </section>
  </>
}
