import { useEffect, useRef } from 'react'
import { SectorDossier } from './SectorDossier'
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

export function Sheet(props: SheetProps) {
  const { page, paused, inWorld, close, play } = props
  if(page==='resume' || page==='contacts')
    return <SectorDossier key={page} entry={page} paused={paused} inWorld={inWorld} close={close} play={play}/>
  return <FieldSheet {...props} page={page}/>
}

function FieldSheet({ page, touch, paused, close, play, navigate, preview }: Omit<SheetProps,'page'> & {
  page: Exclude<Page,'resume'|'contacts'>
}) {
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
  const titles = {controls:t('Шахта','Shaft'), desk:t('Рабочее место','Workstation'), report:t('Запись до аварии','Pre-incident recording')}
  return (
    <dialog ref={ref} className={s.sheet} aria-labelledby="page-heading" onCancel={ev => { ev.preventDefault(); close() }}
      onClick={ev => {
        if (ev.target === ev.currentTarget && ev.clientX < ev.currentTarget.getBoundingClientRect().left) close()
      }}>
      <header><small>wwwitch / {titles[page]}</small><button aria-label={t('Закрыть','Close')} onClick={close}>×</button></header>
      <section key={page} lang={language} data-optic-enter="">
        {page === 'desk' ? <Desk navigate={navigate} close={close}/>
        : page === 'report' ? <Report close={close}/>
        : <>
          <h2 id="page-heading">{t('Управление','Controls')}</h2>
          <p>{fieldCopy[language].guide(station04)}</p>
          <dl>{controlsRows(language,touch).map(([key, text]) => <div key={key}><dt>{key}</dt><dd>{text}</dd></div>)}</dl>
          <button className={s.action} onClick={play}>{paused ? t('Продолжить','Resume') : t('Высадка','Deploy')} →</button>
          {preview && <button className={s.preview} onClick={preview}>{t('Обзор маршрута','Route overview')}</button>}
        </>}
      </section>
    </dialog>
  )
}
