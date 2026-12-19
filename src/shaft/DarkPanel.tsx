import { useEffect,useRef,type CSSProperties,type PointerEvent,type ReactNode } from 'react'
import { ActionGesture } from './ActionGesture'
import { pick, useLanguage } from '../i18n'
import { localizedFlareHint } from './flareHint'
import s from '../App.module.css'

export type DarkInput = {take:boolean, ignite:boolean, holding:boolean, release:boolean, cancel:boolean}
export type DarkHud = {prompt:string, equipped:boolean, hasFlare:boolean, lit:boolean, igniting:boolean, canTake:boolean, remaining:number, charge:number}

export function DarkPanel({state,input,touch,blowerControls}:{state:DarkHud,input:DarkInput,touch:boolean,blowerControls?:ReactNode}){
  const language=useLanguage()
  const hint=localizedFlareHint(state.prompt,language,touch)
  const igniteText=pick(language,'Зажечь светоч','Light flare')
  const throwText=pick(language,'Бросить светоч','Throw flare')
  const inProgress=pick(language,'Зажигается…','Igniting…')
  const pointer=useRef<number|null>(null)
  useEffect(()=>()=>{
    // Switching to keys can unmount the touched control before pointerup.
    if(pointer.current!==null){
      pointer.current=null
      input.holding=input.release=false;input.cancel=true
    }
  },[input,touch,state.hasFlare])
  const cancel=(ev:PointerEvent<HTMLButtonElement>)=>{
    if(pointer.current !== ev.pointerId)return
    pointer.current=null
    input.holding=input.release=false
    input.cancel=true
  }
  return <>
    <section className={s.darkPanel} aria-label={pick(language,'Снаряжение шахты','Shaft equipment')} data-touch={touch} data-with-blower={!!blowerControls}>
      {hint && (state.canTake || !state.hasFlare) && (state.canTake ?
        <button className={s.darkHint} onPointerDown={ev=>{
          if(ev.pointerType==='touch'&&!ev.isPrimary){ev.preventDefault();input.take=true}
        }} onClick={()=>{input.take=true}}>{hint}</button> :
        <p className={s.darkHint}>{hint}</p>)}
    </section>
    {(state.hasFlare || blowerControls) && <div data-equipment-controls="shaft" className={s.equipmentControls+" "+s.shaftEquipment}
      style={{'--flare-charge':state.charge} as CSSProperties} aria-label={pick(language,'Управление снаряжением','Equipment controls')}>
      {blowerControls}
      {!touch && state.hasFlare && <div className={s.shaftFlareHelp} data-flare-command="">
        {state.lit ? <ActionGesture touch={false} inputKey={pick(language,'ПКМ','RMB')} tap={throwText}
          hold={pick(language,'Дальний бросок','Throw farther')}/> :
          <span className={s.equipmentHint}><kbd>{pick(language,'ПКМ','RMB')}</kbd> {state.igniting?inProgress:igniteText}</span>}
      </div>}
    </div>}
    {touch && state.hasFlare && <div className={s.darkTouch}>
      <button type="button" aria-label={state.lit?pick(language,'Бросить светоч. Удерживайте для дальнего броска','Throw flare. Hold to throw farther'):igniteText}
        disabled={state.igniting} data-charging={state.charge>0}
        onPointerDown={ev=>{
          if(ev.button!==0 || pointer.current!==null || input.holding || input.release)return
          ev.preventDefault()
          if(!state.lit){input.ignite=true;return}
          ev.currentTarget.setPointerCapture(ev.pointerId)
          pointer.current=ev.pointerId
          input.holding=true
        }}
        onPointerUp={ev=>{
          if(pointer.current !== ev.pointerId)return
          pointer.current=null
          if(!input.holding)return
          input.holding=false
          input.release=true
        }}
        onLostPointerCapture={cancel} onPointerCancel={cancel}
        onClick={ev=>{if(ev.detail===0 && pointer.current===null && !input.holding){
          if(state.lit)input.release=true;else if(!state.igniting)input.ignite=true
        }}}
        onContextMenu={ev=>ev.preventDefault()}>
        {state.lit && <span className={s.throwPulse} aria-hidden="true"
          style={{transform:'scale('+(2.08 - 1.08 * state.charge)+')'}}/>}
        <svg aria-hidden="true" viewBox="0 0 32 32" width="32" height="32"
          fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          {state.lit ? <path d="m3.5 22 5-5m-4 10 5.2-5.2m3 5.2 4.5-4.5" opacity=".58"/> : <path d="M25 5V2m3 6h3m-7 1-2 2" stroke="#ffab76" opacity=".72"/>}
          <path d="m9.5 20.5 10.1-10.1 4.5 4.5L14 25z" fill="#573326"/>
          <path d="m12 18 4.45 4.45m.9-9.85 4.5 4.5"/>
          <path d="M21.3 9.5c.3-2.25 2.45-2.35 3.64-5.7.93 1.13 1.18 2.41.97 3.7 1.05-.35 1.76-.95 2.33-1.6-.03 3.09-1.13 6.24-3.68 6.24" stroke="#ffab76" strokeWidth="2"/>
        </svg>
      </button>
      <span className={s.shaftFlareLabel} aria-hidden="true">{state.igniting?inProgress:state.lit?throwText:igniteText}</span>
    </div>}
  </>
}
