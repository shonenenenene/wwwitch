import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { animate } from 'animejs'
import { PerspectiveCamera } from 'three'
import type { MenuKey } from '@/menu'
import type { Measurements } from './Character'
import { buildPoses, type CameraPose } from './cameraPoses'

type CameraRigProps = {
  focus: MenuKey | null
  /** Замеры модели; пока не готовы — null, риг простаивает. */
  measurements: Measurements | null
}

export default function CameraRig({ focus, measurements }: CameraRigProps) {
  const camera = useThree((state) => state.camera)
  const pose = useRef<CameraPose | null>(null)

  useEffect(() => {
    if (!measurements) return

    const poses = buildPoses(measurements)
    const target = poses[focus ?? 'default']

    if (!pose.current) {
      // Первый кадр: ставим камеру в intro и делаем кинематографичный наезд.
      pose.current = { ...poses.intro }
      animate(pose.current, { ...target, duration: 1800, ease: 'outExpo' })
      return
    }

    // anime.js по умолчанию заменяет конфликтующие твины,
    // поэтому быстрые перемещения мыши между пунктами не копятся.
    animate(pose.current, { ...target, duration: 1100, ease: 'inOutQuad' })
  }, [focus, measurements])

  useFrame(() => {
    const p = pose.current
    if (!p) return

    camera.position.set(p.px, p.py, p.pz)
    camera.lookAt(p.tx, p.ty, p.tz)

    if (camera instanceof PerspectiveCamera && camera.fov !== p.fov) {
      camera.fov = p.fov
      camera.updateProjectionMatrix()
    }
  })

  return null
}
