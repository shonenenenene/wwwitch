import { DossierPortrait } from '../DossierPortrait'
import type { RefObject } from 'react'
import { pick, useLanguage } from '../i18n'
import { displayName } from '../profile'
import ui from './Start.module.css'
import boot from './Loading.module.css'

export type SceneStage = 'module' | 'assets' | 'optics' | 'ready'

type Props = {
  tracker?: RefObject<HTMLDivElement | null>
  instruments?: RefObject<HTMLDivElement | null>
  stage: SceneStage | 'failed'
  found: boolean
  savedPlace?: string | null
  resume: () => void
  deploy: () => void
}

function DossierPencil() {
  return <svg className={ui.pencil} data-dossier-pencil="" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m4 20 1.2-5.1L16.9 3.2a1.8 1.8 0 0 1 2.5 0l1.4 1.4a1.8 1.8 0 0 1 0 2.5L9.1 18.8 4 20Z"/>
    <path d="m14.7 5.5 3.8 3.8M5.2 14.9l3.9 3.9m-3.7 1.6H11"/>
  </svg>
}

function JacketMatch() {
  const language = useLanguage()
  const t = (ru:string, en:string) => pick(language,ru,en)
  return <>
    <span className={boot.frame} aria-hidden="true">
      <img src="/jacket-scan.jpg" width="880" height="880" alt="" fetchPriority="high"/>
      <svg className={boot.reticle} viewBox="0 0 400 400" fill="none" stroke="currentColor">
        <path strokeWidth="2" d="M104 101V77h24 M289 77h24v24 M313 298v24h-24 M128 322h-24v-24"/>
        <path d="M16 200h18m332 0h18 M200 16v18m0 332v18 M200 190v20m-10-10h20"/>
        <path strokeDasharray="1 6" d="M20 115v170 M380 115v170"/>
        <rect x="234" y="165" width="34" height="34"/>
        <path d="M268 165l45-45h87"/>
      </svg>
      <span className={boot.archive}>{t('Гараж','Garage')} / CAM 01</span>
      <span className={boot.match}>✓ ID</span>
    </span>
    <span className={boot.profile} id="jacket-match">
      <span className={boot.verified}>
        <svg viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="M1 7V1h6m8 0h6v6m0 8v6h-6M7 21H1v-6m4-4 4 4 8-8"/>
        </svg>
        {t('Куртка распознана','Jacket identified')}
      </span>
      <strong>{displayName}</strong>
      <span className={boot.role}>{t('Инженер сектора · Fullstack-разработчик','Sector engineer · Fullstack developer')}</span>
      <span className={boot.cta}>
        <DossierPortrait className={boot.icon}/>
        <span>{t('Карточка инженера','Engineer card')}</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="M2 12h19m-8-8 8 8-8 8"/>
        </svg>
      </span>
    </span>
  </>
}

function LoadingStatus({ stage }: { stage: Exclude<Props['stage'],'ready'> }) {
  const language = useLanguage()
  const t = (ru:string, en:string) => pick(language,ru,en)
  if (stage === 'failed') return <div className={boot.status} role="status">
    <span>{t('3D-сцена недоступна','3D scene unavailable')}</span>
    <button className={boot.retry} type="button" onClick={()=>window.location.reload()}>
      {t('Повторить','Retry')} ↻
    </button>
  </div>
  const steps = {
    module: t('Загрузка системы','Loading system'),
    assets: t('Загрузка сектора','Loading sector'),
    optics: t('Калибровка оптики','Calibrating optics'),
  }
  return <div className={boot.status} role="status" data-loading={stage}>
    <span>{steps[stage]}</span>
    <span aria-hidden="true">0{Object.keys(steps).indexOf(stage)+1} / 03</span>
    <span className={boot.meter} aria-hidden="true"><i/><i/><i/></span>
  </div>
}

export function Start({ stage, found, savedPlace, resume, deploy, tracker, instruments }: Props) {
  const language = useLanguage()
  const t = (ru:string, en:string) => pick(language,ru,en)
  const status = found ? t('Обнаружены признаки жизни','Life signs detected') : t('Поиск сигнала','Searching for signal')

  const ready = stage === 'ready'
  const action=savedPlace?t('Продолжить','Continue'):t('Высадка','Deploy')
  return <>
    <div ref={tracker} className={ui.targets} data-found={found} data-live={ready}>
      {ready && <div className={ui.sight} data-life-tracker="">
        <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" aria-hidden="true">
          <path vectorEffect="non-scaling-stroke" d="M1 15V1h14M85 1h14v14M99 85v14H85M15 99H1V85"/>
        </svg>
        <button type="button" className={ui.land} aria-label={action} aria-describedby="scan-state" onClick={deploy}>
          <span className={ui.tag}>
            <small id="scan-state" data-life-lock={found ? '' : undefined}>{savedPlace??status}</small>
            <span>{action}</span>
          </span>
        </button>
      </div>}
      <button type="button" className={ready ? ui.dossier : boot.access} data-start-dossier="" aria-describedby={ready ? undefined : "jacket-match"}
        aria-label={t('Открыть карточку инженера сектора','Open sector engineer card')} onClick={resume}>
        {!ready ? <JacketMatch/> : <span className={ui.tag}>
          <DossierPencil/><DossierPortrait className={ui.portrait}/>
          <small>{displayName}</small>
          <span>{t('Карточка инженера','Engineer card')}</span>
        </span>}
      </button>
    </div>
    {stage !== 'failed' &&
      <div ref={instruments} hidden={!ready} className={ui.instruments} aria-label={t('Приборы дрона','Drone instruments')} role="group">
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
    }
    <section className={ui.console} aria-labelledby="drone-console-name">
      <header className={ui.top}>
        <div className={ui.identity}>
          <h1 id="drone-console-name">{t('КОНТУР','CONTOUR')}</h1>
          <span aria-hidden="true">/</span>
          <span data-drone-id="">{t('ФЛОРА-81','FLORA-81')}</span>
        </div>
      </header>
      {!ready ? <LoadingStatus stage={stage}/> : <div className={ui.actions}>
        <p role="status">
          <span className={ui.bars} aria-hidden="true" data-linked={found}><i/><i/><i/><i/><i data-signal-fade=""/></span>
          {found ? <><span className={ui.announcement}>{status}</span><span aria-hidden="true">{t('Сигнал получен','Signal received')}</span></> : status}
        </p>
      </div>}
    </section>
  </>
}
