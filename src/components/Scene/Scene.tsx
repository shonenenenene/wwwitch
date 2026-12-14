import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { PerspectiveCamera } from 'three'
import { buildShaft } from '@/shaft/architecture'
import { buildRooftop } from '@/intro/rooftop'
import { landingDuration } from '@/intro/flight'
import { advanceTour, duration, tourView, usesTourCamera, type Mode } from '@/shaft/tour'
import { end, layerAt } from '@/shaft/route'
import { nearby } from '@/shaft/home'
import { stepInWater, waterTransition, weather, type Weather } from '@/shaft/journey'
import { step, type Input, type Player } from '@/shaft/motion'
import type { Soundscape } from '@/shaft/audio'
import styles from './Scene.module.css'

const manualFrames = import.meta.env.DEV && location.search === '?test'

type Props = {
  mode: Mode
  slider: RefObject<HTMLInputElement | null>
  tour: { time: number, source: 'play' | 'tour', seek: boolean }
  onFinish: () => void
  hidden: boolean
  input: Input
  player: Player
  sound: Soundscape
  reduced: boolean
  onLayer: (index: number) => void
  onNearby: (item: ReturnType<typeof nearby>) => void
  onReady: () => void
  found: boolean
  onFound: () => void
  onLanded: () => void
  onError: () => void
}

function Shaft({ mode, input, player, reduced, sound, onLayer, onNearby, onFinish, tour, slider, hidden, onReady, onError, found, onFound, onLanded }: Props) {
  const { scene, gl, size, setDpr, camera, clock, advance, invalidate } = useThree()
  const shaft = useRef<ReturnType<typeof buildShaft> | null>(null)
  const rooftop = useRef<ReturnType<typeof buildRooftop> | null>(null)
  const flight = useRef(0)
  const landing = useRef(0)
  const lastLayer = useRef(-1)
  const lastItem = useRef<ReturnType<typeof nearby>>(null)
  const time = useRef(0)
  const previous = useRef<Weather | undefined>(undefined)
  const ready = useRef(false)

  // И пауза, и остановившийся дрон рисуются по запросу. Возврат в меню
  // требует одного нового кадра, даже если размеры окна не менялись.
  useLayoutEffect(() => {
    if (mode === 'title' && !hidden && !manualFrames) invalidate()
  }, [mode, hidden, invalidate])

  // В режиме проверки Playwright продвигает те же кадры, что и обычный рендер.
  useEffect(() => {
    if (!manualFrames) return
    const debug = window as Window & { advanceTime?: (ms: number) => void, render_game_to_text?: () => string }
    debug.advanceTime = ms => {
      const count = Math.max(1, Math.ceil(ms / 100))
      for (let i = 0; i < count; i++) advance(clock.elapsedTime + ms / count / 1000)
    }
    debug.render_game_to_text = () => JSON.stringify({
      mode, layer: lastLayer.current, axes: 'metres, +Y up, -Z forward', flight: flight.current,
      eye: camera.position.toArray(), player: tour.source === 'play' ? player : undefined,
      nearby: mode === 'play' ? nearby(player.x, player.z) : null,
      panel: document.querySelector('dialog[open] h2')?.textContent,
      tour: tour.time, lift: previous.current?.descent, gate: previous.current?.gate,
    })
    if (!ready.current) debug.advanceTime(0)
    return () => {
      delete debug.advanceTime
      delete debug.render_game_to_text
    }
  }, [advance, camera, clock, mode, player, tour])

  useLayoutEffect(() => {
    setDpr(Math.min(.86, 800 / size.height, 1536 / size.width))
  }, [size.height, size.width, setDpr])

  useLayoutEffect(() => {
    const world = buildShaft()
    const roof = buildRooftop()
    rooftop.current = roof
    shaft.current = world
    world.root.visible = false
    scene.add(world.root, roof.root)
    const canvas = gl.domElement
    canvas.addEventListener('webglcontextlost', onError)
    return () => {
      canvas.removeEventListener('webglcontextlost', onError)
      scene.remove(world.root, roof.root)
      roof.dispose()
      world.dispose()
    }
  }, [scene, gl, onError])

  useFrame(({ camera, size }, delta) => {
    if (!(camera instanceof PerspectiveCamera)) return
    if (hidden || mode === 'pause') return
    const roof = rooftop.current, world = shaft.current
    if (!roof || !world) return
    roof.root.visible = mode === 'title' || mode === 'landing'
    world.root.visible = !roof.root.visible
    if (roof.root.visible) {
      scene.background = roof.sky
      if (mode === 'landing') {
        landing.current += Math.min(delta, .1)
        roof.frame(camera, size.width, size.height, flight.current, true, landing.current)
        if (reduced || landing.current >= landingDuration) onLanded()
        return
      }
      landing.current = 0
      if (ready.current && !found) flight.current += Math.min(delta, .25)
      const detected = roof.frame(camera, size.width, size.height, flight.current, reduced || found)
      if (!found && detected) onFound()
      if (!ready.current) {
        ready.current = true
        onReady()
      }
      return
    }
    if (camera.view?.enabled) {
      scene.background = null
      camera.clearViewOffset()
      lastItem.current = null
      previous.current = undefined
    }
    const dt = Math.min(delta, .1)
    time.current += dt
    if (mode === 'play') {
      const wasGrounded = player.grounded
      const travel = player.travel
      const count = Math.ceil(dt * 120)
      let fell = false
      for (let i = 0; i < count; i++) {
        if (step(player, input, dt / count)) fell = true
      }
      const landed = !wasGrounded && player.grounded
      if (!fell && (landed || Math.floor(player.travel / 1.95) > Math.floor(travel / 1.95))) {
        const splash = stepInWater(player.x, player.y, player.z)
        sound.step(landed, splash)
        if (splash && !reduced) shaft.current?.ripple(player.x, player.z, landed)
      }
      if (-player.z >= end && player.grounded) onFinish()
      const item = nearby(player.x, player.z)
      if (item !== lastItem.current) {
        lastItem.current = item
        onNearby(item)
      }
    }
    let liftProgress = player.liftProgress
    if (usesTourCamera(mode, tour.source)) {
      tour.time = advanceTour(tour.time, Math.min(.5, delta), mode, hidden)
      if (slider.current) slider.current.value = String(tour.time)
      const view = tourView(tour.time, reduced)
      liftProgress = view.liftProgress
      camera.position.set(view.x, view.y, -view.s)
      camera.rotation.set(view.pitch, view.yaw, 0, 'YXZ')
      if (mode === 'tour' && tour.time >= duration) onFinish()
    } else {
      const bob = reduced ? 0 : Math.sin(player.travel / 1.95 * Math.PI) * .026
      camera.position.set(player.x, 1.7 + player.y + bob, player.z)
      camera.rotation.set(input.pitch, input.yaw, 0, 'YXZ')
    }
    const fov = 74
    if (camera.fov !== fov) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
    const { x, y, z } = camera.position
    const s = -z
    const layer = layerAt(s, y, x)
    if (lastLayer.current !== layer) {
      lastLayer.current = layer
      onLayer(layer)
    }
    const atmosphere = weather(s, y, time.current, reduced, x, liftProgress)
    const transition = waterTransition(previous.current, atmosphere, tour.seek)
    if (transition && transition !== 'cut') sound.splash(transition)
    const openingGate = transition !== 'cut' && previous.current?.gate === 0 && atmosphere.gate > 0
    sound.update(atmosphere, openingGate)
    previous.current = atmosphere
    tour.seek = false
    shaft.current?.update(reduced ? 0 : time.current, gl.domElement.height, reduced, atmosphere, transition === 'cut')
  })
  return null
}

// Проверка до Canvas позволяет показать текстовый вариант даже при отказе драйвера.
function supportsWebGL() {
  const probe = document.createElement('canvas').getContext('webgl2')
  probe?.getExtension('WEBGL_lose_context')?.loseContext()
  return !!probe
}
const supported = supportsWebGL()

export default function Scene(props: Props) {
  const { onError } = props
  useEffect(() => {
    if (!supported) onError()
  }, [onError])
  if (!supported) return null
  return (
    <Canvas className={styles.canvas}
      dpr={.86}
      frameloop={manualFrames ? 'never' : props.hidden || props.mode === 'pause' || (props.found && props.mode === 'title') ? 'demand' : 'always'}
      camera={{ near: .045, far: 550, fov: 62 }}
      gl={{ antialias: false, alpha: false, powerPreference: 'high-performance' }}
      flat
    >
      <Shaft {...props} />
    </Canvas>
  )
}
