import { useEffect, useLayoutEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { PerspectiveCamera } from 'three'
import { buildShaft } from '@/shaft/architecture'
import { nearby, step, type Input, type Player } from '@/shaft/motion'
import type { Soundscape } from '@/shaft/audio'
import styles from './Scene.module.css'

type Props = {
  mode: 'title' | 'play' | 'pause'
  hidden: boolean
  input: Input
  player: Player
  sound: Soundscape
  reduced: boolean
  onNearby: (index: number) => void
  onReady: () => void
  onError: () => void
}

function Shaft({ mode, input, player, reduced, sound, onNearby, onReady, onError }: Props) {
  const { scene, gl, size, setDpr } = useThree()
  const shaft = useRef<ReturnType<typeof buildShaft> | null>(null)
  const intro = useRef(1)
  const lastStation = useRef(-1)
  const time = useRef(0)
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
    const dt = Math.min(delta, .1)
    time.current += dt
    shaft.current?.update(time.current, gl.domElement.height, reduced)
    if (mode === 'play') {
      const wasGrounded = player.grounded
      const travel = player.travel
      const count = Math.ceil(dt * 120)
      let fell = false
      for (let i = 0; i < count; i++) {
        if (step(player, input, dt / count)) fell = true
      }
      if (!fell && !wasGrounded && player.grounded) sound.step(true)
      else if (Math.floor(player.travel / 1.95) > Math.floor(travel / 1.95)) sound.step()
      const index = nearby(player)
      if (lastStation.current !== index) {
        lastStation.current = index
        onNearby(index)
      }
    }
    const mobile = size.width < size.height
    const t = intro.current = mode === 'title' ? 1 : Math.max(0, intro.current - (reduced ? 1 : dt * 1.65))
    const blend = t * t * (3 - 2 * t)
    const yaw = mobile ? .01 : .17
    const breath = reduced ? 0 : .004 * Math.sin(time.current * .41)
    const bob = reduced || !player.grounded ? 0 : Math.sin(player.travel * Math.PI / 1.95) * .026
    camera.position.set(
      player.x - blend * (mobile ? 1 : 2.4),
      1.71 + player.y + bob + blend * .54,
      player.z + blend * 1.7,
    )
    camera.rotation.set(
      input.pitch * (1 - blend) + (.112 + breath) * blend,
      input.yaw * (1 - blend) + yaw * blend, 0, 'YXZ',
    )
    const fov = 74 + blend * (mobile ? -2 : -12)
    if (camera.fov !== fov) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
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
