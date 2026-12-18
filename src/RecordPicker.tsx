import { Fragment, useEffect, useLayoutEffect, useReducer, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { pickerVinyl, recordNumber, recordRows, recordSlotIndex, recordText, vinylSide, type VinylRecord, type VinylSide } from './shaft/vinyl'
import { recordFlipControl, recordSize, recordSlot } from './shaft/vinylPickerLayout'
import { initialVinylAttention, sleeveArrived, vinylAttention, visibleVinylAttention } from './shaft/vinylAttention'
import { station04 } from './shaft/station04'
import { pick, useLanguage } from './i18n'
import s from './RecordPicker.module.css'

type Props = {
  record: VinylRecord | null
  leaving: boolean
  arrived: number
  side04: VinylSide
  flipLocked: boolean
  onFlip: () => boolean
  onHover: (id: string | null) => void
  onSelect: (record: VinylRecord) => void
  onEject: () => void
  onClose: () => void
  enabled: boolean
  onSound: () => void
}

export function RecordPicker({record,leaving,arrived,side04,flipLocked,onFlip,onHover,onSelect,onEject,onClose,enabled,onSound}:Props) {
  const language=useLanguage(), t=(ru:string,en:string)=>pick(language,ru,en)
  const panel = useRef<HTMLDivElement>(null)
  const buttons = useRef<Array<HTMLButtonElement | null>>([])
  const [attention, attend] = useReducer(vinylAttention,initialVinylAttention)
  const [flipTurns, setFlipTurns] = useState(0)
  const [flipSpinning, setFlipSpinning] = useState(false)
  const [viewport, setViewport] = useState({width:1280,height:720})
  useEffect(() => {
    if (!flipSpinning) return
    const reset = window.setTimeout(() => setFlipSpinning(false), 620)
    return () => window.clearTimeout(reset)
  }, [flipSpinning,flipTurns])
  useLayoutEffect(() => {
    const element = panel.current!
    const update = () => {
      const {width,height} = element.getBoundingClientRect()
      if (width > 0 && height > 0) setViewport({width,height})
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => {
    attend({type:'reset'})
    if (leaving) return
    const active = recordSlotIndex(record)
    buttons.current[Math.max(0,active)]?.focus({preventScroll:true})
    // Focus when opening, not when a record ends or is ejected.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaving])

  const aspect = viewport.width/viewport.height
  const side = recordSize(aspect)*viewport.height
  const indicated = leaving ? -1 : visibleVinylAttention(attention, arrived)
  const [deckFirst,deckSecond] = record ? recordRows(record,language) : []
  useLayoutEffect(() => { onHover(pickerVinyl[indicated]?.id ?? null) }, [indicated,onHover])

  function trackPointer(event:PointerEvent<HTMLDivElement>) {
    const button = event.target instanceof Element && event.target.closest<HTMLButtonElement>('[data-sleeve-index]')
    const index = event.pointerType !== 'touch' && button ? Number(button.dataset.sleeveIndex) : -1
    attend({type:'pointer',index})
  }

  function keys(event:KeyboardEvent<HTMLDivElement>) {
    const index = buttons.current.indexOf(event.target as HTMLButtonElement)
    if (event.key === 'Tab') {
      attend({type:'keys',index})
      const targets = Array.from(panel.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])
      const first=targets[0],last=targets.at(-1), active=document.activeElement
      if (event.shiftKey ? active===first : active===last) {
        event.preventDefault()
        ;(event.shiftKey ? last : first)?.focus()
      }
      return
    }
    if (index < 0) return
    const delta = ({ArrowLeft:-1,ArrowRight:1,ArrowUp:-3,ArrowDown:3} as Record<string,number>)[event.key]
    if (delta !== undefined) {
      event.preventDefault()
      const next = (index+delta+pickerVinyl.length)%pickerVinyl.length
      attend({type:'keys',index:next})
      buttons.current[next]?.focus()
    }
  }

  return <div ref={panel} className={s.field} role="dialog" aria-modal={!leaving}
    data-leaving={leaving} inert={leaving} aria-hidden={leaving || undefined}
    aria-labelledby="record-heading" onKeyDown={keys}
    onPointerMoveCapture={trackPointer} onPointerDownCapture={trackPointer}
    onFocus={event=>attend({type:'focus',index:event.target instanceof HTMLButtonElement ? buttons.current.indexOf(event.target) : -1})}
    onBlur={()=>attend({type:'focus',index:-1})}>
    <header className={s.head}>
      <span className={s.marker}><i/> {t('УЧАСТОК','SECTOR')} {station04} <b>/</b> {t('МАСТЕРСКАЯ','WORKSHOP')}</span>
      <h2 id="record-heading">{t('Пластинки','Records')}</h2>
      <button className={s.close} type="button" onClick={onClose} aria-label={t('Закрыть выбор пластинок','Close record selection')}>
        <span aria-hidden="true">×</span><kbd>Esc</kbd>
      </button>
    </header>
    {pickerVinyl.map((item,index) => {
      const [x,y] = recordSlot(index,aspect)
      const face=vinylSide(item,side04)
      const number=recordNumber(item)
      const slotId='record-slot-'+item.id
      const double=item.side==='A'
      const [first,second] = recordRows(face,language)
      const active=record===face
      const onDeck=record?.id===item.id
      const playingSide=onDeck ? record.side : undefined
      const seated=!leaving && sleeveArrived(arrived,index)
      const opposite=side04==='A' ? 'B' : 'A'
      const leftEdge=x*viewport.width-side*.55
      const flip=double ? recordFlipControl(viewport.width,viewport.height,index) : null
      return <Fragment key={item.id}>
      {flip && <button className={s.flipSide} type="button" disabled={!seated} aria-disabled={flipLocked} data-spinning={flipSpinning}
        style={{left:flip.left,top:flip.top,width:flip.size,height:flip.size}}
        aria-label={t('Перевернуть пластинку №'+number+' на сторону '+opposite,'Flip record '+number+' to side '+opposite)}
        aria-controls={slotId} onKeyDown={event=>{
          if (event.repeat && (event.key==='Enter' || event.key===' '))event.preventDefault()
        }} onClick={()=>{
          if (!onFlip()) return
          if (!matchMedia('(prefers-reduced-motion: reduce)').matches)setFlipSpinning(true)
          setFlipTurns(turns=>turns+1)
        }}>
        <span className={s.flipGlyph} aria-hidden="true"
          style={{left:flip.iconX,top:flip.iconY,width:flip.iconSize,height:flip.iconSize}}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" style={{transform:'rotate('+flipTurns*360+'deg)'}}
            onTransitionRun={event=>{if(event.propertyName==='transform')setFlipSpinning(true)}}
            onTransitionEnd={event=>{if(event.propertyName==='transform')setFlipSpinning(false)}}
            strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19.4 10A7.6 7.6 0 1 0 18 17m1.4-11.2V10h-4.2"/>
          </svg>
        </span>
      </button>}
      <button ref={el => {buttons.current[index]=el}} type="button" id={slotId}
        className={s.sleeveHit} style={{left:leftEdge,top:y*100+'%',width:Math.min(side*1.58,viewport.width*.315),
          height:side*1.04,animationDelay:(345+index*38)+'ms','--sleeve-side':side+'px'} as CSSProperties}
        data-sleeve-index={index} data-keyboard={attention.source==='keys' && indicated===index}
        data-arrived={seated} data-side={face.side}
        onPointerLeave={event=>{if(event.pointerType!=='touch')attend({type:'leave',index})}}
        aria-pressed={active} aria-label={(active ? t('В проигрывателе: №','On turntable: #') : t('Поставить пластинку №','Play record #'))+number+', '+recordText(face,language)+
          (face.side ? t(', сторона ',', side ')+face.side : '')+(!active && playingSide ? t('; сейчас играет сторона ','; now playing side ')+playingSide : '')}
        onClick={()=>onSelect(face)}>
        {onDeck && <span className={s.activeOutline} style={{width:side*1.10}} aria-hidden="true">
          <span className={s.playing}><i/>{t('В проигрывателе','On turntable')}{playingSide && <b>{t('Играет','Playing')} {playingSide}</b>}</span>
        </span>}
        <span className={s.copy} style={{width:side*1.10}} aria-hidden="true">
          <small>{number}{face.side && <em className={s.sideStamp}> · {face.side}</em>} <b>/</b> {first}</small>{second && <strong>{second}</strong>}
        </span>
      </button>
      </Fragment>
    })}
    <footer className={s.footer}>
      <div className={s.status} aria-live="polite" aria-atomic="true">
        <span className={s.statusHeading}>{record ? t('В проигрывателе','On turntable') : t('Проигрыватель пуст','Turntable empty')}
          {record?.side && <span className={s.statusSide}>{t('Сторона','Side')} {record.side}</span>}
        </span>
        {record && (deckSecond
          ? <><span className={s.statusArtist}>{deckFirst}</span><strong className={s.statusTitle}>{deckSecond}</strong></>
          : <strong className={s.statusTitle}>{deckFirst}</strong>)}
      </div>
      <button type="button" className={s.eject} disabled={!record} onClick={()=>{
        onEject()
        buttons.current[Math.max(0,recordSlotIndex(record))]?.focus()
      }}><svg aria-hidden="true" viewBox="0 0 16 16" width="17" height="17"><path d="M3 9 8 3l5 6ZM3 12h10"
        fill="none" stroke="currentColor" strokeWidth="1.3"/></svg>{t('Снять пластинку','Remove record')}</button>
      <button type="button" className={s.sound} onClick={onSound} aria-pressed={enabled}>
        {enabled ? t('Звук вкл','Sound on') : t('Звук выкл','Sound off')}
      </button>
    </footer>
  </div>
}

