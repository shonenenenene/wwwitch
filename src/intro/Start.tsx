import type { RefObject } from 'react'
import { pick, useLanguage } from '../i18n'
import ui from './Start.module.css'

type Props = {
  tracker?: RefObject<HTMLDivElement | null>
  instruments?: RefObject<HTMLDivElement | null>
  ready: boolean
  failed: boolean
  found: boolean
  resume: () => void
  deploy: () => void
}

function DossierPortrait() {
  return <svg className={ui.portrait} data-dossier-portrait="" viewBox="0 0 64 108" fill="currentColor"
    aria-hidden="true">
    {/* Safety-sign silhouette: solid hard hat, blank face and a rounded workwear profile. */}
    <path data-engineer-helmet="" fillRule="evenodd" d="M20 21a1.7 1.7 0 0 1 1.7-1.7h.9c0-5.7 2.7-9.5 7.3-10.5V7.5h4.2v1.3c4.6 1 7.3 4.8 7.3 10.5h.9a1.7 1.7 0 0 1 0 3.4H21.7A1.7 1.7 0 0 1 20 21Zm7-2.7h1.2c.2-3.1.9-5.3 1.8-6.7h-1c-1.1 1.5-1.8 3.8-2 6.7Z"/>
    <path d="M25 24h14c-.6 5-3.3 8-7 8s-6.4-3-7-8Z"/>
    <path data-engineer-silhouette="" fillRule="evenodd" d="M25.2 33.4c1.9 1.6 3.9 2.3 6.8 2.3 2.8 0 4.8-.7 6.8-2.3l5.5 2c4.1 1.5 5.3 5.5 6.4 10.4l2.2 10.5 2.3 12c.5 2.8-.5 4.7-2.7 5.1-2 .4-3.6-1-4.1-3.1l-4-13.6-1.9-7.9-1.3 10.4c-.5 3.7.7 7.4.4 11.6l-1.4 13.5-.6 10.9 3.5 2.7c1.7 1.4 1 3.9-1.3 3.9h-8c-1.5 0-2.2-1.2-2-2.6l.5-4.2-.5-11.3.15-12.6c0-.7-.35-1.1-.85-1.1s-.85.4-.85 1.1l.15 12.6-.5 11.3.5 4.2c.2 1.4-.5 2.6-2 2.6h-8c-2.3 0-3-2.5-1.3-3.9l3.5-2.7-.6-10.9-1.4-13.5c-.3-4.2.9-7.9.4-11.6l-1.3-10.4-1.9 7.9-4 13.6c-.5 2.1-2.1 3.5-4.1 3.1-2.2-.4-3.2-2.3-2.7-5.1l2.3-12 2.2-10.5c1.1-4.9 2.3-8.9 6.4-10.4Zm-1.6 25.8v1.4h16.8v-1.4Zm-9.3-3.5.35-1.25 3.3.85-.35 1.25Zm35.4 0-.35-1.25-3.3.85.35 1.25ZM24 78.9l.1 1.25 4.4-.45-.1-1.25Zm16 0-.1 1.25-4.4-.45.1-1.25Z"/>
  </svg>
}

function DossierPencil() {
  return <svg className={ui.pencil} data-dossier-pencil="" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m4 20 1.2-5.1L16.9 3.2a1.8 1.8 0 0 1 2.5 0l1.4 1.4a1.8 1.8 0 0 1 0 2.5L9.1 18.8 4 20Z"/>
    <path d="m14.7 5.5 3.8 3.8M5.2 14.9l3.9 3.9m-3.7 1.6H11"/>
  </svg>
}

export function Start({ ready, failed, found, resume, deploy, tracker, instruments }: Props) {
  const language = useLanguage()
  const t = (ru:string, en:string) => pick(language,ru,en)
  const status = failed ? t('3D-сцена недоступна','3D scene unavailable')
    : found ? t('Обнаружены признаки жизни','Life signs detected') : t('Поиск сигнала','Searching for signal')

  return <>
    {!failed && <>
      <div ref={tracker} className={ui.sight} data-found={found} data-life-tracker="" aria-hidden="true">
        <svg viewBox="0 0 100 100" fill="none" stroke="currentColor">
          <path vectorEffect="non-scaling-stroke" d="M1 15V1h14M85 1h14v14M99 85v14H85M15 99H1V85"/>
        </svg>
        <span className={ui.lock} data-life-lock={found ? '' : undefined}>{status}</span>
      </div>
      <div ref={instruments} className={ui.instruments} aria-label={t('Приборы дрона','Drone instruments')} role="group">
        {([
          ['altitude', t('Высота','Altitude'), t('м','m')],
          ['heading', t('Курс','Heading'), '°'],
          ['signal', t('Сигнал','Signal'), '%'],
        ] as const).map(([field,label,unit]) =>
          <div className={ui.gauge} key={field} data-gauge={field}>
            {field==='heading' && <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 3 21l9-5 9 5Z" fill="currentColor"/></svg>}
            {field==='signal' && <i aria-hidden="true"/>}
            <span className={ui.gaugeLabel}>{label}</span>
            <span className={ui.gaugeValue}><span data-readout={field}>—</span><small>{unit}</small></span>
          </div>)}
      </div>
    </>}
    <section className={ui.console} aria-labelledby="drone-console-name">
      <header className={ui.top}>
        <div className={ui.identity}>
          <h1 id="drone-console-name">{t('КОНТУР','CONTOUR')}</h1>
          <span aria-hidden="true">/</span>
          <span data-drone-id="">{t('ФЛОРА-81','FLORA-81')}</span>
        </div>
        <div className={ui.links}>
          <button type="button" className={ui.dossier} data-start-dossier="" onClick={resume}>
            <DossierPencil/><DossierPortrait/><span>{t('ОТКРЫТЬ КАРТОЧКУ ИНЖЕНЕРА СЕКТОРА','OPEN SECTOR ENGINEER CARD')}</span>
          </button>
        </div>
      </header>
      <div className={ui.actions}>
        <p role="status">
          {!failed && <span className={ui.bars} aria-hidden="true" data-linked={found}><i/><i/><i/><i/><i data-signal-fade=""/></span>}
          {found && !failed ? <><span className={ui.announcement}>{status}</span><span aria-hidden="true">{t('Сигнал получен','Signal received')}</span></> : status}
        </p>
      </div>
      {!failed && <button type="button" className={ui.land} disabled={!ready} onClick={deploy}>
        <span>{t('Высадка','Deploy')}</span>
      </button>}
    </section>
  </>
}
