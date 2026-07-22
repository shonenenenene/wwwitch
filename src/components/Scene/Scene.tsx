import { Suspense, useCallback, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { ContactShadows } from '@react-three/drei'
import type { MenuKey } from '@/menu'
import Character, { type Measurements } from './Character'
import CameraRig from './CameraRig'
import styles from './Scene.module.css'

type SceneProps = {
  focus: MenuKey | null
}

/**
 * Доля от «настоящего» разрешения канваса: PS1 рендерил в 240–480 строк
 * на любом экране. Канвас в CSS остаётся на весь вьюпорт, а буфер рендера —
 * в разы меньше; апскейл до реального размера отдаёт CSS `image-rendering:
 * pixelated` в Scene.module.css, что и даёт крупные квадратные пиксели
 * вместо смазанного увеличения.
 */
const PIXEL_SCALE = 0.32

export default function Scene({ focus }: SceneProps) {
  const [measurements, setMeasurements] = useState<Measurements | null>(null)
  const handleMeasured = useCallback((value: Measurements) => setMeasurements(value), [])

  return (
    <Canvas
      className={styles.canvas}
      shadows
      dpr={PIXEL_SCALE}
      camera={{ position: [0, 1, -4], fov: 40, near: 0.1, far: 100 }}
      gl={{ antialias: false }}
    >
      <color attach="background" args={['#0b0a12']} />
      <fog attach="fog" args={['#0b0a12', 2.4, 7]} />

      <ambientLight intensity={0.5} />

      {/* Ключевой свет спереди-слева: персонаж смотрит в -Z, поэтому и свет там же. */}
      <directionalLight
        position={[-2.5, 4, -3.5]}
        intensity={2.6}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-3}
        shadow-camera-right={3}
        shadow-camera-top={4}
        shadow-camera-bottom={-1}
        shadow-bias={-0.0005}
      />
      {/* Контровой свет из-за спины — отбивает силуэт от фона.
          Держим слабым: на ракурсе «выход» он становится основным
          и на большей интенсивности заливает спину сплошным пурпуром. */}
      <spotLight
        position={[3, 3.5, 4]}
        angle={0.7}
        penumbra={0.8}
        intensity={14}
        color="#b57cff"
      />
      {/* Нейтральная подсветка сзади — чтобы со спины читался материал, а не только контровой. */}
      <directionalLight position={[1.5, 3, 3.5]} intensity={1.1} color="#cfd6ff" />
      <pointLight position={[3, 1.2, -2]} intensity={8} color="#4de1ff" />

      <Suspense fallback={null}>
        <Character onMeasured={handleMeasured} />
        <ContactShadows
          position={[0, 0.01, 0]}
          opacity={0.65}
          scale={8}
          blur={2.4}
          far={4}
          color="#000000"
        />
      </Suspense>

      <CameraRig focus={focus} measurements={measurements} />
    </Canvas>
  )
}
