import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { type Input } from './motion'
import { captionMaxTapMs } from './captionLane'
import { turnInspection, type InspectionView } from './inspectionInput'
import { pick, useLanguage } from '../i18n'
import s from '../App.module.css'

export function useMovement(input: Input, playing: boolean) {
  useEffect(() => {
    if (!playing) return
    const keys = new Set<string>()
    const has = (key: string) => Number(keys.has(key))
    const keyboard = (ev: KeyboardEvent) => {
      if (ev.type === 'keydown') {
        if (ev.ctrlKey || ev.altKey || ev.metaKey || ev.defaultPrevented) return
        const target = ev.target
        if (target instanceof HTMLElement && (target.isContentEditable ||
          target.closest('button,input,textarea,select,a[href],[role="button"]'))) return
        keys.add(ev.code)
      } else if (!keys.delete(ev.code)) return
      input.side = has('KeyD') - has('KeyA')
      input.forward = has('KeyW') - has('KeyS') + has('ArrowUp') - has('ArrowDown')
      input.vertical = has('Space') - has('KeyC')
      input.run = !!(has('ShiftLeft') || has('ShiftRight'))
      if (ev.code === 'Space' && ev.type === 'keydown') {
        ev.preventDefault()
        if (!ev.repeat) input.jump = true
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
      input.vertical = 0
    }
  }, [input, playing])
}

function turn(input: Input, dx: number, dy: number, factor: number) {
  input.yaw -= dx * factor
  input.pitch = Math.min(1.48, Math.max(-1.48, input.pitch - dy * factor))
}

function SwimButtons({input}: {input: Input}) {
  // Кнопка-переключатель оставляет свободным второй палец для обзора.
  const language=useLanguage()
  const [boost, setBoost] = useState(false)
  const release=(direction:number)=>{if(input.vertical===direction)input.vertical=0}
  useEffect(() => () => {
    input.waterBoost = false
    input.vertical = 0
  }, [input])

  return <>
    {[1, -1].map(direction =>
      <button key={direction} className={s.jump} type="button" aria-label={direction > 0 ? pick(language,'Всплыть','Ascend') : pick(language,'Погрузиться','Descend')}
        style={direction > 0 ? {transform: 'translateY(-78px)'} : undefined}
        onPointerDown={ev => {
          ev.currentTarget.setPointerCapture(ev.pointerId)
          input.vertical = direction
        }}
        onPointerUp={()=>release(direction)} onPointerCancel={()=>release(direction)}
        onLostPointerCapture={()=>release(direction)}>
        {direction > 0 ? '↑' : '↓'}
      </button>
    )}
    <button className={s.jump} type="button" aria-label={pick(language,'Полная тяга','Full thrust')} aria-pressed={boost}
      style={{
        right: 'calc(var(--control-right) + 78px)', transform: 'translateY(-8px)', width: 52, height: 52,
        display: 'grid', placeItems: 'center', borderColor: boost ? 'var(--orange)' : undefined,
        background: boost ? 'var(--orange)' : undefined, color: boost ? 'var(--bg)' : undefined,
      }}
      onClick={() => {
        input.waterBoost = !boost
        setBoost(!boost)
      }}>
      <svg viewBox="0 0 24 24" width="26" height="26" stroke="currentColor" strokeWidth="2" fill="none" aria-hidden="true">
        <path d="M4 13l8-8 8 8M4 20l8-8 8 8"/>
      </svg>
    </button>
  </>
}

function ViewSurface({turnView,lockMouse,onTap,onTapStart}:{turnView:(dx:number,dy:number,factor:number)=>void;lockMouse?:()=>void;onTap?:(primary:boolean)=>void;onTapStart?:()=>void}) {
  const view=useRef({id:-1,x:0,y:0,travel:0})
  function release(ev:PointerEvent<HTMLDivElement>){
    if(view.current.id===ev.pointerId)view.current.id=-1
  }
  return <div className={s.look} data-view-surface="" onPointerDown={ev=>{
    if((document.pointerLockElement && ev.pointerType==='mouse') || (!onTap&&ev.button!==0) || view.current.id!==-1)return
    ev.currentTarget.setPointerCapture(ev.pointerId)
    view.current={id:ev.pointerId,x:ev.clientX,y:ev.clientY,travel:0}
    onTapStart?.()
    if(onTap&&ev.button!==0)ev.preventDefault()
    if(ev.pointerType==='mouse')lockMouse?.()
  }} onPointerMove={ev=>{
    const v=view.current
    if(v.id!==ev.pointerId || (document.pointerLockElement && ev.pointerType==='mouse'))return
    const dx=ev.clientX-v.x,dy=ev.clientY-v.y
    v.travel+=Math.hypot(dx,dy)
    turnView(dx,dy,.005)
    v.x=ev.clientX; v.y=ev.clientY
  }} onPointerUp={ev=>{
    if(view.current.id!==ev.pointerId)return
    release(ev)
    if(view.current.travel<7)onTap?.(ev.button===0)
  }} onPointerCancel={release} onLostPointerCapture={release}
  onContextMenu={onTap?ev=>ev.preventDefault():undefined}/>
}

export function InspectionLook({view,onExit,getCaption,onSkipCaption}:{view:InspectionView;onExit:()=>void;getCaption:(press?:boolean)=>number|null;onSkipCaption:(id:number)=>boolean}) {
  const gesture=useRef<{line:number|null;at:number}|null>(null)
  const start=()=>{gesture.current={line:getCaption(true),at:performance.now()}}
  const finish=(primary:boolean)=>{
    const tap=gesture.current;gesture.current=null
    if(!tap || performance.now()-tap.at>captionMaxTapMs)return
    if(primary && (tap.line!==null || getCaption()!==null)){
      if(tap.line!==null && tap.line>=0)onSkipCaption(tap.line)
      return
    }
    onExit()
  }
  useEffect(()=>{
    let clickDistance:number|null=null
    let clickButton=-1
    const down=(ev:MouseEvent)=>{
      if(document.pointerLockElement){clickDistance=0;clickButton=ev.button;start()}
    }
    const up=(ev:MouseEvent)=>{
      if(ev.button!==clickButton)return
      const tap=document.pointerLockElement && clickDistance!==null && clickDistance<7
      clickDistance=null;clickButton=-1
      if(tap)finish(ev.button===0)
    }
    const context=(e:MouseEvent)=>{if(document.pointerLockElement)e.preventDefault()}
    const mouse=(ev:MouseEvent)=>{
      if(document.pointerLockElement){
        if(clickDistance!==null)clickDistance+=Math.hypot(ev.movementX,ev.movementY)
        turnInspection(view,ev.movementX,ev.movementY,.0023)
      }
    }
    const key=(ev:KeyboardEvent)=>{
      if(ev.ctrlKey || ev.altKey || ev.metaKey || ev.defaultPrevented)return
      const x=Number(ev.code==='ArrowRight')-Number(ev.code==='ArrowLeft')
      const y=Number(ev.code==='ArrowDown')-Number(ev.code==='ArrowUp')
      if(x||y){ev.preventDefault();turnInspection(view,x,y,.045)}
    }
    window.addEventListener('mousemove',mouse)
    window.addEventListener('mousedown',down)
    window.addEventListener('mouseup',up)
    window.addEventListener('contextmenu',context)
    window.addEventListener('keydown',key)
    return ()=>{
      window.removeEventListener('mousemove',mouse)
      window.removeEventListener('mousedown',down)
      window.removeEventListener('mouseup',up)
      window.removeEventListener('contextmenu',context)
      window.removeEventListener('keydown',key)
    }
  },[view,onExit,onSkipCaption,getCaption])
  return <ViewSurface onTapStart={start} onTap={finish} turnView={(dx,dy,factor)=>turnInspection(view,dx,dy,factor)}/>
}

export function Controls({ input, touch, swimming=false, lockMouse }: { input: Input; touch: boolean; swimming?: boolean; lockMouse: () => void }) {
  const language=useLanguage()
  const pad = useRef({ id: -1, x: 0, y: 0 })

  useEffect(() => {
    if (swimming && pad.current.id !== -1) input.run = false
  }, [input, swimming])
  useEffect(()=>{
    // If a hardware key takes over while the thumb is still down, release the
    // stick BEFORE useMovement handles that key; never leave phantom movement.
    const clear=()=>{
      if(pad.current.id===-1)return
      pad.current.id=-1
      input.forward=input.side=0;input.run=false
    }
    const hardware=(ev:globalThis.PointerEvent)=>{if(ev.pointerType==='mouse')clear()}
    window.addEventListener('keydown',clear,true)
    window.addEventListener('pointerdown',hardware,true)
    return ()=>{
      window.removeEventListener('keydown',clear,true)
      window.removeEventListener('pointerdown',hardware,true)
      clear()
    }
  },[input,touch])

  function release(ev:PointerEvent<HTMLDivElement>){
    if(ev.pointerId!==pad.current.id)return
    pad.current.id=-1
    input.forward=input.side=0
    input.run=false
    delete ev.currentTarget.dataset.active
    ev.currentTarget.removeAttribute('style')
  }
  function move(ev: PointerEvent<HTMLDivElement>) {
    if (ev.pointerId !== pad.current.id) return
    const x = ev.clientX - pad.current.x, y = ev.clientY - pad.current.y
    const factor = Math.max(34, Math.hypot(x, y))
    input.forward = -y / factor
    input.side = x / factor
    input.run = !swimming && factor > 42
    ev.currentTarget.style.setProperty('--dx', (x * 34 / factor) + 'px')
    ev.currentTarget.style.setProperty('--dy', (y * 34 / factor) + 'px')
  }

  return <>
    <ViewSurface turnView={(dx,dy,factor)=>turn(input,dx,dy,factor)} lockMouse={lockMouse}/>
    {touch && <>
      <div className={s.pad} data-joystick="" aria-label={pick(language,'Движение','Move')} onPointerDown={ev => {
        if(pad.current.id!==-1 || ev.pointerType==='mouse')return
        ev.currentTarget.setPointerCapture(ev.pointerId)
        ev.currentTarget.dataset.active='true'
        const r = ev.currentTarget.getBoundingClientRect()
        pad.current = { id: ev.pointerId, x: r.x + r.width / 2, y: r.y + r.height / 2 }
        move(ev)
      }} onPointerMove={move} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release} />
      {swimming ? <SwimButtons input={input}/> : <button className={s.jump} onPointerDown={() => { input.jump = true }} aria-label={pick(language,'Прыгнуть','Jump')}>↑</button>}
    </>}
  </>
}
