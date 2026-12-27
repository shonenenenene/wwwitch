import { DossierPortrait } from './DossierPortrait'
import { displayName } from './profile'
import {type ReactNode,useLayoutEffect,useRef,useState} from 'react'
import {pick,useLanguage} from './i18n'
import ui from './GameplayHUD.module.css'

type HudPreference={persistent:boolean;audio?:ReactNode;controls:()=>void;showHud:boolean; onSetHud:(show:boolean)=>void}
type SettingsProps=HudPreference & {onReset:()=>void;onBack:()=>void}
type Props=HudPreference & {
  location:string; goal:string; task:string; touch:boolean; touring:boolean
  recovering:boolean
  resume:()=>void; restart:()=>void; home:()=>void; dossier:()=>void; onReset:()=>void
}

export function SettingsPanel({persistent,audio,controls,showHud,onSetHud,onReset,onBack}:SettingsProps){
  const language=useLanguage()
  const t=(ru:string,en:string)=>pick(language,ru,en)
  const [confirming,setConfirming]=useState(false)
  const wasConfirming=useRef(false)
  const hudCheckbox=useRef<HTMLInputElement>(null)
  const askReset=useRef<HTMLButtonElement>(null)
  const cancelReset=useRef<HTMLButtonElement>(null)
  useLayoutEffect(()=>{
    if(confirming)cancelReset.current?.focus()
    else if(wasConfirming.current)askReset.current?.focus()
    else hudCheckbox.current?.focus({preventScroll:true})
    wasConfirming.current=confirming
  },[confirming])
  const back=()=>{if(confirming)setConfirming(false);else onBack()}

  return <section className={ui.pausePanel} data-settings="" aria-labelledby="settings-heading"
    onKeyDown={ev=>{
      if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();back()}
      // Enter on a checkbox must not trigger the game's global "Resume" key.
      else if(ev.key==='Enter' && ev.target instanceof HTMLInputElement){ev.preventDefault();ev.stopPropagation();onSetHud(!showHud)}
    }}>
      <div className={ui.pauseHeader}>
        <span><i/> {t('Параметры оптики','Optics')}</span>
        <button type="button" className={ui.back} onClick={back}><span aria-hidden="true">←</span> {t('Назад','Back')}</button>
      </div>
      <h1 id="settings-heading" data-optic-enter="">{t('Настройки','Settings')}</h1>
      <div className={ui.settingsTools}>
        {audio}
        <button type="button" onClick={controls}>{t('Управление','Controls')} <span aria-hidden="true">↗</span></button>
      </div>
      <label className={ui.preference}>
        <input type="checkbox" ref={hudCheckbox} checked={showHud} onChange={ev=>onSetHud(ev.currentTarget.checked)} aria-describedby="quiet-hud-hint"/>
        <span>
          <strong>{t('Показывать HUD','Show HUD')}</strong>
          <span id="quiet-hud-hint">{t('Кнопки действий, управление и субтитры всегда доступны.','Actions, movement controls, and subtitles stay available.')}</span>
        </span>
      </label>
      <div className={ui.saves}>
        <h2>{t('Прогресс игры','Game progress')}</h2>
        {!confirming && <p className={ui.saveInfo}>{persistent ?
          t('Игра сохраняется в этом браузере. Продолжить можно с последней контрольной точки.',
            'Progress is saved in this browser. You can continue from the last checkpoint.') :
          t('Хранилище недоступно. Прогресс останется только до перезагрузки вкладки.',
            'Storage is unavailable. Progress lasts until you reload this tab.')}</p>}
        {confirming ? <div className={ui.resetConfirm} role="group" aria-labelledby="reset-explanation">
          <p id="reset-explanation">{t('Текущее прохождение будет сброшено. Следующая игра начнётся с высадки. Язык и настройки интерфейса сохранятся.','The current run will be cleared. The next game starts with deployment. Language and display preferences will be kept.')}</p>
          <div className={ui.links}>
            <button type="button" ref={cancelReset} onClick={()=>setConfirming(false)}>{t('Отмена','Cancel')}</button>
            <button type="button" className={ui.resetAction} onClick={()=>{setConfirming(false);onReset()}}>{t('Да, сбросить прогресс','Yes, reset progress')}</button>
          </div>
        </div> : <button type="button" className={ui.resetAction} ref={askReset} onClick={()=>setConfirming(true)}>{t('Сбросить прогресс','Reset progress')}</button>}
      </div>
  </section>
}

export function PauseSummary({persistent,recovering,audio,location,goal,task,touch,touring,showHud,onSetHud,resume,restart,home,dossier,controls,onReset}:Props){
  const language=useLanguage()
  const t=(ru:string,en:string)=>pick(language,ru,en)
  const [settings,setSettings]=useState(false)
  const [restarting,setRestarting]=useState(false)
  const restartButton=useRef<HTMLButtonElement>(null)
  function cancelRestart(){
    setRestarting(false)
    requestAnimationFrame(()=>restartButton.current?.focus({preventScroll:true}))
  }
  const settingsButton=useRef<HTMLButtonElement>(null)
  const restoreFocus=useRef(false)
  useLayoutEffect(()=>{
    if(!settings && restoreFocus.current)settingsButton.current?.focus({preventScroll:true})
  },[settings])
  const closeSettings=()=>{restoreFocus.current=true;setSettings(false)}

  if(settings)return <SettingsPanel persistent={persistent} audio={audio} controls={controls} showHud={showHud} onSetHud={onSetHud} onReset={onReset} onBack={closeSettings}/>

  return <section className={ui.dashboard} aria-labelledby="pause-heading">
    <header className={ui.pauseHeader}>
      <span><i/> {t('КОНТУР / ФЛОРА-81','CONTOUR / FLORA-81')}</span>
      <span>Ⅱ {t('Стоп-кадр','Freeze frame')}</span>
    </header>
    <div className={ui.readings}>
      <div>
        <h1 id="pause-heading">{t('Пауза','Paused')}</h1>
        <dl className={ui.summary}>
          <div><dt>{t('Локация','Location')}</dt><dd>{location}</dd></div>
          {!touring && <>
            <div><dt>{t('Общая цель','Main goal')}</dt><dd>{goal}</dd></div>
            <div className={ui.activeTask}><dt>{t('Текущее задание','Current objective')}</dt><dd>{task}</dd></div>
          </>}
        </dl>
      </div>
      <button type="button" className={ui.engineer} data-pause-dossier="" onClick={dossier}>
        <DossierPortrait className={ui.profile}/>
        <span className={ui.callsign}>{displayName}</span>
        <span>{t('Карточка инженера сектора','Sector Engineer Card')} <span aria-hidden="true">↗</span></span>
      </button>
    </div>
    {restarting ? <div className={ui.session} role="group" aria-labelledby="restart-warning"
      onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cancelRestart()}}}>
      <span id="restart-warning">{t('Начать заново? Сохранённое прохождение будет заменено.',
        'Start over? This will replace your saved game.')}</span>
      <button type="button" className={ui.primary} autoFocus onClick={cancelRestart}>{t('Отмена','Cancel')}</button>
      <button type="button" onClick={restart} disabled={recovering}>{t('Да, начать заново','Yes, start over')}</button>
    </div> : <div className={ui.session}>
      <button type="button" className={ui.primary} onClick={resume} disabled={recovering}>
        <span aria-hidden="true">▷</span> {recovering ? t('Восстановление графики','Restoring graphics') : t('Продолжить','Resume')}
        {!touch && !recovering && <kbd>Esc</kbd>}
      </button>
      <button type="button" onClick={controls}>{t('Управление','Controls')}</button>
      <button type="button" ref={settingsButton} onClick={()=>setSettings(true)}>{t('Настройки','Settings')}</button>
      <button type="button" ref={restartButton} onClick={()=>setRestarting(true)} disabled={recovering}>{t('Начать заново','Start over')}</button>
      <button type="button" onClick={home}>{t('В меню','Main menu')}</button>
    </div>}
  </section>
}
