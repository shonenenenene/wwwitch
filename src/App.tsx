import {
  Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode,
} from 'react'
import { Controls, useMovement } from './shaft/Controls'
import { neutral, spawn } from './shaft/motion'
import { stations } from './shaft/route'
import { Soundscape } from './shaft/audio'
import { Sheet, type Page } from './Sheet'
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
  const [mode, setMode] = useState<'title' | 'play' | 'pause'>('title')
  const [page, setPage] = useState<Page | null>(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [near, setNear] = useState(-1)
  const [read, setRead] = useState<number[]>([])
  const [audio, setAudio] = useState<boolean>()
  const [hidden, setHidden] = useState(document.hidden)
  const [locked, setLocked] = useState(false)
  const [input] = useState(neutral)
  const [player] = useState(spawn)
  const [sound] = useState(() => new Soundscape())
  const stage = useRef<HTMLElement>(null)
  const reduced = useMedia('(prefers-reduced-motion: reduce)')
  const touch = useMedia('(pointer: coarse)')
  const playing = mode === 'play'
  useMovement(input, playing)

  const pause = useCallback(() => {
    setMode(prev => prev === 'play' ? 'pause' : prev)
    if (document.pointerLockElement) document.exitPointerLock()
  }, [])
  const noGraphics = useCallback(() => {
    pause()
    setMode('title')
    setFailed(true)
  }, [pause])
  const open = useCallback((p: Page) => {
    pause()
    if (typeof p === 'number') setRead(prev => prev.includes(p) ? prev : [...prev, p])
    setPage(p)
  }, [pause])
  function toggleAudio() {
    setAudio(!audio)
    sound.toggle(!audio)
  }
  function play() {
    if (failed || !ready) return
    setPage(null)
    setMode('play')
    if (audio === undefined) {
      sound.toggle(true)
      setAudio(true)
    }
    stage.current?.focus({ preventScroll: true })
    if (!touch && stage.current?.requestPointerLock) {
      // В iframe и после Escape браузер может оставить только обзор перетаскиванием.
      try { stage.current.requestPointerLock()?.catch(() => setLocked(false)) }
      catch { setLocked(false) }
    }
  }

  useEffect(() => {
    const changeLock = () => {
      setLocked(!!document.pointerLockElement)
      if (!document.pointerLockElement) pause()
    }
    const visibility = () => {
      setHidden(document.hidden)
      if (document.hidden) pause()
      sound.toggle(!!audio && !document.hidden)
    }
    document.addEventListener('pointerlockchange', changeLock)
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('blur', pause)
    return () => {
      document.removeEventListener('pointerlockchange', changeLock)
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('blur', pause)
    }
  }, [pause, audio, sound])
  useEffect(() => () => sound.close(), [sound])

  useEffect(() => {
    const key = (ev: KeyboardEvent) => {
      if (ev.repeat || ev.ctrlKey || ev.altKey || ev.metaKey || page !== null) return
      if (ev.code === 'KeyM') toggleAudio()
      if (ev.code === 'Escape' && playing) pause()
      if (ev.code === 'Enter' && !playing && !(ev.target instanceof HTMLButtonElement)) play()
      if (!playing) return
      if (ev.code === 'KeyE' && near !== -1) open(near)
      if (ev.code === 'KeyR') {
        Object.assign(player, spawn(player.checkpoint))
        input.yaw = input.pitch = 0
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  return (
    <main ref={stage} className={s.app} tabIndex={-1} data-play={playing} data-ready={ready}
      onClick={ev => {
        if (playing && locked && near >= 0 && ev.target === stage.current) open(near)
      }}>
      {!failed && <SceneBoundary onError={noGraphics}>
        <Suspense fallback={null}>
          <Scene mode={mode} input={input} player={player} sound={sound} reduced={reduced}
            hidden={hidden || page !== null} onNearby={setNear} onReady={() => setReady(true)} onError={noGraphics}/>
        </Suspense>
      </SceneBoundary>}
      <div className={s.shade}/>
      <div className={s.grain}/>
      {playing ? <>
        <Controls input={input} touch={touch}/>
        <div className={s.crosshair}/>
        <div className={s.hud}>
          <span>Терминалы <b>{read.length} / {stations.length}</b></span>
          <button onClick={pause}>{locked ? 'Esc' : 'Ⅱ'} &nbsp; Пауза</button>
        </div>
        {near !== -1 ? <button className={s.prompt} onClick={() => open(near)}>
          {touch ? 'Открыть' : '[ E ]'} &nbsp;{stations[near].number} / {stations[near].title}
        </button> : !touch && <div className={s.hints}>
          WASD · Движение　 Shift · Бег　 Пробел · Прыжок　 {locked ? 'Мышь' : 'Тяните мышью'} · Обзор
        </div>}
      </> : page === null && <>
        <header className={s.header}>
          <div className={s.brand}><img src="/mark.svg" width="48" height="28" alt=""/>wwwitch</div>
          <nav aria-label="Информация">
            <button onClick={() => open('resume')}>Резюме <Arrow diagonal/></button>
            <button onClick={() => open('contacts')}>Контакты <Arrow diagonal/></button>
          </nav>
        </header>
        <section className={s.hero}>
          <p className={s.role}><i/>Frontend Developer</p>
          <h1>Даниил<br/>Сытаев</h1>
          <div className={s.actions}>
            {failed ? <button className={s.primary} onClick={() => open('resume')}>Читать резюме <Arrow/></button>
            : <button className={s.primary} onClick={play} disabled={!ready}>
              {!ready ? 'Загрузка…' : mode === 'pause' ? 'Продолжить' : 'Войти в шахту'} <Arrow/>
            </button>}
            {!failed && <button className={s.help} onClick={() => open('controls')} disabled={!ready}>
              <svg width="23" height="16" viewBox="0 0 23 16" fill="none" stroke="currentColor" aria-hidden="true">
                <path d="M1 1h21v14H1zM6 11.5h11M4 5h2m2 0h2m2 0h2m2 0h2M4 8h2m2 0h2m2 0h2m2 0h2" strokeWidth="1.3"/>
              </svg> Управление
            </button>}
          </div>
          {failed && <p className={s.note}>3D-сцена недоступна. Все материалы есть в резюме.</p>}
        </section>
        <footer className={s.footer}>
          <button onClick={toggleAudio} className={s.audio} aria-pressed={!!audio} aria-label="Звук">
            <span className={s.wave} aria-hidden="true">{[5, 11, 19, 9, 15, 7, 12].map(h => <i key={h} style={{height: h}}/>)}</span>
            Звук <span>{audio ? 'Вкл' : 'Выкл'}</span>
          </button>
          <div className={s.sector}><i/> Шахта &nbsp;/&nbsp; Сектор {stations[Math.max(0,player.checkpoint - 1)].number}</div>
        </footer>
      </>}
      {page !== null && <Sheet page={page} open={open} touch={touch} paused={mode === 'pause'}
        close={() => setPage(null)} play={play} complete={read.length === stations.length}/>}
    </main>
  )
}
