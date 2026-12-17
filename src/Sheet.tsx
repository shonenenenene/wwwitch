import { useEffect, useRef } from 'react'
import { displayName, jobs, links, records } from './profile'
import { Desk, Report } from './FieldNotes'
import { cartMovementEnabled } from './shaft/treeCart'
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
  return <>
    <h2 id="page-heading" className={s.name}>{displayName}</h2>
    <p className={s.lead}>Fullstack-разработчик с фокусом на фронтенде. Около четырёх лет коммерческого опыта.</p>
    <p>Санкт-Петербург · Удалённо или гибрид · Английский B2</p>
    <Contacts/>
    <button className={s.preview} onClick={report}>▶ Посмотреть отчёт · 1 мин</button>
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
  const titles = { resume: 'Резюме', contacts: 'Связь', controls: 'Шахта', desk: 'Рабочее место', report: 'Запись до аварии' }
  return (
    <dialog ref={ref} className={s.sheet} aria-labelledby="page-heading" onCancel={ev => { ev.preventDefault(); close() }}
      onClick={ev => {
        if (ev.target === ev.currentTarget && ev.clientX < ev.currentTarget.getBoundingClientRect().left) close()
      }}>
      <header><small>wwwitch / {titles[page]}</small><button aria-label="Закрыть" onClick={close}>×</button></header>
      <section>
        {page === 'desk' ? <Desk navigate={navigate} close={close}/>
        : page === 'report' ? <Report close={close}/>
        : page === 'resume' ? <Resume report={() => navigate('report')}/> : page === 'contacts' ? <>
          <h2 id="page-heading">Контакты</h2>
          <p>{displayName} · Санкт-Петербург</p>
          <Contacts/>
        </> : <>
          <h2 id="page-heading">Управление</h2>
          <p>Вы управляете поисковым роботом. Слева в вагончике остался журнал инженера. Со двора слева от входа видны лавка и бонсай, справа открыта мастерская. Идите прямо до поперечного моста и поверните налево. Под оранжевой лампой пройдите через портал «{station04}» к платформе лифта. Он спустится сам. Внизу возьмите девять светочей. У сумки можно дважды пополнить запас. Идите по настилу к водосбросу. За краем вас подхватит течение.</p>
          <dl>{(touch ? [
            ['Левый круг', 'Идти, дальше от центра — бежать'], ['Свайп', 'Осмотреться'], ['Кнопка у предмета', 'Осмотреть или выбрать пластинку'],
            ['Катить', 'Подойдите к бонсаю и нажмите «Катить». Ведите тележку левым кругом. Чтобы оставить её, нажмите «Отпустить».'],
            ['Бросить', 'Коснитесь для укладки у ног или удерживайте для дальнего броска'], ['↑ / ↓', 'На суше — прыжок; в воде — всплыть или погрузиться'], ['Двойная стрелка', 'Включить или выключить полную тягу'], ['Ⅱ', 'Пауза и меню'],
          ] : [
            ['W A S D', 'Двигаться'], ['Мышь', 'Обзор. Клик по сцене возвращает управление мышью. Если захват недоступен, удерживайте кнопку и тяните.'], ['Shift', 'Бежать'], ['Пробел', 'Прыгнуть'],
            ['E', 'Осмотреть предмет, выбрать пластинку или взять светоч'],
            ['ЛКМ', 'Клик — оставить светоч у ног. Для дальнего броска зажмите кнопку и отпустите'],
            ['Shift в воде', 'Дать полную тягу двигателя'],
            ['В воде', 'Плыть по взгляду; пробел вверх, C вниз'],
            ...(cartMovementEnabled() ? [['F', 'Взяться за тележку с бонсаем или отпустить её. Идите с помощью WASD. Тележка повернёт вслед за вами.']] : []),
            ['R', 'Вернуться на площадку'], ['M', 'Переключить звук'], ['Esc', 'Пауза и меню'],
          ]).map(([key, text]) => <div key={key}><dt>{key}</dt><dd>{text}</dd></div>)}</dl>
          <button className={s.action} onClick={play}>{paused ? 'Продолжить' : 'Высадить робота'} →</button>
          {preview && <button className={s.preview} onClick={preview}>Обзор маршрута</button>}
        </>}
        {paused && (page === 'contacts' || page === 'resume') &&
          <button className={s.action} onClick={play}>{inWorld ? 'Вернуться в вагончик' : 'Вернуться в шахту'} →</button>}
      </section>
    </dialog>
  )
}
