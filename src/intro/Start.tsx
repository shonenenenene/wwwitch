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

function Glyph({ kind }: { kind: 'land' | 'card' }) {
  const shape = {
    land: 'M12 2v20m-8-8 8 8 8-8',
    card: 'M5 19 19 5M6 5h13v13',
  }[kind]
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d={shape}/>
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
            <span>{t('Карточка Сектор-инженера','Sector Engineer Card')}</span><Glyph kind="card"/>
          </button>
        </div>
      </header>
      <div className={ui.actions}>
        <p role="status">
          {!failed && <span className={ui.bars} aria-hidden="true" data-linked={found}><i/><i/><i/><i/><i/></span>}
          {found && !failed ? <><span className={ui.announcement}>{status}</span><span aria-hidden="true">{t('Сигнал получен','Signal received')}</span></> : status}
        </p>
        {!failed && <button type="button" className={ui.land} disabled={!ready} onClick={deploy}>
          <svg className={ui.dial} aria-hidden="true" viewBox="0 0 140 140" fill="none" stroke="currentColor">
            <circle cx="70" cy="70" r="65" strokeDasharray="1 4.105" strokeWidth="4"/>
            <circle cx="70" cy="70" r="60" strokeOpacity=".44"/>
            <circle cx="70" cy="70" r="68" strokeDasharray="27 79.81" transform="rotate(-11 70 70)"/>
            <path d="M70 0v12M70 128v12M0 70h12M128 70h12"/>
          </svg>
          <span>{t('Высадка','Deploy')}</span><Glyph kind="land"/>
        </button>}
      </div>
    </section>
  </>
}
