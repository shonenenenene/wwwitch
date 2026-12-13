import { useEffect, useRef } from 'react'
import { jobs, links, records } from './profile'
import s from './Sheet.module.css'

export type Page = 'contacts' | 'resume' | 'controls'
type SheetProps = {
  page: Page
  touch: boolean
  paused: boolean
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
    <h3>Избранные задачи</h3>
    {records.map((record, i) => <article key={record.heading}>
      <small>0{i+1} / {record.subtitle}</small>
      <h4>{record.heading}</h4>
      <p>{record.text}</p>
    </article>)}
  </>
}

export function Sheet({ page, touch, paused, close, play }: SheetProps) {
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
  const title = 'wwwitch / ' + (page === 'resume' ? 'Резюме' : page === 'contacts' ? 'Связь' : 'Шахта')
  return (
    <dialog ref={ref} className={s.sheet} aria-labelledby="page-heading" onCancel={close}
      onClick={ev => {
        if (ev.target === ev.currentTarget && ev.clientX < ev.currentTarget.getBoundingClientRect().left) close()
      }}>
      <header><small>{title}</small><button aria-label="Закрыть" onClick={close}>×</button></header>
      <section>
        {page === 'resume' ? <Resume/> : page === 'contacts' ? <>
          <h2 id="page-heading">Контакты</h2>
          <p>Даниил Сытаев · Санкт-Петербург</p>
          <Contacts/>
        </> : <>
          <h2 id="page-heading">Управление</h2>
          <p>Выйдите из сада к белым огням. На краю водосброса течение подхватит вас. Под водой держитесь светлой дороги. При срыве с моста вы вернётесь на площадку.</p>
          <dl>{(touch ? [
            ['Левый круг', 'Идти, дальше от центра — бежать'], ['Свайп', 'Осмотреться'], ['↑', 'Прыгнуть'], ['Ⅱ', 'Пауза и меню'],
          ] : [
            ['W A S D', 'Двигаться'], ['Мышь', 'Обзор. Без захвата курсора удерживайте кнопку мыши'], ['Shift', 'Бежать'], ['Пробел', 'Прыгнуть'],
            ['R', 'Вернуться на площадку'], ['M', 'Переключить звук'], ['Esc', 'Пауза и меню'],
          ]).map(([key, text]) => <div key={key}><dt>{key}</dt><dd>{text}</dd></div>)}</dl>
          <button className={s.action} onClick={play}>{paused ? 'Продолжить' : 'Пройти самому'} →</button>
        </>}
        {paused && (page === 'contacts' || page === 'resume') &&
          <button className={s.action} onClick={play}>Вернуться в шахту →</button>}
      </section>
    </dialog>
  )
}
