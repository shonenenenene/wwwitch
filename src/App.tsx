import {
  Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode,
} from 'react'
import { Controls, useMovement } from './shaft/Controls'
import type { TreeInspection } from './shaft/bonsaiInspection'
import { neutral, reset, spawn, liftPanel, selectLiftFloor } from './shaft/motion'
import { toggleCart } from './shaft/treeCart'
import { yardAction } from './shaft/yardActions'
import { useBroom } from './shaft/yardSweeping'
import { platformDollCaptionSeconds, platformDollGreeting } from './shaft/platformDollEncounter'
import { layers } from './shaft/route'
import { station04, stationLayer } from './shaft/station04'
import { duration, type Mode } from './shaft/tour'
import { Soundscape } from './shaft/audio'
import type { VinylRecord, VinylSide } from './shaft/vinyl'
import { Sheet, type Page } from './Sheet'
import { RecordPicker } from './RecordPicker'
import { createPickerPointerGate } from './shaft/pickerPointer'
import { createRecordFlipGate } from './shaft/recordFlipGate'
import { capacity, createDarkGear, resetDarkGear } from './shaft/darkGear'
import { devLocations, placeAtDevLocation } from './shaft/devLocations'
import { DarkPanel, type DarkHud, type DarkInput } from './shaft/DarkPanel'
import { Start } from './intro/Start'
import s from './App.module.css'

const Scene = lazy(() => import('./components/Scene/Scene'))

class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }> {
  state = { broken: false }
  static getDerivedStateFromError() { return { broken: true } }
  componentDidCatch() { this.props.onError() }
  render() { return this.state.broken ? null : this.props.children }
}

function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor"
    strokeWidth="1.7" aria-hidden="true" style={{ transform: diagonal ? 'rotate(-45deg)' : undefined }}>
    <path d="M2 10h15m-6-6 6 6-6 6"/>
  </svg>
}

function useMedia(query: string) {
  const [yes, set] = useState(() => matchMedia(query).matches)
  useEffect(() => {
    const media = matchMedia(query)
    const update = () => set(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [query])
  return yes
}

export default function App() {
  const [mode, setMode] = useState<Mode>('title')
  const [panel, setPanel] = useState<{ page: Page, inWorld: boolean, back?: Page } | null>(null)
  const page = panel?.page ?? null
  const [item, setItem] = useState<ReturnType<typeof yardAction>>(null)
  const [dollCaption,setDollCaption] = useState(false)
  const dollTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (dollTimer.current !== null) clearTimeout(dollTimer.current) },[])
  const showDollCaption = useCallback(() => {
    if (dollTimer.current !== null) clearTimeout(dollTimer.current)
    setDollCaption(true)
    dollTimer.current = setTimeout(() => setDollCaption(false),platformDollCaptionSeconds*1000)
  },[])
  const [{ record, readError }, setDeck] = useState<{ record: VinylRecord | null, readError: boolean }>({
    record: null, readError: false,
  })
  const [picking, setPicking] = useState(false)
  const [pickerLeaving, setPickerLeaving] = useState(false)
  const [hovered, setHovered] = useState<string | null>(null)
  const [arrivedSleeves, setArrivedSleeves] = useState(0)
  const [side04, setSide04] = useState<VinylSide>('A')
  const [turn04,setTurn04] = useState(0)
  const [flipLocked,setFlipLocked] = useState(false)
  const [flipGate] = useState(()=>createRecordFlipGate(()=>setFlipLocked(false)))
  const pickerOpen = useRef(false)
  const [treeInspection,setTreeInspection] = useState<TreeInspection>('outside')
  const treeOpen = useRef(false)
  const [pickerPointer] = useState(createPickerPointerGate)
  const [ready, setReady] = useState(false)
  const [found, setFound] = useState(false)
  const [failed, setFailed] = useState(false)
  const [layer, setLayer] = useState(0)
  // Звук по умолчанию запускается при входе. До этого можно выбрать тихий режим.
  const [audio, setAudio] = useState<boolean>()
  const enabled = audio ?? true
  const [hidden, setHidden] = useState(document.hidden)
  const [locked, setLocked] = useState(false)
  const [input] = useState(()=>({...neutral(),liftPanel:true}))
  const [liftStatus,setLiftStatus] = useState<ReturnType<typeof liftPanel>>(null)
  const [player] = useState(spawn)
  const [gear] = useState(createDarkGear)
  const [darkInput] = useState<DarkInput>(()=>({take:false,holding:false,release:false,cancel:false}))
  const [darkHud,setDarkHud] = useState<DarkHud | null>(null)
  const [sound] = useState(() => new Soundscape((finished, failed) => {
    setDeck(current => current.record === finished ? { record: null, readError: failed } : current)
  }))
  const [tour] = useState({ time: 0, source: 'play' as 'play' | 'tour', seek: false })
  const slider = useRef<HTMLInputElement>(null)
  const stage = useRef<HTMLElement>(null)
  const unlockedAt = useRef(-Infinity)
  const interruptedLanding = useRef(false)
  const reduced = useMedia('(prefers-reduced-motion: reduce)')
  const touch = useMedia('(pointer: coarse)')
  const playing = mode === 'play'
  const touring = mode === 'tour' || (mode === 'pause' && tour.source === 'tour')
  const menu = mode === 'title' || mode === 'pause'
  const inspectingTree = treeInspection !== 'outside'
  useMovement(input, playing && !picking && !inspectingTree)

  const lockMouse = useCallback(async () => {
    const target = stage.current
    if (pickerOpen.current || treeOpen.current || touch || !target?.requestPointerLock || document.pointerLockElement) return
    // После Esc браузер может отклонить даже явное «Продолжить».
    // При отказе оставляем доступными клик по сцене и обзор перетаскиванием.
    try { await target.requestPointerLock() }
    catch { /* Захват недоступен в этом браузере. */ }
  }, [touch])

  const returnFromTree = useCallback(() => {
    setTreeInspection(current => current === 'looking' ? 'returning' : current)
    stage.current?.focus({preventScroll:true})
  }, [])
  const finishTreeInspection = useCallback(() => {
    treeOpen.current = false
    setTreeInspection('outside')
  }, [])
  const resetFlip = useCallback(() => {
    flipGate.reset()
    setFlipLocked(false)
  }, [flipGate])
  const pause = useCallback(() => {
    darkInput.take = darkInput.release = darkInput.holding = false
    darkInput.cancel = true
    if (treeOpen.current) finishTreeInspection()
    setPickerLeaving(false)
    if (pickerOpen.current) {
      resetFlip()
      pickerOpen.current = false
      setPicking(false)
      setHovered(null)
    }
    setMode(prev => {
      if (prev !== 'play' && prev !== 'tour' && prev !== 'landing') return prev
      interruptedLanding.current = prev === 'landing'
      return 'pause'
    })
    if (document.pointerLockElement) document.exitPointerLock()
  }, [darkInput, finishTreeInspection, resetFlip])
  const noGraphics = useCallback(() => {
    pause()
    sound.ejectRecord()
    setDeck({ record: null, readError: false })
    setMode('title')
    setFailed(true)
  }, [pause, sound])
  const finish = useCallback(() => {
    tour.time = duration
    setLayer(3)
    setMode('finish')
    if (document.pointerLockElement) document.exitPointerLock()
  }, [tour])

  function changeRecord(next: VinylRecord | null) {
    // Сброс нужен и при отключённом звуке, когда микшер не получает кадры.
    sound.ejectRecord()
    setDeck({ record: next, readError: false })
  }
  function clearSessionMenus() {
    if (treeOpen.current) finishTreeInspection()
    setDarkHud(null)
    setLiftStatus(null)
    interruptedLanding.current = false
    tour.time = 0
    setFound(true)
    changeRecord(null)
    setItem(null)
  }
  function home() {
    reset(player, input, 0)
    resetDarkGear(gear)
    clearSessionMenus()
    setLayer(0)
    setMode('title')
  }
  function openDevLocation(destination:(typeof devLocations)[number]) {
    if (!import.meta.env.DEV || failed || !ready) return
    placeAtDevLocation(player,input,gear,destination)
    darkInput.take=darkInput.holding=darkInput.release=darkInput.cancel=false
    clearSessionMenus()
    tour.seek=true
    setLayer(destination.layer)
    start('play',null,true)
  }
  function open(p: Page) {
    pause()
    setPanel({ page: p, inWorld: playing })
  }
  useEffect(()=>{
    if(!playing && player.cart.held)toggleCart(player)
  },[playing,player])

  function pressCart() {
    // Не меняем действие при запаздывании подсказки на один кадр.
    if (!playing || treeOpen.current || player.broom.held || player.cart.held !== (item === 'rolling')) return
    toggleCart(player)
    stage.current?.focus({preventScroll:true})
  }

  function chooseFloor(floor:0|1) {
    if (liftPanel(player)===null) return
    selectLiftFloor(player,floor)
    // Клик по «Остаться» не должен перехватывать WASD для выхода из кабины.
    stage.current?.focus({preventScroll:true})
  }

  function interact() {
    // Сразу после F подсказка предыдущего кадра ещё может показывать «Отпустить».
    if (!playing || treeOpen.current) return
    if(liftPanel(player)!==null){ chooseFloor(1); return }
    if(layer===1 && player.liftProgress===1){ darkInput.take=true; return }
    const target=yardAction(player)
    if (target === 'pylonPanel') {
      player.serviceLamp=!player.serviceLamp
      stage.current?.focus({preventScroll:true})
    } else if (target === 'takeBroom' || target === 'returnBroom' || target === 'sweep') {
      useBroom(player.broom,target,player.x,player.z,input.yaw)
      setItem(yardAction(player))
      stage.current?.focus({preventScroll:true})
    } else if (target === 'radio') {
      if (!playing || pickerOpen.current) return
      pickerOpen.current = true
      input.forward = input.side = 0
      input.run = input.jump = false
      setHovered(null)
      setPickerLeaving(false)
      if(record?.id==='04')setSide04(record.side ?? 'A')
      resetFlip()
      setTurn04(0)
      setPicking(true)
      if (document.pointerLockElement === stage.current) {
        pickerPointer.releaseForPicker()
        document.exitPointerLock()
      }
    } else if (target === 'tree') {
      if (!player.grounded) return
      treeOpen.current = true
      input.forward = input.side = 0
      input.run = input.jump = false
      setTreeInspection('looking')
      stage.current?.focus({preventScroll:true})
    } else if (target === 'desk') open('desk')
  }
  function closePicker(relock = true) {
    resetFlip()
    pickerOpen.current = false
    setPicking(false)
    setHovered(null)
    setPickerLeaving(!reduced)
    stage.current?.focus({preventScroll:true})
    // Первый Esc только закрывает конверты. Повторный захват в том же
    // нажатии браузер может воспринять как ещё один выход с паузой.
    if (relock) void lockMouse()
    else unlockedAt.current = -Infinity
  }
  function flipRecordSide() {
    if(!pickerOpen.current)return false
    const turn=flipGate.start()
    if(turn===null)return false
    setFlipLocked(true)
    setSide04(side=>side==='A' ? 'B' : 'A')
    setTurn04(turn)
    return true
  }
  function selectRecord(next: VinylRecord) {
    if (next !== record) {
      changeRecord(next)
      sound.toggle(enabled && !hidden,next)
    }
    closePicker()
  }
  function closePanel() {
    if (panel?.back) setPanel({ page: panel.back, inWorld: panel.inWorld })
    else if (panel?.inWorld && !failed) start('play')
    else setPanel(null)
  }
  function toggleAudio() {
    setAudio(!enabled)
    sound.toggle(!enabled && !failed && mode !== 'pause', record)
  }
  function start(next: 'play' | 'tour', selected = record, skipLanding = false) {
    if (failed || !ready) return
    tour.source = next
    setPanel(null)
    const deploy = next === 'play' && !skipLanding && !reduced &&
      (mode === 'title' || (mode === 'pause' && interruptedLanding.current))
    setMode(deploy ? 'landing' : next)
    if (audio === undefined) setAudio(true)
    sound.toggle(enabled, next === 'play' ? selected : null)
    stage.current?.focus({ preventScroll: true })
    if (next === 'play') lockMouse()
  }

  useEffect(() => {
    if (!playing || picking || inspectingTree || touch || locked) return
    // Одна повторная попытка при быстром возврате. Пауза или смена режима отменяет её.
    const delay = unlockedAt.current + 1350 - performance.now()
    if (delay <= 0) return
    const retry = window.setTimeout(() => {
      if (document.hasFocus() && navigator.userActivation?.isActive) lockMouse()
    }, delay)
    return () => window.clearTimeout(retry)
  }, [playing, picking, inspectingTree, touch, locked, lockMouse])

  useEffect(() => {
    const changeLock = () => {
      const captured = document.pointerLockElement === stage.current
      setLocked(captured)
      const shouldPause = pickerPointer.shouldPause(captured, pickerOpen.current)
      if (captured && pickerOpen.current) {
        // Асинхронный захват мог завершиться уже после открытия полки.
        pickerPointer.releaseForPicker()
        document.exitPointerLock()
      } else if (!captured && treeOpen.current) {
        unlockedAt.current = -Infinity
        returnFromTree()
      } else if (shouldPause) {
        unlockedAt.current = performance.now()
        setMode(prev => {
          if (prev !== 'play' && prev !== 'landing') return prev
          interruptedLanding.current = prev === 'landing'
          return 'pause'
        })
      }
    }
    const visibility = () => {
      setHidden(document.hidden)
      if (document.hidden) pause()
    }
    document.addEventListener('pointerlockchange', changeLock)
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('blur', pause)
    return () => {
      document.removeEventListener('pointerlockchange', changeLock)
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('blur', pause)
    }
  }, [pause, pickerPointer, returnFromTree])
  useEffect(() => {
    sound.toggle(!!audio && !failed && !hidden && page === null && mode !== 'pause')
  }, [audio, failed, hidden, page, mode, sound])
  useEffect(() => () => sound.close(), [sound])
  useEffect(() => {
    if (!pickerLeaving) return
    const timeout = window.setTimeout(() => setPickerLeaving(false), 350)
    return () => window.clearTimeout(timeout)
  }, [pickerLeaving])

  useEffect(() => {
    if (!playing || layer!==1 || picking || inspectingTree || page!==null) return
    const cancel=()=>{
      darkInput.holding=darkInput.release=false
      darkInput.cancel=true
    }
    const down=(ev:MouseEvent)=>{
      if(ev.button===0 && document.pointerLockElement===stage.current && gear.lit && !gear.swing){
        darkInput.holding=true
      }
    }
    const up=(ev:MouseEvent)=>{
      if(ev.button!==0 || !darkInput.holding)return
      if(document.pointerLockElement!==stage.current){cancel();return}
      darkInput.holding=false
      darkInput.release=true
    }
    window.addEventListener('mousedown',down)
    window.addEventListener('mouseup',up)
    window.addEventListener('blur',cancel)
    return ()=>{
      window.removeEventListener('mousedown',down)
      window.removeEventListener('mouseup',up)
      window.removeEventListener('blur',cancel)
      cancel()
    }
  },[darkInput,gear,playing,layer,picking,inspectingTree,page])

  useEffect(() => {
    const key = (ev: KeyboardEvent) => {
      if (ev.repeat || ev.ctrlKey || ev.altKey || ev.metaKey || page !== null) return
      if (pickerOpen.current) {
        if (ev.code === 'Escape') {
          ev.preventDefault()
          closePicker(false)
        } else if (ev.code === 'KeyM') toggleAudio()
        return
      }
      if (treeOpen.current) {
        if (ev.code === 'Escape' || ev.code === 'KeyE') {
          ev.preventDefault()
          returnFromTree()
        } else if (ev.code === 'KeyM') toggleAudio()
        return
      }
      if (ev.code === 'KeyM') toggleAudio()
      if (ev.code === 'Escape') {
        if (mode === 'pause') start(tour.source)
        else pause()
      }
      if (ev.code === 'Enter' && menu && !(ev.target instanceof HTMLButtonElement)) {
        if (mode === 'title' && failed) open('resume')
        else start(mode === 'title' ? 'play' : tour.source)
      }
      if (playing && ev.code === 'KeyR') {
        reset(player, input)
        darkInput.holding=darkInput.release=false
        darkInput.cancel=true
        if(player.checkpoint===0)resetDarkGear(gear)
        changeRecord(null)
      }
      if (playing && ev.code === 'KeyE') interact()
      if (playing && (ev.code==='Digit0' || ev.code==='Numpad0')) chooseFloor(0)
      if (playing && (ev.code==='Digit1' || ev.code==='Numpad1')) chooseFloor(1)
      if (playing && !player.broom.held && ev.code === 'KeyF') toggleCart(player)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  const prompts = {
    desk:'Стол инженера', tree:'Осмотреть бонсай', rolling:'Отпустить',
    takeBroom:'Взять метёлку', returnBroom:'Вернуть метёлку', sweep:'Подмести',
    pylonPanel:'Переключить свет площадки',
    radio: readError ? 'Выбрать пластинку · запись не читается' : 'Выбрать пластинку',
  }
  const nav = <nav aria-label="Информация">
    <button onClick={() => open('resume')}>Резюме <Arrow diagonal/></button>
    <button onClick={() => open('contacts')}>Контакты <Arrow diagonal/></button>
  </nav>

  const audioButton = <button onClick={toggleAudio} className={s.audio} aria-pressed={enabled} aria-label="Звук">
    <span className={s.wave} aria-hidden="true">{[5, 11, 19, 9, 15, 7, 12].map(h => <i key={h} style={{height: h}}/>)}</span>
    Звук <span>{enabled ? 'Вкл' : 'Выкл'}</span>
  </button>
  const location = <div className={s.sector}><i/> {stationLayer(layer)} &nbsp;/&nbsp; {layers[layer]}</div>

  return (
    <main ref={stage} className={s.app} tabIndex={-1} data-play={!menu} data-ready={ready && !failed}
      data-intro={mode === 'title' || mode === 'landing'} data-failed={failed} data-layer={layer} data-shelf-return={pickerLeaving || undefined}>
      {!failed && <SceneBoundary onError={noGraphics}>
        <Suspense fallback={null}>
          <Scene mode={mode} input={input} player={player} sound={sound} record={record} reduced={reduced}
            gear={gear} darkInput={darkInput} onDarkHud={setDarkHud} onLiftPanel={setLiftStatus} onDollGreeting={showDollCaption}
            picker={picking ? {hovered,side04,turn04} : undefined} onPickerArrival={setArrivedSleeves} onPickerFlipSettled={flipGate.settled}
            treeInspection={treeInspection} onTreeReturned={finishTreeInspection}
            found={found} onFound={() => setFound(true)}
            onLanded={() => {
              interruptedLanding.current = false
              setMode(prev => prev === 'landing' ? 'play' : prev)
            }}
            hidden={hidden || page !== null} onLayer={setLayer} onNearby={setItem} onReady={() => setReady(true)}
            onEject={() => changeRecord(null)}
            onError={noGraphics} onFinish={finish} tour={tour} slider={slider}/>
        </Suspense>
      </SceneBoundary>}
      <div className={s.shade}/>
      {playing && !picking && !inspectingTree && <>
        <Controls input={input} touch={touch} swimming={layer===2} lockMouse={lockMouse}/>
        {layer===1 && darkHud && <DarkPanel state={darkHud} input={darkInput} touch={touch}/>}
        <div className={s.crosshair}/>
        {liftStatus!==null && <div className={s.liftPanel} role="group" aria-label="Выбор этажа">
          <button type="button" aria-pressed={liftStatus==='hold'}
            onPointerDown={touch ? ev=>{if(ev.button===0){ev.preventDefault();chooseFloor(0)}} : undefined}
            onClick={ev=>{if(!touch || ev.detail===0)chooseFloor(0)}}>
            {!touch && <kbd>0</kbd>} 00 · {liftStatus==='hold'?'Вход открыт':'Остаться'}
          </button>
          <button type="button"
            onPointerDown={touch ? ev=>{if(ev.button===0){ev.preventDefault();chooseFloor(1)}} : undefined}
            onClick={ev=>{if(!touch || ev.detail===0)chooseFloor(1)}}>
            {!touch && <kbd>E</kbd>} −01 · Шахта{liftStatus!=='hold' && <span>↓ {liftStatus} с</span>}
          </button>
        </div>}
        {item && <div className={s.interact}>
          {item!=='rolling' && <button type="button" onPointerDown={ev=>{
            if(ev.isPrimary || ev.pointerType!=='touch')return
            ev.preventDefault()
            interact()
          }} onClick={interact}>
            {!touch && <kbd>E</kbd>}{prompts[item]}
            {item==='radio' && !enabled && <small>Звук выкл</small>}
          </button>}
          {!player.broom.held && (item==='tree' || item==='rolling') && <button type="button" className={s.cartAction}
            // При занятом джойстике второй палец не генерирует click. Для обычного
            // тапа ждём click: иначе под пальцем успеет появиться кнопка осмотра.
            onPointerDown={ev=>{
              if(ev.isPrimary || ev.pointerType!=='touch')return
              ev.preventDefault()
              pressCart()
            }}
            onClick={pressCart}>
            {!touch && <kbd>F</kbd>}{item==='rolling' ? 'Отпустить' : 'Катить'}
          </button>}
        </div>}
      </>}
      {playing && dollCaption && <p className={s.dollCaption} role="status" lang="en">{platformDollGreeting}</p>}
      {((playing && !picking && !inspectingTree) || mode === 'tour') && <div className={s.hud}>
        <div>{location}
          {playing && layer===1 && darkHud?.equipped && <div className={s.goal}>Светочи · {darkHud.remaining} / {capacity}</div>}
          {playing && layer === 0 && liftStatus===null && <div className={s.goal}>Поисковый робот · Найти инженера</div>}
        </div>
        <div className={s.tools}>
          {touch && playing && audioButton}
          {mode === 'tour' && <>{audioButton}<button onClick={finish}>Пропустить</button></>}
          <button onClick={pause} aria-label="Пауза">{locked ? 'Esc' : 'Ⅱ'} &nbsp; Пауза</button>
        </div>
      </div>}
      {playing && treeInspection === 'looking' && !locked &&
        <button type="button" className={s.treeBack} aria-label="Выйти из осмотра" onClick={returnFromTree}>
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M5 5l10 10M15 5 5 15"/>
          </svg>
        </button>}
      {touring && <input className={s.timeline} ref={slider} type="range" min="0" max={duration} step=".1"
        aria-label="Перемотка тура" defaultValue={tour.time} hidden={mode === 'pause'}
        onChange={e => { tour.time = e.currentTarget.valueAsNumber; tour.seek = true }}/>}
      {page === null && (menu || mode === 'landing' || mode === 'finish') &&
        <div className={s.menuShell} data-deploying={mode === 'landing'} inert={mode === 'landing'}>
        <header className={s.header}>
          <div className={s.brand}><img src="/mark.svg" width="48" height="28" alt=""/>wwwitch</div>
          {nav}
        </header>
        {(mode === 'title' || mode === 'landing') && <Start ready={ready} failed={failed} found={found}
          resume={() => open('resume')} deploy={() => start('play')}/>}
        {mode === 'pause' && <section className={s.hero}>
          <p className={s.role}><i/>{layers[layer]}</p>
          <h1>Пауза</h1>
          <div className={s.actions}>
            <button className={s.primary} onClick={() => start(tour.source)}>Продолжить <Arrow/></button>
            <button className={s.secondary} onClick={home}>В меню</button>
          </div>
        </section>}
        {import.meta.env.DEV && menu && !failed &&
          <details className={s.devLocations} onKeyDown={ev=>{if(ev.key==='Enter')ev.stopPropagation()}}>
            <summary>Локации · DEV</summary>
            <div className={s.devLocationOptions} role="group" aria-label="Выбор локации">
              {devLocations.map(destination=>
                <button type="button" key={destination.checkpoint} disabled={!ready}
                  onClick={()=>openDevLocation(destination)}>{destination.label}</button>)}
            </div>
          </details>}
        <footer className={s.footer}>
          <div className={s.tools}>
            {audioButton}
            {mode === 'finish' ? <button aria-label="Сначала" onClick={home}>Сначала ↺</button>
            : !failed && <button className={s.help} onClick={() => open('controls')} disabled={!ready}>
              <svg width="23" height="16" viewBox="0 0 23 16" fill="none" stroke="currentColor" aria-hidden="true">
                <path d="M1 1h21v14H1zM6 11.5h11M4 5h2m2 0h2m2 0h2m2 0h2M4 8h2m2 0h2m2 0h2m2 0h2" strokeWidth="1.3"/>
              </svg> Управление
            </button>}
          </div>
          {(mode === 'title' || mode === 'landing')
            ? <div className={s.sector}><i/> Участок {station04} &nbsp;/&nbsp; Дрон</div>
            : location}
        </footer>
      </div>}
      {(picking || pickerLeaving) && <RecordPicker record={record} leaving={!picking} arrived={arrivedSleeves} side04={side04}
        onFlip={flipRecordSide} flipLocked={flipLocked} enabled={enabled} onSound={toggleAudio}
        onHover={setHovered} onSelect={selectRecord} onEject={()=>changeRecord(null)} onClose={()=>closePicker()}/>}
      {panel && <Sheet page={panel.page} touch={touch} paused={mode === 'pause'} inWorld={panel.inWorld}
        navigate={next => setPanel({ page: next, inWorld: panel.inWorld, back: panel.page === 'resume' ? 'resume' : undefined })}
        close={closePanel} play={() => start(mode === 'pause' ? tour.source : 'play')}
        preview={mode === 'title' ? () => start('tour') : undefined}/>}
    </main>
  )
}
