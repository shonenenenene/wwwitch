import { useEffect, useRef } from 'react'
import { displayName, jobs, links, records } from './profile'
import { Desk, Report } from './FieldNotes'
import { pick, useLanguage } from './i18n'
import { controlsRows, fieldCopy } from './fieldText'
import { station04 } from './shaft/station04'
import s from './Sheet.module.css'

export type Page = 'contacts' | 'resume' | 'controls' | 'desk' | 'report'
type SheetProps = {
  page: Page
  touch: boolean
  paused: boolean
  inWorld: boolean
  navigate: (next: Page) => void
  preview?: () => void
  play: () => void
  close: () => void
}

function Contacts() {
  return <div className={s.links}>
    {links.map(([name, label, href]) =>
      <a href={href} target="_blank" rel="noreferrer" key={name}>
        <small>{name}</small><span>{label} ↗</span>
      </a>)}
  </div>
}

function Resume({ report }: { report: () => void }) {
  const language=useLanguage()
  return <>
    <h2 id="page-heading" className={s.name}>{displayName}</h2>
    <p className={s.lead}>Fullstack-разработчик с фокусом на фронтенде. Около четырёх лет коммерческого опыта.</p>
    <p>Санкт-Петербург · Удалённо или гибрид · Английский B2</p>
    <Contacts/>
    <button className={s.preview} onClick={report} lang={language}>▶ {pick(language,'Посмотреть отчёт · 1 мин','Play report · 1 min')}</button>
    <h3>Опыт работы</h3>
    {jobs.map(([date, company, job, text]) => <article key={date}>
      <small>{date}</small>
      <h4>{company} · {job}</h4>
      <p>{text}</p>
      {company === 'Sebbia' && <p><a href="https://lokobasket.com/" target="_blank" rel="noreferrer">Локобаскет ↗</a>
        {'　'}<a href="https://donskoylombard.ru/" target="_blank" rel="noreferrer">Донской ломбард ↗</a></p>}
    </article>)}
    <h3>Инструменты</h3>
    <p>TypeScript, JavaScript, React, Next.js, Redux, Zustand, TanStack Query, React Hook Form, Three.js, GSAP, SCSS, Vite.</p>
    <p>Node.js, REST, GraphQL, PostgreSQL, Docker, CI/CD, Linux, Nginx.</p>
    <h3>Образование</h3>
    <p>Психология · Университет при МПА ЕврАзЭС, 2024</p>
    <h3>Избранные задачи</h3>
    {records.map((record, i) => <article key={record.heading}>
      <small>0{i+1} / {record.subtitle}</small>
      <h4>{record.heading}</h4>
      <p>{record.text}</p>
    </article>)}
  </>
}

export function Sheet({ page, touch, paused, close, play, navigate, inWorld, preview }: SheetProps) {
  const language=useLanguage(), t=(ru:string,en:string)=>pick(language,ru,en)
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  useEffect(() => {
    ref.current?.scrollTo(0, 0)
    ref.current?.focus()
  }, [page])
  const titles = {resume:t('Резюме','Résumé'), contacts:t('Связь','Communications'), controls:t('Шахта','Shaft'), desk:t('Рабочее место','Workstation'), report:t('Запись до аварии','Pre-incident recording')}
  return (
    <dialog ref={ref} className={s.sheet} aria-labelledby="page-heading" onCancel={ev => { ev.preventDefault(); close() }}
      onClick={ev => {
        if (ev.target === ev.currentTarget && ev.clientX < ev.currentTarget.getBoundingClientRect().left) close()
      }}>
      <header><small>wwwitch / {titles[page]}</small><button aria-label={t('Закрыть','Close')} onClick={close}>×</button></header>
      <section lang={page==='resume'?'ru':language}>
        {page === 'desk' ? <Desk navigate={navigate} close={close}/>
        : page === 'report' ? <Report close={close}/>
        : page === 'resume' ? <Resume report={() => navigate('report')}/> : page === 'contacts' ? <>
          <h2 id="page-heading">{t('Контакты','Contacts')}</h2>
          <p>{displayName} · {t('Санкт-Петербург','Saint Petersburg')}</p>
          <Contacts/>
        </> : <>
          <h2 id="page-heading">{t('Управление','Controls')}</h2>
          <p>{fieldCopy[language].guide(station04)}</p>
          <dl>{controlsRows(language,touch).map(([key, text]) => <div key={key}><dt>{key}</dt><dd>{text}</dd></div>)}</dl>
          <button className={s.action} onClick={play}>{paused ? t('Продолжить','Resume') : t('Высадить робота','Deploy robot')} →</button>
          {preview && <button className={s.preview} onClick={preview}>{t('Обзор маршрута','Route overview')}</button>}
        </>}
        {paused && (page === 'contacts' || page === 'resume') &&
          <button className={s.action} onClick={play}>{inWorld ? t('Вернуться в вагончик','Return to the trailer') : t('Вернуться в шахту','Return to the shaft')} →</button>}
      </section>
    </dialog>
  )
}
