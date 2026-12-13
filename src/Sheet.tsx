import { useEffect, useRef } from 'react'
import { jobs, links, records } from './profile'
import { stations } from './shaft/route'
import s from './Sheet.module.css'

export type Page = 'contacts' | 'resume' | 'controls' | number
type SheetProps = {
  page: Page
  touch: boolean
  paused: boolean
  complete: boolean
  play: () => void
  close: () => void
  open: (page: Page) => void
}

function Contacts() {
  return <div className={s.links}>
    {links.map(([name, label, href]) =>
      <a href={href} target="_blank" rel="noreferrer" key={name}>
        <small>{name}</small><span>{label} ↗</span>
      </a>)}
  </div>
}

function Resume() {
  return <>
    <h2 id="page-heading">Даниил Сытаев</h2>
    <p className={s.lead}>Fullstack-разработчик с фокусом на фронтенде. Около четырёх лет коммерческого опыта.</p>
    <p>Санкт-Петербург · Удалённо или гибрид · Английский B2</p>
    <Contacts/>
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
    <h3>Записи из шахты</h3>
    {records.map((record, i) => <article key={record.heading}>
      <small>{stations[i].number} / {stations[i].title}</small>
      <h4>{record.heading}</h4>
      <p>{record.text}</p>
    </article>)}
  </>
}

export function Sheet({ page, touch, paused, complete, close, play, open }: SheetProps) {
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
  const title = typeof page === 'number' ? 'Терминал ' + stations[page].number + ' / ' + stations[page].title : 'wwwitch / ' + (page === 'resume' ? 'Резюме' : page === 'contacts' ? 'Связь' : 'Шахта')
  return (
    <dialog ref={ref} className={s.sheet} aria-labelledby="page-heading" onCancel={close}
      data-record={typeof page === 'number'}
      onClick={ev => {
        if (ev.target === ev.currentTarget && ev.clientX < ev.currentTarget.getBoundingClientRect().left) close()
      }}>
      <header><small>{title}</small><button aria-label="Закрыть" onClick={close}>×</button></header>
      <section>
        {page === 'resume' ? <Resume/> : page === 'contacts' ? <>
          <h2 id="page-heading">Контакты</h2>
          <p>Даниил Сытаев · Санкт-Петербург</p>
          <Contacts/>
        </> : page === 'controls' ? <>
          <h2 id="page-heading">Управление</h2>
          <p>Идите вдоль огней к трём терминалам. В каждом — история о работе. За первым терминалом можно попрыгать по опорам слева от моста. При падении вы вернётесь на последнюю площадку.</p>
          <dl>{(touch ? [
            ['Левый круг', 'Идти, дальше от центра — бежать'], ['Свайп', 'Осмотреться'], ['↑', 'Прыгнуть'], ['Кнопка у терминала', 'Прочитать запись'],
          ] : [
            ['W A S D', 'Двигаться'], ['Мышь', 'Обзор. Без захвата курсора удерживайте кнопку мыши'], ['Shift', 'Бежать'], ['Пробел', 'Прыгнуть'],
            ['E', 'Прочитать запись'], ['R', 'Вернуться на площадку'], ['M', 'Переключить звук'], ['Esc', 'Пауза и меню'],
          ]).map(([key, text]) => <div key={key}><dt>{key}</dt><dd>{text}</dd></div>)}</dl>
          <button className={s.action} onClick={play}>{paused ? 'Продолжить' : 'Войти в шахту'} →</button>
        </> : <>
          <h2 id="page-heading">{records[page].heading}</h2>
          <small>{records[page].subtitle} · {records[page].period}</small>
          <p className={s.lead}>{records[page].text}</p>
          <p>{records[page].stack}</p>
          {complete && <p>Все три записи прочитаны.</p>}
          <div className={s.buttons}>
            <button className={s.action} onClick={play}>Продолжить →</button>
            <button className={s.more} onClick={() => open(complete ? 'contacts' : 'resume')}>
              {complete ? 'Контакты' : 'Всё резюме'} ↗
            </button>
          </div>
        </>}
        {paused && (page === 'contacts' || page === 'resume') &&
          <button className={s.action} onClick={play}>Вернуться в шахту →</button>}
      </section>
    </dialog>
  )
}
