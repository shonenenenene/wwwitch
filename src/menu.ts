export type MenuKey = 'about' | 'settings' | 'exit'

export type MenuItem = {
  key: MenuKey
  label: string
  hint: string
}

export const MENU_ITEMS: readonly MenuItem[] = [
  { key: 'about', label: 'Обо мне', hint: 'крупный план' },
  { key: 'settings', label: 'Настройки', hint: 'вид сверху' },
  { key: 'exit', label: 'Выход', hint: 'со спины' },
]
