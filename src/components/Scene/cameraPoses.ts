import type { MenuKey } from '@/menu'
import type { Measurements } from './Character'

export type CameraPose = {
  px: number
  py: number
  pz: number
  tx: number
  ty: number
  tz: number
  fov: number
}

export type PoseKey = MenuKey | 'default' | 'intro'

/**
 * Модель стоит ногами в нуле и смотрит в сторону -Z.
 * Проверено по геометрии: меш визора (он на лице) смещён в -Z относительно тела.
 * Если подставите модель, развёрнутую лицом к +Z, поменяйте на 1.
 */
const FRONT = -1

/**
 * Ракурсы считаются от реальных замеров модели, а не от магических чисел:
 * рост берётся из bounding box, крупный план — от кости головы в текущей позе.
 * Поэтому смена персонажа не ломает кадрирование.
 */
export function buildPoses({ height: h, headX, headY, headZ }: Measurements): Record<PoseKey, CameraPose> {
  // Кость головы сидит у основания черепа — визуальный центр головы выше.
  const faceY = headY + h * 0.05

  return {
    // Стартовый кадр: камера подальше, потом «наезжает» в default.
    intro: {
      px: 0,
      py: h * 0.86,
      pz: FRONT * h * 3.4,
      tx: 0,
      ty: h * 0.5,
      tz: 0,
      fov: 34,
    },
    // Покой: персонаж в полный рост, спереди, камера чуть ниже середины.
    default: {
      px: 0,
      py: h * 0.52,
      pz: FRONT * h * 1.85,
      tx: 0,
      ty: h * 0.5,
      tz: 0,
      fov: 40,
    },
    // «Обо мне»: голова крупно, лёгкий ракурс в три четверти.
    about: {
      px: headX + h * 0.16,
      py: faceY + h * 0.03,
      pz: headZ + FRONT * h * 0.6,
      tx: headX,
      ty: faceY,
      tz: headZ,
      fov: 30,
    },
    // «Настройки»: взгляд сверху.
    settings: {
      px: 0,
      py: h * 1.55,
      pz: FRONT * h * 0.5,
      tx: 0,
      ty: h * 0.5,
      tz: 0,
      fov: 40,
    },
    // «Выход»: со спины, персонаж как будто уходит от нас.
    exit: {
      px: 0,
      py: h * 0.58,
      pz: -FRONT * h * 1.7,
      tx: 0,
      ty: h * 0.5,
      tz: 0,
      fov: 40,
    },
  }
}
