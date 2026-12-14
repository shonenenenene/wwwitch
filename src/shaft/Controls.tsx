import { useEffect, useRef, type PointerEvent } from 'react'
import { type Input } from './motion'
import s from '../App.module.css'

export function useMovement(input: Input, playing: boolean) {
  useEffect(() => {
    if (!playing) return
    const keys = new Set<string>()
    const has = (key: string) => Number(keys.has(key))
    const keyboard = (ev: KeyboardEvent) => {
      if (ev.ctrlKey || ev.altKey || ev.metaKey) return
      if (ev.type === 'keydown') keys.add(ev.code)
      else keys.delete(ev.code)
      input.side = has('KeyD') - has('KeyA')
      input.forward = has('KeyW') - has('KeyS') + has('ArrowUp') - has('ArrowDown')
      input.run = !!(has('ShiftLeft') || has('ShiftRight'))
      if (ev.code === 'Space') {
        ev.preventDefault()
        if (!ev.repeat && ev.type === 'keydown') input.jump = true
      }
      if (ev.type === 'keydown' && ev.code.startsWith('Arrow')) {
        input.yaw += .09 * (has('ArrowLeft') - has('ArrowRight'))
      }
    }
    const mouse = (ev: MouseEvent) => {
      if (document.pointerLockElement) turn(input, ev.movementX, ev.movementY, .0023)
    }
    window.addEventListener('keydown', keyboard)
    window.addEventListener('keyup', keyboard)
    window.addEventListener('mousemove', mouse)
    return () => {
      window.removeEventListener('keydown', keyboard)
      window.removeEventListener('keyup', keyboard)
      window.removeEventListener('mousemove', mouse)
      input.forward = input.side = 0
      input.run = input.jump = false
    }
  }, [input, playing])
}

function turn(input: Input, dx: number, dy: number, factor: number) {
  input.yaw -= dx * factor
  input.pitch = Math.min(1.48, Math.max(-1.48, input.pitch - dy * factor))
}

export function Controls({ input, touch, lockMouse }: { input: Input; touch: boolean; lockMouse: () => void }) {
  const view = useRef({ id: -1, x: 0, y: 0 })
  const pad = useRef({ id: -1, x: 0, y: 0 })

  function move(ev: PointerEvent<HTMLDivElement>) {
    if (ev.pointerId !== pad.current.id) return
    const x = ev.clientX - pad.current.x, y = ev.clientY - pad.current.y
    const factor = Math.max(34, Math.hypot(x, y))
    input.forward = -y / factor
    input.side = x / factor
    input.run = factor > 42
    ev.currentTarget.style.setProperty('--dx', (x * 34 / factor) + 'px')
    ev.currentTarget.style.setProperty('--dy', (y * 34 / factor) + 'px')
  }

  return <>
    <div className={s.look} onPointerDown={ev => {
      if (document.pointerLockElement) return
      ev.currentTarget.setPointerCapture(ev.pointerId)
      view.current = { id: ev.pointerId, x: ev.clientX, y: ev.clientY }
      if (ev.pointerType === 'mouse' && ev.button === 0) lockMouse()
    }} onPointerMove={ev => {
      const v = view.current
      if (v.id !== ev.pointerId || document.pointerLockElement) return
      turn(input, ev.clientX - v.x, ev.clientY - v.y, .005)
      v.x = ev.clientX
      v.y = ev.clientY
    }} onLostPointerCapture={() => { view.current.id = -1 }} />
    {touch && <>
      <div className={s.pad} aria-label="Движение" onPointerDown={ev => {
        ev.currentTarget.setPointerCapture(ev.pointerId)
        const r = ev.currentTarget.getBoundingClientRect()
        pad.current = { id: ev.pointerId, x: r.x + r.width / 2, y: r.y + r.height / 2 }
        move(ev)
      }} onPointerMove={move} onLostPointerCapture={ev => {
        pad.current.id = -1
        input.forward = input.side = 0
        input.run = false
        ev.currentTarget.removeAttribute('style')
      }} />
      <button className={s.jump} onPointerDown={() => { input.jump = true }} aria-label="Прыгнуть">↑</button>
    </>}
  </>
}
