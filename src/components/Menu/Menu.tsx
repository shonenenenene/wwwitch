import { useEffect, useRef } from 'react'
import { animate, stagger } from 'animejs'
import { MENU_ITEMS, type MenuKey } from '@/menu'
import styles from './Menu.module.css'

type MenuProps = {
  focus: MenuKey | null
  onFocus: (key: MenuKey | null) => void
  onSelect: (key: MenuKey) => void
}

export default function Menu({ focus, onFocus, onSelect }: MenuProps) {
  const listRef = useRef<HTMLUListElement>(null)

  useEffect(() => {
    const list = listRef.current
    if (!list) return

    const animation = animate(list.querySelectorAll('li'), {
      x: [-40, 0],
      opacity: [0, 1],
      duration: 900,
      delay: stagger(90, { start: 400 }),
      ease: 'outExpo',
    })

    return () => {
      animation.revert()
    }
  }, [])

  return (
    <nav className={styles.menu} aria-label="Главное меню">
      <ul className={styles.list} ref={listRef} onPointerLeave={() => onFocus(null)}>
        {MENU_ITEMS.map((item) => (
          <li key={item.key} className={styles.row}>
            <button
              type="button"
              className={styles.item}
              data-active={focus === item.key}
              onPointerEnter={() => onFocus(item.key)}
              onFocus={() => onFocus(item.key)}
              onBlur={() => onFocus(null)}
              onClick={() => onSelect(item.key)}
            >
              <span className={styles.bar} aria-hidden="true" />
              <span className={styles.label}>{item.label}</span>
              <span className={styles.hint}>{item.hint}</span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}
