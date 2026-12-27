import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { displayName, education, jobs, lead, links, place, records, samples, tools } from './profile'
import { pick, useLanguage } from './i18n'
import s from './SectorDossier.module.css'

type DossierPage = 'resume' | 'contacts'

type DossierProps = {
  entry: DossierPage
  paused: boolean
  inWorld: boolean
  close: () => void
  play: () => void
}

const sections = ['overview','experience','tools','education','projects'] as const
type SectionId = typeof sections[number]

function Resume() {
  const language = useLanguage()
  return <article className={s.document} data-optic-enter="" lang="ru" aria-labelledby="dossier-name">
    <section data-dossier-section="overview">
      <h3 id="dossier-name" className={s.name}>{displayName}</h3>
      <p className={s.lead}>{lead}</p>
      <p>{place}</p>
      <div className={s.exports} lang={language}>
        <a href={pick(language,'/resume/','/resume/en/')} target="_blank" rel="noopener">
          {pick(language,'Резюме без 3D','Lightweight résumé')} ↗
        </a>
        <a href={`/resume-${language}.pdf`} download>{pick(language,'Скачать PDF','Download PDF')} ↓</a>
      </div>
    </section>
    <section data-dossier-section="experience">
      <h3>Опыт работы</h3>
      {jobs.map(([date, company, job, text]) => <div className={s.entry} key={date}>
        <small>{date}</small>
        <h4>{company} · {job}</h4>
        <p>{text}</p>
        {company === 'Sebbia' && <p className={s.projects}>
          {samples.map(([name,,url]) => <a key={url} href={url} target="_blank" rel="noreferrer">{name} ↗</a>)}
        </p>}
      </div>)}
    </section>
    <section data-dossier-section="tools">
      <h3>Инструменты</h3>
      {tools.map(group => <p key={group}>{group}</p>)}
    </section>
    <section data-dossier-section="education">
      <h3>Образование</h3>
      <p>{education}</p>
    </section>
    <section data-dossier-section="projects">
      <h3>Избранные задачи</h3>
      {records.map((record, i) => <div className={s.entry} key={record.heading}>
        <small>0{i+1} / {record.subtitle}</small>
        <h4>{record.heading}</h4>
        <p>{record.text}</p>
      </div>)}
    </section>
  </article>
}

export function SectorDossier({ entry, paused, inWorld, close, play }: DossierProps) {
  const language = useLanguage()
  const t = (ru: string, en: string) => pick(language,ru,en)
  const title = t('Карточка Сектор-инженера','Sector Engineer Card')
  const contacts = t('Контакты','Contacts')
  const index = t('Разделы резюме','Résumé sections')
  const names: Record<SectionId,string> = {
    overview: t('Обо мне','Overview'), experience: t('Опыт работы','Experience'),
    tools: t('Инструменты','Tools'), education: t('Образование','Education'),
    projects: t('Избранные задачи','Selected work'),
  }
  const [view,setView] = useState<DossierPage>(entry)
  const [active,setActive] = useState<SectionId>('overview')
  const [copied,setCopied] = useState<{name:string; ok:boolean} | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const reading = useRef<HTMLDivElement>(null)
  const contactHeading = useRef<HTMLHeadingElement>(null)
  const savedScroll = useRef(0)
  const switching = useRef(false)
  const nextAnchor = useRef<SectionId | null>(null)
  const pendingCopy = useRef(0)

  useEffect(() => {
    const modal = dialog.current!
    modal.showModal()
    ;(entry==='contacts' ? contactHeading.current : reading.current)?.focus({ preventScroll:true })
    return () => modal.close()
  },[entry])

  useLayoutEffect(() => {
    if(!switching.current) return
    switching.current = false
    if(view==='resume' && reading.current) {
      reading.current.scrollTop = savedScroll.current
      if(nextAnchor.current) {
        goTo(nextAnchor.current)
        nextAnchor.current = null
      }
      reading.current.focus({preventScroll:true})
    } else {
      contactHeading.current?.focus({preventScroll:true})
    }
  },[view])

  function show(next:DossierPage) {
    if(view===next) return
    if(view==='resume') savedScroll.current = reading.current?.scrollTop ?? 0
    pendingCopy.current++
    setCopied(null)
    switching.current = true
    setView(next)
  }

  function goTo(section:SectionId) {
    const scroller = reading.current
    const target = scroller?.querySelector('[data-dossier-section="'+section+'"]')
    if(!scroller || !target) return
    scroller.scrollTop = section==='overview' ? 0
      : scroller.scrollTop + target.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 20
    setActive(section)
  }

  function markSection() {
    const scroller = reading.current
    if(view!=='resume' || !scroller || !scroller.clientHeight) return
    const eyeline = scroller.getBoundingClientRect().top + 44
    let current:SectionId = 'overview'
    for(const element of scroller.querySelectorAll<HTMLElement>('[data-dossier-section]')){
      if(element.getBoundingClientRect().top>eyeline) break
      current = element.dataset.dossierSection as SectionId
    }
    const last = sections.at(-1)!
    setActive(scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2 ? last : current)
  }

  async function copy(name:string,address:string) {
    const attempt = ++pendingCopy.current
    let ok = false
    try {
      await navigator.clipboard.writeText(address)
      ok = true
    } catch { /* The full selectable URL remains available when the browser denies clipboard access. */ }
    if(attempt===pendingCopy.current) setCopied({name,ok})
  }

  return <dialog ref={dialog} className={s.dossier} data-dossier="" data-dossier-view={view}
    aria-labelledby="dossier-title" onCancel={ev=>{ev.preventDefault();close()}}>
    <div className={s.frame}>
      <header className={s.header}>
        <div className={s.identity}>
          <h2 id="dossier-title" aria-label={title}>
            {view==='resume' ? '01' : '02'} <span>/</span> {view==='resume' ? t('Резюме','Résumé') : contacts}
          </h2>
        </div>
        <div className={s.toolbar}>
          <button type="button" className={s.toggle} aria-controls={view==='resume' ? 'dossier-contacts' : 'dossier-resume'}
            onClick={()=>show(view==='resume' ? 'contacts' : 'resume')}>
            <span aria-hidden="true">{view==='resume' ? '↗' : '←'}</span>
            {view==='resume' ? contacts : t('К резюме','Back to résumé')}
          </button>
          <button type="button" className={s.close} aria-label={t('Закрыть','Close')} onClick={close}>
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15"/></svg>
          </button>
        </div>
      </header>
      <div className={s.body}>
        <nav className={s.index} aria-label={index} data-dossier-index="">
          {sections.map((key,i)=>
            <button type="button" aria-current={view==='resume' && active===key ? 'location' : undefined} key={key}
              onClick={()=>{
                if(view==='contacts'){
                  nextAnchor.current = key
                  show('resume')
                } else goTo(key)
              }}>
              <span aria-hidden="true">0{i+1}</span> {names[key]}
            </button>)}
          <button type="button" aria-current={view==='contacts' ? 'page' : undefined} onClick={()=>show('contacts')}>
            <span aria-hidden="true">↗</span> {contacts}
          </button>
        </nav>
        <div className={s.mobileIndex}>
          <select aria-label={index} value={view==='contacts' ? 'contacts' : active} onChange={ev=>{
            const item = ev.currentTarget.value as SectionId | 'contacts'
            if(item==='contacts') show('contacts')
            else if(view==='contacts'){
              nextAnchor.current = item
              show('resume')
            } else goTo(item)
          }}>
            {sections.map((key,i)=><option value={key} key={key}>0{i+1} / {names[key]}</option>)}
            <option value="contacts">{contacts}</option>
          </select>
        </div>
        <div className={s.scroll} ref={reading} id="dossier-resume" role="region" aria-label={t('Резюме','Résumé')}
          data-dossier-scroll="" tabIndex={0} hidden={view!=='resume'} onScroll={markSection}>
          <Resume/>
        </div>
        <div className={s.scroll} id="dossier-contacts" role="region" aria-labelledby="dossier-contacts-title" hidden={view!=='contacts'}>
          <section className={`${s.document} ${s.contactBook}`} data-optic-enter="">
            <h3 id="dossier-contacts-title" ref={contactHeading} tabIndex={-1}>{contacts}</h3>
            <ul className={s.links}>
              {links.map(([name,label,address])=><li key={name}>
                <div className={s.contactDetails}>
                  <strong>{name}</strong> <span>{label}</span>
                  <span className={s.address}>{address}</span>
                </div>
                <div className={s.contactActions}>
                  <a href={address} target="_blank" rel="noreferrer" aria-label={`${t('Открыть','Open')} ${name}`}>
                    {t('Открыть','Open')}
                  </a>
                  <button type="button" onClick={()=>void copy(name,address)} aria-label={`${t('Скопировать','Copy')} ${name}`}>
                    {t('Скопировать','Copy')}
                  </button>
                </div>
              </li>)}
            </ul>
            <p className={s.feedback} role="status">{copied && (copied.ok
              ? `${t('Адрес скопирован','Address copied')} · ${copied.name}`
              : t('Не удалось скопировать. Выделите адрес и скопируйте вручную.','Could not copy. Select the address and copy it manually.'))}</p>
            {paused && <button type="button" className={s.toggle} onClick={play}>
              {inWorld ? t('Вернуться в вагончик','Return to the trailer') : t('Вернуться в шахту','Return to the shaft')} →
            </button>}
          </section>
        </div>
      </div>
    </div>
  </dialog>
}
