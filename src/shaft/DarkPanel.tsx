import s from '../App.module.css'

export type DarkInput = {take:boolean, holding:boolean, release:boolean, cancel:boolean}
export type DarkHud = {prompt:string, equipped:boolean, hasFlare:boolean, canTake:boolean, remaining:number}

export function DarkPanel({state,input,touch}:{state:DarkHud,input:DarkInput,touch:boolean}){
  const hint = touch ? state.prompt.replace(/^(?:E|ЛКМ) · /u,'') : state.prompt
  const cancel=()=>{
    if(input.holding){
      input.holding=false
      input.cancel=true
    }
  }
  return <>
    <section className={s.darkPanel} aria-label="Снаряжение шахты" data-touch={touch}>
      {hint && (state.canTake ?
        <button className={s.darkHint} onClick={()=>{input.take=true}}>{hint}</button> :
        <p className={s.darkHint}>{hint}</p>)}
    </section>
    {touch && state.hasFlare && <div className={s.darkTouch}>
      <button type="button" aria-label="Бросить светоч. Удерживайте для дальнего броска"
        onPointerDown={ev=>{
          if(input.holding)return
          ev.currentTarget.setPointerCapture(ev.pointerId)
          input.holding=true
        }}
        onPointerUp={ev=>{
          if(input.holding && ev.currentTarget.hasPointerCapture(ev.pointerId)){
            input.holding=false
            input.release=true
          }
        }}
        onLostPointerCapture={cancel} onPointerCancel={cancel}
        onContextMenu={ev=>ev.preventDefault()}>Бросить</button>
    </div>}
  </>
}
