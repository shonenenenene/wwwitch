import { useEffect, useLayoutEffect, useRef } from 'react'
import { useAnimations, useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { Box3, Mesh, MeshStandardMaterial, Vector3, type Group, type Object3D } from 'three'
import { applyPS1Material, applyPS1TextureFiltering } from './ps1'

const MODEL_URL = '/models/character.glb'

/** Сколько ждём, прежде чем мерить: idle должен вывести скелет из bind-позы. */
const SETTLE_SECONDS = 0.6

export type Measurements = {
  /** Рост модели в юнитах. */
  height: number
  /** Мировая позиция кости головы — по ней строится крупный план. */
  headX: number
  headY: number
  headZ: number
}

type CharacterProps = {
  onMeasured: (measurements: Measurements) => void
}

export default function Character({ onMeasured }: CharacterProps) {
  const group = useRef<Group>(null)
  const head = useRef<Object3D | null>(null)
  const elapsed = useRef(0)
  const done = useRef(false)

  const { scene, animations } = useGLTF(MODEL_URL)
  const { actions } = useAnimations(animations, group)

  useLayoutEffect(() => {
    scene.traverse((child) => {
      if (child instanceof Mesh) {
        child.castShadow = true
        child.receiveShadow = true
        // Скиннинг + frustum culling по bind-позе даёт ложные пропадания меша.
        child.frustumCulled = false

        const materials = Array.isArray(child.material) ? child.material : [child.material]
        for (const material of materials) {
          if (!(material instanceof MeshStandardMaterial)) continue
          applyPS1Material(material)
          applyPS1TextureFiltering(material.map)
          applyPS1TextureFiltering(material.normalMap)
        }
      }
      // GLTFLoader вычищает ':' из имён, так что 'mixamorig:Head' → 'mixamorigHead'.
      if (!head.current && /head$/i.test(child.name)) head.current = child
    })
  }, [scene])

  useEffect(() => {
    const idle = actions.Idle
    if (!idle) return

    idle.reset().fadeIn(0.6).play()
    return () => {
      idle.fadeOut(0.3)
    }
  }, [actions])

  useFrame((_state, delta) => {
    if (done.current) return

    elapsed.current += delta
    if (elapsed.current < SETTLE_SECONDS) return
    done.current = true

    const box = new Box3().setFromObject(scene)
    const height = box.max.y - box.min.y
    const headPosition = head.current
      ? head.current.getWorldPosition(new Vector3())
      : new Vector3(0, height * 0.86, 0)

    onMeasured({
      height,
      headX: headPosition.x,
      headY: headPosition.y,
      headZ: headPosition.z,
    })
  })

  return (
    <group ref={group} dispose={null}>
      <primitive object={scene} />
    </group>
  )
}

useGLTF.preload(MODEL_URL)
