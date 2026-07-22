import { useState } from 'react'
import Scene from '@/components/Scene/Scene'
import Menu from '@/components/Menu/Menu'
import type { MenuKey } from '@/menu'
import styles from './App.module.css'

export default function App() {
  const [focus, setFocus] = useState<MenuKey | null>(null)

  const handleSelect = (key: MenuKey) => {
    // Заглушки — сюда вешается роутинг/оверлеи конкретного приложения.
    console.info(`[menu] выбран пункт: ${key}`)
  }

  return (
    <div className={styles.app}>
      <Scene focus={focus} />

      <div className={styles.ui}>
        <h1 className={styles.logo}>wwwitch</h1>
        <Menu focus={focus} onFocus={setFocus} onSelect={handleSelect} />
      </div>

      <div className={styles.vignette} aria-hidden="true" />
    </div>
  )
}
