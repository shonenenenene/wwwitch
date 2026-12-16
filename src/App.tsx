import {
  Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode,
} from 'react'
import { Controls, useMovement } from './shaft/Controls'
import { neutral, reset, spawn } from './shaft/motion'
import { cartMovementEnabled, toggleCart } from './shaft/treeCart'
import { nearby } from './shaft/home'
import { layers } from './shaft/route'
import { duration, type Mode } from './shaft/tour'
import { Soundscape } from './shaft/audio'
import { Sheet, type Page } from './Sheet'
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
  const [item, setItem] = useState<ReturnType<typeof nearby>>(null)
  const [radio,setRadio] = useState(false)
  const [ready, setReady] = useState(false)
  const [found, setFound] = useState(false)
  const [failed, setFailed] = useState(false)
  const [layer, setLayer] = useState(0)
  // Звук по умолчанию запускается при входе. До этого можно выбрать тихий режим.
  const [audio, setAudio] = useState<boolean>()
  const enabled = audio ?? true
  const [hidden, setHidden] = useState(document.hidden)
  const [locked, setLocked] = useState(false)
  const [input] = useState(neutral)
  const [player] = useState(spawn)
  const [sound] = useState(() => new Soundscape())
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
  useMovement(input, playing)

  const lockMouse = useCallback(async () => {
    const target = stage.current
    if (touch || !target?.requestPointerLock || document.pointerLockElement) return
    // После Esc браузер может отклонить даже явное «Продолжить».
    // При отказе оставляем доступными клик по сцене и обзор перетаскиванием.
    try { await target.requestPointerLock() }
    catch { /* Захват недоступен в этом браузере. */ }
  }, [touch])

  const pause = useCallback(() => {
    setMode(prev => {
      if (prev !== 'play' && prev !== 'tour' && prev !== 'landing') return prev
      interruptedLanding.current = prev === 'landing'
      return 'pause'
    })
    if (document.pointerLockElement) document.exitPointerLock()
  }, [])
  const noGraphics = useCallback(() => {
    pause()
    setMode('title')
    setFailed(true)
  }, [pause])
  const finish = useCallback(() => {
    tour.time = duration
    setLayer(3)
    setMode('finish')
    if (document.pointerLockElement) document.exitPointerLock()
  }, [tour])

  function home() {
    reset(player, input, 0)
    interruptedLanding.current = false
    tour.time = 0
    setFound(true)
    setRadio(false)
    setItem(null)
    setLayer(0)
    setMode('title')
  }
  function open(p: Page) {
    pause()
    setPanel({ page: p, inWorld: playing })
  }
  useEffect(()=>{
    if((!playing || !cartMovementEnabled) && player.cart.held)toggleCart(player)
  },[playing,player])

  function interact() {
    // Сразу после F подсказка предыдущего кадра ещё может показывать «Отпустить».
    const target=nearby(player.x,player.z,player.cart)
    if (target === 'radio') setRadio(on=>!on)
    else if (target && target !== 'rolling') open(target)
  }
  function closePanel() {
    if (panel?.back) setPanel({ page: panel.back, inWorld: panel.inWorld })
    else if (panel?.inWorld && !failed) start('play')
    else setPanel(null)
  }
  function toggleAudio() {
    setAudio(!enabled)
    sound.toggle(!enabled && mode !== 'pause')
  }
  function start(next: 'play' | 'tour') {
    if (failed || !ready) return
    tour.source = next
    setPanel(null)
    const deploy = next === 'play' && !reduced &&
      (mode === 'title' || (mode === 'pause' && interruptedLanding.current))
    setMode(deploy ? 'landing' : next)
    if (audio === undefined) setAudio(true)
    sound.toggle(enabled)
    stage.current?.focus({ preventScroll: true })
    if (next === 'play') lockMouse()
  }

  useEffect(() => {
    if (!playing || touch || locked) return
    // Одна повторная попытка при быстром возврате. Пауза или смена режима отменяет её.
    const delay = unlockedAt.current + 1350 - performance.now()
    if (delay <= 0) return
    const retry = window.setTimeout(() => {
      if (document.hasFocus() && navigator.userActivation?.isActive) lockMouse()
    }, delay)
    return () => window.clearTimeout(retry)
  }, [playing, touch, locked, lockMouse])

  useEffect(() => {
    const changeLock = () => {
      const captured = document.pointerLockElement === stage.current
      setLocked(captured)
      if (!captured) {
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
  }, [pause])
  useEffect(() => {
    sound.toggle(!!audio && !hidden && page === null && mode !== 'pause')
  }, [audio, hidden, page, mode, sound])
  useEffect(() => () => sound.close(), [sound])

  useEffect(() => {
    const key = (ev: KeyboardEvent) => {
      if (ev.repeat || ev.ctrlKey || ev.altKey || ev.metaKey || page !== null) return
      if (ev.code === 'KeyM') toggleAudio()
      if (ev.code === 'Escape') {
        if (mode === 'pause') start(tour.source)
        else pause()
      }
      if (ev.code === 'Enter' && menu && !(ev.target instanceof HTMLButtonElement)) {
        if (mode === 'title' && failed) open('resume')
        else start(mode === 'title' ? 'play' : tour.source)
      }
      if (playing && ev.code === 'KeyR') reset(player, input)
      if (playing && ev.code === 'KeyE') interact()
      if (cartMovementEnabled && playing && ev.code === 'KeyF') toggleCart(player)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  const prompts = {
    desk:'Стол инженера', shed:'Осмотреть верстак', tree:'Осмотреть бонсай', rolling:'Отпустить',
    radio:radio ? 'Выключить радио' : 'Включить радио',
  }
  const nav = <nav aria-label="Информация">
    <button onClick={() => open('resume')}>Резюме <Arrow diagonal/></button>
    <button onClick={() => open('contacts')}>Контакты <Arrow diagonal/></button>
  </nav>

  const audioButton = <button onClick={toggleAudio} className={s.audio} aria-pressed={enabled} aria-label="Звук">
    <span className={s.wave} aria-hidden="true">{[5, 11, 19, 9, 15, 7, 12].map(h => <i key={h} style={{height: h}}/>)}</span>
    Звук <span>{enabled ? 'Вкл' : 'Выкл'}</span>
  </button>
  const location = <div className={s.sector}><i/> 0{layer} &nbsp;/&nbsp; {layers[layer]}</div>

  return (
    <main ref={stage} className={s.app} tabIndex={-1} data-play={!menu} data-ready={ready && !failed}
      data-intro={mode === 'title' || mode === 'landing'} data-failed={failed} data-layer={layer}>
      {!failed && <SceneBoundary onError={noGraphics}>
        <Suspense fallback={null}>
          <Scene mode={mode} input={input} player={player} sound={sound} radio={radio} reduced={reduced}
            found={found} onFound={() => setFound(true)}
            onLanded={() => {
              interruptedLanding.current = false
              setMode(prev => prev === 'landing' ? 'play' : prev)
            }}
            hidden={hidden || page !== null} onLayer={setLayer} onNearby={setItem} onReady={() => setReady(true)}
            onError={noGraphics} onFinish={finish} tour={tour} slider={slider}/>
        </Suspense>
      </SceneBoundary>}
      <div className={s.shade}/>
      {playing && <>
        <Controls input={input} touch={touch} lockMouse={lockMouse}/>
        <div className={s.crosshair}/>
        {item && <div className={s.interact}>
          {item!=='rolling' && <button onClick={interact}>
            {!touch && <kbd>E</kbd>}{prompts[item]}
            {item==='radio' && !enabled && <small>Звук выкл</small>}
          </button>}
          {cartMovementEnabled && (item==='tree' || item==='rolling') && <button onClick={()=>toggleCart(player)}>
            {!touch && <kbd>F</kbd>}{item==='rolling' ? 'Отпустить' : 'Катить'}
          </button>}
        </div>}
        {!touch && (layer === 0 || !locked) && <div className={s.hints}>
          {layer === 0 && (cartMovementEnabled && item==='rolling' ? 'WASD · Катить тележку　 ' : 'WASD · Движение　 Shift · Бег　 Пробел · Прыжок　 ')}
          {locked ? 'Мышь · Обзор' : 'Обзор · Кликните по сцене или тяните мышью'}
        </div>}
      </>}
      {(playing || mode === 'tour') && <div className={s.hud}>
        <div>{location}
          {playing && layer === 0 && <div className={s.goal}>Поисковый робот · Найти инженера</div>}
        </div>
        <div className={s.tools}>
          {touch && playing && audioButton}
          {mode === 'tour' && <>{audioButton}<button onClick={finish}>Пропустить</button></>}
          <button onClick={pause} aria-label="Пауза">{locked ? 'Esc' : 'Ⅱ'} &nbsp; Пауза</button>
        </div>
      </div>}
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
            ? <div className={s.sector}><i/> Канал 01 &nbsp;/&nbsp; Дрон</div>
            : location}
        </footer>
      </div>}
      {panel && <Sheet page={panel.page} touch={touch} paused={mode === 'pause'} inWorld={panel.inWorld}
        navigate={next => setPanel({ page: next, inWorld: panel.inWorld, back: panel.page === 'resume' ? 'resume' : undefined })}
        close={closePanel} play={() => start(mode === 'pause' ? tour.source : 'play')}
        preview={mode === 'title' ? () => start('tour') : undefined}/>}
    </main>
  )
}
