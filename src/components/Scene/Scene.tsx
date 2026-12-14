import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { PerspectiveCamera } from 'three'
import { buildShaft } from '@/shaft/architecture'
import { advanceTour, duration, tourView, usesTourCamera, type Mode } from '@/shaft/tour'
import { end, layerAt } from '@/shaft/route'
import { stepInWater, waterTransition, weather, type Weather } from '@/shaft/journey'
import { step, type Input, type Player } from '@/shaft/motion'
import type { Soundscape } from '@/shaft/audio'
import styles from './Scene.module.css'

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
  onReady: () => void
  onError: () => void
}

function Shaft({ mode, input, player, reduced, sound, onLayer, onFinish, tour, slider, hidden, onReady, onError }: Props) {
  const { scene, gl, size, setDpr } = useThree()
  const shaft = useRef<ReturnType<typeof buildShaft> | null>(null)
  const intro = useRef(1)
  const lastLayer = useRef(-1)
  const time = useRef(0)
  const previous = useRef<Weather | undefined>(undefined)
  const ready = useRef(false)

  useLayoutEffect(() => {
    setDpr(Math.min(.86, 800 / size.height, 1536 / size.width))
  }, [size.height, size.width, setDpr])

  useLayoutEffect(() => {
    const world = buildShaft()
    shaft.current = world
    scene.add(world.root)
    const canvas = gl.domElement
    canvas.addEventListener('webglcontextlost', onError)
    return () => {
      canvas.removeEventListener('webglcontextlost', onError)
      scene.remove(world.root)
      world.dispose()
    }
  }, [scene, gl, onError])

  useFrame(({ camera, size }, delta) => {
    if (!(camera instanceof PerspectiveCamera)) return
    if (hidden || mode === 'pause') return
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
    }
    const mobile = size.width < size.height
    const t = intro.current = mode === 'title' ? 1 : Math.max(0, intro.current - (reduced ? 1 : dt * 1.25))
    const blend = t * t * (3 - 2 * t)
    if (usesTourCamera(mode, tour.source)) {
      tour.time = advanceTour(tour.time, Math.min(.5, delta), mode, hidden)
      if (slider.current) slider.current.value = String(tour.time)
      const view = tourView(tour.time, reduced)
      camera.position.set(view.x, view.y, -view.s)
      camera.rotation.set(view.pitch, view.yaw, 0, 'YXZ')
      if (mode === 'tour' && tour.time >= duration) onFinish()
    } else {
      const breath = reduced ? 0 : .004 * Math.sin(time.current * .41)
      const bob = reduced ? 0 : Math.sin(player.travel / 1.95 * Math.PI) * .026
      camera.position.set(
        player.x - blend * (mobile ? .6 : 1.2),
        1.7 + player.y + bob + blend * .16,
        player.z + blend * 1.7,
      )
      camera.rotation.set(
        input.pitch * (1 - blend) + ((mobile ? .18 : .065) + breath) * blend,
        input.yaw * (1 - blend) + (mobile ? -.04 : .17) * blend, 0, 'YXZ',
      )
    }
    const fov = 74 + blend * (mobile ? -2 : -10)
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
    const atmosphere = weather(s, y, time.current, reduced, x)
    const transition = waterTransition(previous.current, atmosphere, tour.seek)
    if (transition && transition !== 'cut') sound.splash(transition)
    previous.current = atmosphere
    tour.seek = false
    shaft.current?.update(reduced ? 0 : time.current, gl.domElement.height, reduced, atmosphere, transition === 'cut')
    sound.update(atmosphere)
    if (!ready.current) {
      ready.current = true
      onReady()
    }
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
      frameloop={props.hidden || props.mode === 'pause' || (props.reduced && props.mode === 'title') ? 'demand' : 'always'}
      camera={{ near: .045, far: 550, fov: 62 }}
      gl={{ antialias: false, alpha: false, powerPreference: 'high-performance' }}
      flat
    >
      <Shaft {...props} />
    </Canvas>
  )
}
