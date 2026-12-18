import {
  Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type MouseEvent as ReactMouseEvent, type ReactNode,
} from 'react'
import { Controls, InspectionLook, useMovement } from './shaft/Controls'
import { createInspectionPointer, type InspectionView, type TreeInspection } from './shaft/bonsaiInspection'
import { neutral, reset, spawn, liftPanel, selectLiftFloor } from './shaft/motion'
import { toggleCart } from './shaft/treeCart'
import { createLanternTravel, returnToTower } from './shaft/returnLantern'
import { yardAction } from './shaft/yardActions'
import { aimedYardAction } from './shaft/robotScanner'
import { createIntroQuest, questYardAction } from './shaft/introQuest'
import { broomTarget,createBroomHold,useBroom, type SweepDirection } from './shaft/yardSweeping'
import { platformDollGreeting } from './shaft/platformDollEncounter'
import { layers } from './shaft/route'
import { station04, stationLayer } from './shaft/station04'
import { duration, type Mode } from './shaft/tour'
import { Soundscape } from './shaft/audio'
import type { VinylRecord, VinylSide } from './shaft/vinyl'
import { Sheet, type Page } from './Sheet'
import { RecordPicker } from './RecordPicker'
import { MissionNote } from './MissionNote'
import { createMissionNotice,firstMissionDelay } from './missionNotice'
import { createPickerPointerGate } from './shaft/pickerPointer'
import { createRecordFlipGate } from './shaft/recordFlipGate'
import { capacity, createDarkGear, resetDarkGear } from './shaft/darkGear'
import { devLocations, placeAtDevLocation } from './shaft/devLocations'
import { DarkPanel, type DarkHud, type DarkInput } from './shaft/DarkPanel'
import { Start } from './intro/Start'
import { LanguageContext, pick, readLanguage, writeLanguage, type Language } from './i18n'
import { placeAtDeployment } from './intro/flight'
import s from './App.module.css'

const Scene = lazy(() => import('./components/Scene/Scene'))

class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }> {
  state = { broken: false }
  static getDerivedStateFromError() { return { broken: true } }
  componentDidCatch() { this.props.onError() }
  render() { return this.state.broken ? null : this.props.children }
}

function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor"
    strokeWidth="1.7" aria-hidden="true" style={{ transform: diagonal ? 'rotate(-45deg)' : undefined }}>
    <path d="M2 10h15m-6-6 6 6-6 6"/>
  </svg>
}

function useMedia(query: string) {
  const [yes, set] = useState(() => matchMedia(query).matches)
  useEffect(() => {
    const media = matchMedia(query)
    const update = () => set(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [query])
  return yes
}

export default function App() {
  const [language,setLanguage]=useState(readLanguage)
  useEffect(()=>{
    document.documentElement.lang=language
    writeLanguage(language)
  },[language])
  return <LanguageContext.Provider value={language}>
    <Game language={language} changeLanguage={setLanguage}/>
  </LanguageContext.Provider>
}

const englishLayers=['Trailer','Black Shaft','Water Treatment','After the Storm']
function Game({language,changeLanguage}:{language:Language;changeLanguage:(language:Language)=>void}) {
  const t=(ru:string,en:string)=>pick(language,ru,en)
  const layerName=(index:number)=>t(layers[index],englishLayers[index])
  const [mode, setMode] = useState<Mode>('title')
  const scanFrame = useRef<HTMLDivElement>(null)
  const [quest] = useState(createIntroQuest)
  const [shownMission] = useState(()=>createMissionNotice(firstMissionDelay))
  const goalAnnounced=useRef<string|null>(null)
  const gridShade=useRef<HTMLDivElement>(null)
  const [,setQuestRevision] = useState(0)
  const refreshQuest = useCallback(()=>setQuestRevision(n=>n+1),[])
  const advanceMissionNotice=useCallback((dt:number)=>{
    if(shownMission.advance(dt))refreshQuest()
  },[shownMission,refreshQuest])
  const [lanternTravel] = useState(createLanternTravel)
  const [travelling, setTravelling] = useState(false)
  const lanternShade = useRef<HTMLDivElement>(null)
  const [panel, setPanel] = useState<{ page: Page, inWorld: boolean, back?: Page } | null>(null)
  const page = panel?.page ?? null
  const [item, setItem] = useState<ReturnType<typeof yardAction>>(null)
  const [{ record, readError }, setDeck] = useState<{ record: VinylRecord | null, readError: boolean }>({
    record: null, readError: false,
  })
  const [picking, setPicking] = useState(false)
  const [pickerLeaving, setPickerLeaving] = useState(false)
  const [hovered, setHovered] = useState<string | null>(null)
  const [arrivedSleeves, setArrivedSleeves] = useState(0)
  const [side04, setSide04] = useState<VinylSide>('A')
  const [turn04,setTurn04] = useState(0)
  const [flipLocked,setFlipLocked] = useState(false)
  const [flipGate] = useState(()=>createRecordFlipGate(()=>setFlipLocked(false)))
  const pickerOpen = useRef(false)
  const [treeInspection,setTreeInspection] = useState<TreeInspection>('outside')
  const [inspectionSubject,setInspectionSubject]=useState<'tree'|'lantern'>('tree')
  const treeOpen = useRef(false)
  const captionTap=useRef<{id:number;line:string;travel:number;x:number;y:number}|null>(null)
  const [treePointer] = useState(createInspectionPointer)
  const [treeView] = useState<InspectionView>(()=>({yaw:0,pitch:0}))
  const [pickerPointer] = useState(createPickerPointerGate)
  const [ready, setReady] = useState(false)
  const [found, setFound] = useState(false)
  const [failed, setFailed] = useState(false)
  const [layer, setLayer] = useState(0)
  // Звук по умолчанию запускается при входе. До этого можно выбрать тихий режим.
  const [audio, setAudio] = useState<boolean>()
  const enabled = audio ?? true
  const [hidden, setHidden] = useState(document.hidden)
  const [locked, setLocked] = useState(false)
  const [input] = useState(()=>({...neutral(),liftPanel:true}))
  const [liftStatus,setLiftStatus] = useState<ReturnType<typeof liftPanel>>(null)
  const [player] = useState(spawn)
  const [broomHold] = useState(createBroomHold)
  const broomChargeFrame=useRef(0)
  const broomButton=useRef<HTMLButtonElement>(null)
  const broomClick=useRef<{id:number;until:number}|null>(null)
  const [gear] = useState(createDarkGear)
  const [darkInput] = useState<DarkInput>(()=>({take:false,holding:false,release:false,cancel:false}))
  const [darkHud,setDarkHud] = useState<DarkHud | null>(null)
  const [sound] = useState(() => new Soundscape((finished, failed) => {
    setDeck(current => current.record === finished ? { record: null, readError: failed } : current)
  }))
  const [tour] = useState({ time: 0, source: 'play' as 'play' | 'tour', seek: false })
  const slider = useRef<HTMLInputElement>(null)
  const stage = useRef<HTMLElement>(null)
  const unlockedAt = useRef(-Infinity)
  const interruptedLanding = useRef(false)
  const deploymentShade = useRef<HTMLDivElement>(null)
  const lifeTracker = useRef<HTMLDivElement>(null)
  const reduced = useMedia('(prefers-reduced-motion: reduce)')
  const touch = useMedia('(pointer: coarse)')
  const playing = mode === 'play'
  const touring = mode === 'tour' || (mode === 'pause' && tour.source === 'tour')
  const menu = mode === 'title' || mode === 'pause'
  const inspectingTree = treeInspection !== 'outside'
  const restoringPower=quest.phase==='restoring'||quest.phase==='diagnosing'
  const goalId=quest.goalId, missionReady=shownMission.ready
  useEffect(()=>{
    if(!playing || layer!==0 || !missionReady || goalAnnounced.current===goalId)return
    goalAnnounced.current=goalId
    if(quest.phase!=='restoring' && quest.phase!=='diagnosing')sound.objectiveCue()
  },[playing,layer,goalId,missionReady,quest,sound])
  useMovement(input, playing && !picking && !inspectingTree && !travelling && !restoringPower)

  const lockMouse = useCallback(async () => {
    const target = stage.current
    if (pickerOpen.current || treeOpen.current || touch || !target?.requestPointerLock || document.pointerLockElement) return
    // После Esc браузер может отклонить даже явное «Продолжить».
    // При отказе оставляем доступными клик по сцене и обзор перетаскиванием.
    try { await target.requestPointerLock() }
    catch { /* Захват недоступен в этом браузере. */ }
  }, [touch])

  const skipCaption=useCallback(()=>{
    const skipped=quest.skipCaption()
    if(!skipped)return false
    if(skipped==='radio')sound.clearRadioGreeting()
    refreshQuest()
    return true
  },[quest,sound,refreshQuest])

  function captureCaptionStart(ev:ReactPointerEvent<HTMLElement>){
    broomClick.current=null
    captionTap.current=null
    if(!playing || picking || inspectingTree || travelling || ev.pointerType!=='mouse' || !ev.isPrimary || ev.button!==0
      || ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey)return
    // Do not steal real HUD controls, menu clicks, or record interactions.
    if(ev.target!==stage.current && !(ev.target instanceof Element && ev.target.matches('canvas,[data-view-surface]')))return
    const line=quest.radioCaption?'radio':quest.caption
    if(line)captionTap.current={id:ev.pointerId,line,x:ev.clientX,y:ev.clientY,travel:0}
  }
  function captureCaptionTravel(ev:ReactPointerEvent<HTMLElement>){
    const tap=captionTap.current
    if(!tap || ev.pointerId!==tap.id)return
    tap.travel+=document.pointerLockElement
      ? Math.hypot(ev.movementX,ev.movementY) : Math.hypot(ev.clientX-tap.x,ev.clientY-tap.y)
    tap.x=ev.clientX;tap.y=ev.clientY
  }
  function captureCaptionClick(ev:ReactMouseEvent<HTMLElement>){
    const block=broomClick.current
    if(block && ev.detail>0 && performance.now()<block.until){
      const id=(ev.nativeEvent as Partial<PointerEvent>).pointerId
      if(id===undefined || id<=0 || id===block.id){
        broomClick.current=null;ev.preventDefault();ev.stopPropagation();return
      }
    }
    const tap=captionTap.current
    captionTap.current=null
    if(!tap || tap.travel>=7 || ev.button!==0 || !ev.detail || !playing || treeOpen.current
      || tap.line!==(quest.radioCaption?'radio':quest.caption) || !skipCaption())return
    ev.preventDefault();ev.stopPropagation()
  }
  const returnFromTree = useCallback(() => {
    if(quest.treeExitLocked)return
    setTreeInspection(current => current === 'looking' ? 'returning' : current)
    stage.current?.focus({preventScroll:true})
  }, [quest])
  const finishTreeInspection = useCallback(() => {
    treeOpen.current = false
    setTreeInspection('outside')
  }, [])
  const resetFlip = useCallback(() => {
    flipGate.reset()
    setFlipLocked(false)
  }, [flipGate])
  const cancelLantern = useCallback(() => {
    lanternTravel.cancel()
    if (lanternShade.current) lanternShade.current.style.opacity='0'
    setTravelling(false)
  }, [lanternTravel])
  const cancelBroomHold=useCallback(()=>{
    broomHold.cancel()
    cancelAnimationFrame(broomChargeFrame.current)
    broomButton.current?.style.removeProperty('--broom-charge')
  },[broomHold])
  const pause = useCallback(() => {
    cancelLantern()
    cancelBroomHold()
    darkInput.take = darkInput.release = darkInput.holding = false
    darkInput.cancel = true
    if (treeOpen.current && !quest.treeExitLocked) finishTreeInspection()
    setPickerLeaving(false)
    if (pickerOpen.current) {
      resetFlip()
      pickerOpen.current = false
      setPicking(false)
      setHovered(null)
    }
    setMode(prev => {
      if (prev !== 'play' && prev !== 'tour' && prev !== 'landing') return prev
      interruptedLanding.current = prev === 'landing'
      return 'pause'
    })
    if (document.pointerLockElement) document.exitPointerLock()
  }, [cancelLantern, cancelBroomHold, darkInput, finishTreeInspection, quest, resetFlip])
  const noGraphics = useCallback(() => {
    pause()
    sound.ejectRecord()
    setDeck({ record: null, readError: false })
    setMode('title')
    setFailed(true)
  }, [pause, sound])
  const finish = useCallback(() => {
    tour.time = duration
    setLayer(3)
    setMode('finish')
    if (document.pointerLockElement) document.exitPointerLock()
  }, [tour])

  function changeRecord(next: VinylRecord | null) {
    // Сброс нужен и при отключённом звуке, когда микшер не получает кадры.
    sound.ejectRecord()
    setDeck({ record: next, readError: false })
  }
  function clearSessionMenus() {
    if (treeOpen.current) finishTreeInspection()
    setDarkHud(null)
    setLiftStatus(null)
    interruptedLanding.current = false
    tour.time = 0
    setFound(true)
    changeRecord(null)
    setItem(null)
  }
  function resetSession() {
    cancelBroomHold()
    shownMission.clear(firstMissionDelay)
    goalAnnounced.current=null
    quest.reset()
    refreshQuest()
    cancelLantern()
    Object.assign(input,neutral(),{waterBoost:false})
    reset(player,input,0)
    resetDarkGear(gear)
    darkInput.take=darkInput.holding=darkInput.release=darkInput.cancel=false
    sound.clearRadioGreeting()
    clearSessionMenus()
    tour.seek=true
    setLayer(0)
  }
  function home() {
    resetSession()
    setFound(false)
    setMode('title')
  }
  function restart() {
    resetSession()
    placeAtDeployment(player,input)
    start('play',null,true)
  }
  function openDevLocation(destination:(typeof devLocations)[number]) {
    if (!import.meta.env.DEV || failed || !ready) return
    placeAtDevLocation(player,input,gear,destination)
    shownMission.clear()
    // Scene shortcuts are for reviewing locations independently, without replaying the story.
    quest.reset(destination.layer===0?'powered':'read')
    player.serviceLamp=quest.lamp
    refreshQuest()
    darkInput.take=darkInput.holding=darkInput.release=darkInput.cancel=false
    clearSessionMenus()
    tour.seek=true
    setLayer(destination.layer)
    start('play',null,true)
  }
  function open(p: Page) {
    pause()
    setPanel({ page: p, inWorld: playing })
  }
  useEffect(()=>{
    if(!playing && player.cart.held)toggleCart(player)
  },[playing,player])

  function useCart() {
    if (!playing || treeOpen.current || lanternTravel.active || restoringPower || player.broom.held) return
    if(!player.cart.held && aimedYardAction('tree',player,input)!=='tree')return
    toggleCart(player)
    stage.current?.focus({preventScroll:true})
  }
  function pressCart() {
    // Не меняем действие при запаздывании подсказки на один кадр.
    if (player.cart.held !== (item === 'rolling')) return
    useCart()
  }

  function chooseFloor(floor:0|1) {
    if (!quest.powered || liftPanel(player)===null) return
    selectLiftFloor(player,floor,quest.powered)
    // Клик по «Остаться» не должен перехватывать WASD для выхода из кабины.
    stage.current?.focus({preventScroll:true})
  }

  function arriveAtTower() {
    if (!returnToTower(player,input)) return
    resetDarkGear(gear)
    darkInput.take=darkInput.holding=darkInput.release=darkInput.cancel=false
    tour.seek=true // A cut, not a thousand-metre trip through all intervening soundscapes.
    setItem(null)
    setLayer(0)
    stage.current?.focus({preventScroll:true})
  }
  function advanceLanternTravel(dt:number) {
    const frame=lanternTravel.frame(dt)
    if (!frame) return false
    if (lanternShade.current) lanternShade.current.style.opacity=String(frame.opacity)
    if (frame.relocate) arriveAtTower()
    if (frame.finished) setTravelling(false)
    return true
  }
  const broomInputActive=playing && layer===0 && !picking && !inspectingTree &&
    !travelling && !restoringPower && page===null && !hidden
  useEffect(()=>{
    if(!broomInputActive)cancelBroomHold()
    window.addEventListener('blur',cancelBroomHold)
    return ()=>{window.removeEventListener('blur',cancelBroomHold);cancelBroomHold()}
  },[broomInputActive,cancelBroomHold])

  function pressBroom(source:'key'|'button'|number){
    if(!broomInputActive || !player.grounded || player.liftProgress!==0 ||
      !broomHold.begin(source,player.broom,performance.now()))return false
    const charge=(now:number)=>{
      const progress=broomHold.update(player.broom,now)
      if(!progress){cancelBroomHold();return}
      broomButton.current?.style.setProperty('--broom-charge',String(progress))
      broomChargeFrame.current=requestAnimationFrame(charge)
    }
    broomChargeFrame.current=requestAnimationFrame(charge)
    return true
  }
  function releaseBroom(source:'key'|'button'|number){
    const strength=broomHold.finish(source,player.broom,performance.now())
    if(strength===null)return
    cancelBroomHold()
    if(broomInputActive)putBroom(strength)
  }
  function putBroom(strength=0){
    if(!broomInputActive || !player.grounded || player.liftProgress!==0 || !player.broom.held)return
    const target=strength>0?'throw':broomTarget(player.broom,player.x,player.z,true,player.y)
    if(!target || !useBroom(player.broom,target,player.x,player.z,input.yaw,performance.now(),
      -1,player.y,player.cart,strength,input.pitch))return
    setItem(aimedYardAction(questYardAction(quest,player),player,input))
    stage.current?.focus({preventScroll:true})
  }
  function sweep(direction:SweepDirection){
    if(!playing || layer!==0 || !player.broom.held || !player.grounded || picking || inspectingTree ||
      travelling || restoringPower || page!==null || hidden || player.liftProgress!==0)return
    useBroom(player.broom,'sweep',player.x,player.z,input.yaw,performance.now(),direction,player.y,player.cart,0,input.pitch)
  }
  function broomMouse(ev:ReactMouseEvent<HTMLElement>){
    if(touch || !player.broom.held || !(ev.button===0 || ev.button===2) || ev.altKey || ev.metaKey || ev.ctrlKey)return
    if(ev.target!==stage.current && !(ev.target instanceof Element && ev.target.matches('canvas,[data-view-surface]')))return
    if(ev.button===0 && (captionTap.current || quest.caption || quest.radioCaption))return
    sweep(ev.button===0?-1:1)
  }
  function interact() {
    // Сразу после F подсказка предыдущего кадра ещё может показывать «Отпустить».
    if (!playing || treeOpen.current || lanternTravel.active || restoringPower) return
    if(player.broom.held){putBroom();return}
    if(liftPanel(player)!==null){ chooseFloor(1); return }
    if(layer===1 && player.liftProgress===1){ darkInput.take=true; return }
    const target=aimedYardAction(questYardAction(quest,player),player,input)
    if (target === 'returnLantern') {
      if (reduced) arriveAtTower()
      else if (lanternTravel.start()) setTravelling(true)
    } else if (target === 'upperPanel') {
      if(quest.inspectFeeder()) refreshQuest()
      stage.current?.focus({preventScroll:true})
    } else if (target === 'pylonPanel') {
      if(!quest.usePanel()) return
      player.serviceLamp=quest.lamp
      refreshQuest()
      stage.current?.focus({preventScroll:true})
    } else if (target === 'takeBroom') {
      useBroom(player.broom,target,player.x,player.z,input.yaw,performance.now(),-1,player.y)
      setItem(aimedYardAction(questYardAction(quest,player),player,input))
      stage.current?.focus({preventScroll:true})
    } else if (target === 'radio') {
      if (!playing || pickerOpen.current) return
      pickerOpen.current = true
      input.forward = input.side = 0
      input.run = input.jump = false
      setHovered(null)
      setPickerLeaving(false)
      if(record?.id==='04')setSide04(record.side ?? 'A')
      resetFlip()
      setTurn04(0)
      setPicking(true)
      if (document.pointerLockElement === stage.current) {
        pickerPointer.releaseForPicker()
        document.exitPointerLock()
      }
    } else if (target === 'tree' || target === 'serviceLantern') {
      if (!player.grounded) return
      if(target==='serviceLantern' && !quest.powered)return
      setInspectionSubject(target==='tree'?'tree':'lantern')
      treeOpen.current = true
      input.forward = input.side = 0
      input.run = input.jump = false
      treeView.yaw=treeView.pitch=0
      setTreeInspection('looking')
      treePointer.start(document.pointerLockElement===stage.current)
      if(target==='tree')quest.inspectTree()
      else quest.inspectLantern()
      refreshQuest()
      stage.current?.focus({preventScroll:true})
    } else if (target === 'desk') {
      if(!quest.powered){
        if(quest.tryDeadComputer()) refreshQuest()
        stage.current?.focus({preventScroll:true})
        return
      }
      if(quest.readComputer()) refreshQuest()
      open('desk')
    }
  }
  function closePicker(relock = true) {
    resetFlip()
    pickerOpen.current = false
    setPicking(false)
    setHovered(null)
    setPickerLeaving(!reduced)
    stage.current?.focus({preventScroll:true})
    // Первый Esc только закрывает конверты. Повторный захват в том же
    // нажатии браузер может воспринять как ещё один выход с паузой.
    if (relock) void lockMouse()
    else unlockedAt.current = -Infinity
  }
  function flipRecordSide() {
    if(!pickerOpen.current)return false
    const turn=flipGate.start()
    if(turn===null)return false
    setFlipLocked(true)
    setSide04(side=>side==='A' ? 'B' : 'A')
    setTurn04(turn)
    return true
  }
  function selectRecord(next: VinylRecord) {
    if (next !== record) {
      changeRecord(next)
      sound.toggle(enabled && !hidden,next)
    }
    closePicker()
  }
  function closePanel() {
    if (panel?.back) setPanel({ page: panel.back, inWorld: panel.inWorld })
    else if (panel?.inWorld && !failed) start('play')
    else setPanel(null)
  }
  function toggleAudio() {
    setAudio(!enabled)
    sound.toggle(!enabled && !failed && mode !== 'pause', record)
  }
  function start(next: 'play' | 'tour', selected = record, skipLanding = false) {
    if (failed || !ready) return
    tour.source = next
    setPanel(null)
    if(next==='play' && mode==='title' && !skipLanding) placeAtDeployment(player,input)
    const deploy = next === 'play' && !skipLanding && !reduced &&
      (mode === 'title' || (mode === 'pause' && interruptedLanding.current))
    setMode(deploy ? 'landing' : next)
    if (audio === undefined) setAudio(true)
    sound.toggle(enabled, next === 'play' ? selected : null)
    stage.current?.focus({ preventScroll: true })
    if (next === 'play') lockMouse()
  }

  useEffect(() => {
    if (!playing || picking || inspectingTree || touch || locked) return
    // Одна повторная попытка при быстром возврате. Пауза или смена режима отменяет её.
    const delay = unlockedAt.current + 1350 - performance.now()
    if (delay <= 0) return
    const retry = window.setTimeout(() => {
      if (document.hasFocus() && navigator.userActivation?.isActive) lockMouse()
    }, delay)
    return () => window.clearTimeout(retry)
  }, [playing, picking, inspectingTree, touch, locked, lockMouse])

  useEffect(() => {
    const changeLock = () => {
      const captured = document.pointerLockElement === stage.current
      setLocked(captured)
      const shouldPause = pickerPointer.shouldPause(captured, pickerOpen.current)
      if (captured && pickerOpen.current) {
        // Асинхронный захват мог завершиться уже после открытия полки.
        pickerPointer.releaseForPicker()
        document.exitPointerLock()
      } else if (treeOpen.current) {
        if(treePointer.lost(captured)){
          unlockedAt.current = -Infinity
          returnFromTree()
        }
      } else if (shouldPause) {
        cancelLantern()
        unlockedAt.current = performance.now()
        setMode(prev => {
          if (prev !== 'play' && prev !== 'landing') return prev
          interruptedLanding.current = prev === 'landing'
          return 'pause'
        })
      }
    }
    const visibility = () => {
      setHidden(document.hidden)
      if (document.hidden) pause()
    }
    document.addEventListener('pointerlockchange', changeLock)
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('blur', pause)
    return () => {
      document.removeEventListener('pointerlockchange', changeLock)
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('blur', pause)
    }
  }, [cancelLantern, pause, pickerPointer, returnFromTree, treePointer])
  useEffect(() => {
    sound.toggle(!!audio && !failed && !hidden && page === null && mode !== 'pause')
  }, [audio, failed, hidden, page, mode, sound])
  useEffect(() => () => sound.close(), [sound])
  useEffect(() => {
    if (!pickerLeaving) return
    const timeout = window.setTimeout(() => setPickerLeaving(false), 350)
    return () => window.clearTimeout(timeout)
  }, [pickerLeaving])

  useEffect(() => {
    if (!playing || layer!==1 || picking || inspectingTree || page!==null) return
    const cancel=()=>{
      darkInput.holding=darkInput.release=false
      darkInput.cancel=true
    }
    const down=(ev:MouseEvent)=>{
      if(ev.button===0 && document.pointerLockElement===stage.current && gear.lit && !gear.swing){
        darkInput.holding=true
      }
    }
    const up=(ev:MouseEvent)=>{
      if(ev.button!==0 || !darkInput.holding)return
      if(document.pointerLockElement!==stage.current){cancel();return}
      darkInput.holding=false
      darkInput.release=true
    }
    window.addEventListener('mousedown',down)
    window.addEventListener('mouseup',up)
    window.addEventListener('blur',cancel)
    return ()=>{
      window.removeEventListener('mousedown',down)
      window.removeEventListener('mouseup',up)
      window.removeEventListener('blur',cancel)
      cancel()
    }
  },[darkInput,gear,playing,layer,picking,inspectingTree,page])

  useEffect(() => {
    const key = (ev: KeyboardEvent) => {
      if (ev.repeat || ev.ctrlKey || ev.altKey || ev.metaKey || page !== null) return
      if (pickerOpen.current) {
        if (ev.code === 'Escape') {
          ev.preventDefault()
          closePicker(false)
        } else if (ev.code === 'KeyM') toggleAudio()
        return
      }
      if (treeOpen.current) {
        if (ev.code === 'Escape' || ev.code === 'KeyE') {
          ev.preventDefault()
          returnFromTree()
        } else if (ev.code === 'KeyM') toggleAudio()
        return
      }
      if (ev.code === 'KeyM') toggleAudio()
      if (ev.code === 'Escape') {
        if (mode === 'pause') start(tour.source)
        else pause()
      }
      if (ev.code === 'Enter' && menu && !(ev.target instanceof HTMLButtonElement)) {
        if (mode === 'title' && failed) open('resume')
        else start(mode === 'title' ? 'play' : tour.source)
      }
      if (restoringPower && playing) return
      if (playing && ev.code === 'KeyR') {
        cancelLantern()
        cancelBroomHold()
        reset(player, input)
        if(player.checkpoint===0) placeAtDeployment(player,input)
        darkInput.holding=darkInput.release=false
        darkInput.cancel=true
        if(player.checkpoint===0)resetDarkGear(gear)
        changeRecord(null)
      }
      if (playing && ev.code === 'KeyE') {
        if(player.broom.held){ev.preventDefault();pressBroom('key')}
        else interact()
      }
      if (playing && (ev.code==='Digit0' || ev.code==='Numpad0')) chooseFloor(0)
      if (playing && (ev.code==='Digit1' || ev.code==='Numpad1')) chooseFloor(1)
      if (playing && ev.code === 'KeyF') useCart()
    }
    const up=(ev:KeyboardEvent)=>{if(ev.code==='KeyE')releaseBroom('key')}
    window.addEventListener('keydown', key)
    window.addEventListener('keyup',up)
    return ()=>{window.removeEventListener('keydown',key);window.removeEventListener('keyup',up)}
  })

  const caption=quest.captionFor(language)
  const holdingBroom=item==='dropBroom'||item==='returnBroom'
  const prompts = {
    desk:t('Проверить компьютер','Check the computer'), tree:t('Осмотреть бонсай','Inspect bonsai'), rolling:t('Отпустить','Let go'),
    takeBroom:t('Взять веник','Pick up the broom'), dropBroom:t('Бросить веник','Drop the broom'),returnBroom:t('Вернуть','Return'),
    returnLantern:t('Переместиться','Travel'),
    upperPanel:t('Проверить электрощиток','Inspect the electrical panel'),
    serviceLantern:t('Осмотреть фонарь','Inspect the lantern'),
    pylonPanel:t('Восстановить питание','Restore power'),
    radio: readError ? t('Выбрать пластинку · запись не читается','Choose a record · Playback failed') : t('Выбрать пластинку','Choose a record'),
  }
  const languageSelector=<div className={s.language} role="group" aria-label={t('Язык игры','Game language')}>
    <button type="button" lang="ru" aria-label="Русский" aria-pressed={language==='ru'} onClick={()=>changeLanguage('ru')}>RU</button>
    <button type="button" lang="en" aria-label="English" aria-pressed={language==='en'} onClick={()=>changeLanguage('en')}>EN</button>
  </div>
  const nav = <nav aria-label={t('Информация','Information')}>
    <button onClick={() => open('resume')}>{t('Резюме','Résumé')} <Arrow diagonal/></button>
    <button onClick={() => open('contacts')}>{t('Контакты','Contact')} <Arrow diagonal/></button>
  </nav>

  const audioButton = <button onClick={toggleAudio} className={s.audio} aria-pressed={enabled} aria-label={t('Звук','Sound')}>
    <span className={s.wave} aria-hidden="true">{[5, 11, 19, 9, 15, 7, 12].map(h => <i key={h} style={{height: h}}/>)}</span>
    {t('Звук','Sound')} <span>{enabled ? t('Вкл','On') : t('Выкл','Off')}</span>
  </button>
  const location = <div className={s.sector}><i/> {stationLayer(layer)} &nbsp;/&nbsp; {layerName(layer)}</div>

  return (
    <main ref={stage} className={s.app} tabIndex={-1} data-play={!menu} data-ready={ready && !failed}
      onMouseDown={broomMouse} onContextMenu={ev=>{
        if(playing && player.broom.held && page===null && !picking && !inspectingTree &&
          (ev.target===stage.current || (ev.target instanceof Element && ev.target.matches('canvas,[data-view-surface]'))))ev.preventDefault()
      }}
      onPointerDownCapture={captureCaptionStart} onPointerMoveCapture={captureCaptionTravel}
      onPointerCancelCapture={()=>{captionTap.current=null}} onClickCapture={captureCaptionClick}
      data-action-ready={!!(item || liftStatus!==null || darkHud?.canTake)}
      data-language={language} data-intro={mode === 'title' || mode === 'landing'} data-failed={failed} data-layer={layer} data-quest={quest.phase} data-shelf-return={pickerLeaving || undefined}>
      {!failed && <SceneBoundary onError={noGraphics}>
        <Suspense fallback={null}>
          <Scene mode={mode} gridShade={gridShade} input={input} player={player} sound={sound} record={record} reduced={reduced}
            scanFrame={scanFrame} quest={quest} onQuestChange={refreshQuest} onMissionFrame={advanceMissionNotice} gear={gear} darkInput={darkInput} onDarkHud={setDarkHud} onLiftPanel={setLiftStatus}
            picker={picking ? {hovered,side04,turn04,touch} : undefined} onPickerArrival={setArrivedSleeves} onPickerFlipSettled={flipGate.settled}
            treeInspection={treeInspection} inspectionSubject={inspectionSubject} treeView={treeView} onTreeReturned={finishTreeInspection}
            deploymentShade={deploymentShade} lifeTracker={lifeTracker} found={found} onFound={() => setFound(true)}
            onLanded={() => {
              interruptedLanding.current = false
              setMode(prev => prev === 'landing' ? 'play' : prev)
            }}
            hidden={hidden || page !== null} onLayer={setLayer} onNearby={setItem} onReady={() => setReady(true)}
            onEject={() => changeRecord(null)}
            onError={noGraphics} onFinish={finish} onLanternFrame={advanceLanternTravel} tour={tour} slider={slider}/>
        </Suspense>
      </SceneBoundary>}
      <div className={s.shade}/>
      {playing && !picking && !inspectingTree && !travelling && <>
        {!restoringPower && <Controls input={input} touch={touch} swimming={layer===2} lockMouse={()=>{if(!captionTap.current)void lockMouse()}}/>}
        {layer===1 && darkHud && <DarkPanel state={darkHud} input={darkInput} touch={touch}/>}
        <div ref={scanFrame} className={s.scanFrame} data-scan-frame="" aria-hidden="true" hidden/>
        {!restoringPower && <div className={s.crosshair}/>}
        {liftStatus==='offline' && <div className={s.liftPanel} role="status">{t('Лифт · нет питания','Lift · No power')}</div>}
        {liftStatus!==null && liftStatus!=='offline' && <div className={s.liftPanel} role="group" aria-label={t('Выбор этажа','Select floor')}>
          <button type="button" aria-pressed={liftStatus==='hold'}
            onPointerDown={touch ? ev=>{if(ev.button===0){ev.preventDefault();chooseFloor(0)}} : undefined}
            onClick={ev=>{if(!touch || ev.detail===0)chooseFloor(0)}}>
            {!touch && <kbd>0</kbd>} 00 · {liftStatus==='hold'?t('Вход открыт','Door open'):t('Остаться','Hold here')}
          </button>
          <button type="button"
            onPointerDown={touch ? ev=>{if(ev.button===0){ev.preventDefault();chooseFloor(1)}} : undefined}
            onClick={ev=>{if(!touch || ev.detail===0)chooseFloor(1)}}>
            {!touch && <kbd>E</kbd>} −01 · {t('Шахта','Shaft')}{liftStatus!=='hold' && <span>↓ {liftStatus} {t('с','s')}</span>}
          </button>
        </div>}
        {item && !restoringPower && <div className={s.interact}>
          {holdingBroom ? <button key="broom-release" ref={broomButton} type="button" className={s.broomRelease}
            aria-label={prompts[item]} aria-describedby="broom-hold-hint"
            onPointerDown={ev=>{
              if(ev.button!==0)return
              ev.preventDefault()
              if(pressBroom(ev.pointerId))ev.currentTarget.setPointerCapture(ev.pointerId)
            }}
            onPointerUp={ev=>{
              if(!broomHold.owns(ev.pointerId))return
              // Touch pointerup already performed the action. Its synthetic click can
              // land on the newly exposed pickup button at the same coordinates.
              broomClick.current={id:ev.pointerId,until:performance.now()+650}
              releaseBroom(ev.pointerId)
            }}
            onPointerCancel={ev=>{if(broomHold.owns(ev.pointerId))cancelBroomHold()}}
            onLostPointerCapture={ev=>{if(broomHold.owns(ev.pointerId))cancelBroomHold()}}
            onContextMenu={ev=>ev.preventDefault()}
            onKeyDown={ev=>{if(ev.code==='Space'||ev.code==='Enter'){ev.preventDefault();if(!ev.repeat)pressBroom('button')}}}
            onKeyUp={ev=>{if(ev.code==='Space'||ev.code==='Enter'){ev.preventDefault();releaseBroom('button')}}}
            onBlur={()=>{if(broomHold.owns('button'))cancelBroomHold()}}
            onClick={ev=>{if(ev.detail===0)putBroom()}}>
            <span className={s.broomPressLabel}>{!touch&&<kbd>E</kbd>}{prompts[item]}</span>
            <small id="broom-hold-hint">{t('Удерживать для броска','Hold to throw')}</small>
          </button> : item!=='rolling' && <button key="world-interaction" type="button" onPointerDown={ev=>{
            if(ev.isPrimary || ev.pointerType!=='touch')return
            ev.preventDefault()
            interact()
          }} onClick={interact}>
            {!touch && <kbd>E</kbd>}{prompts[item]}
            {item==='radio' && !enabled && <small>{t('Звук выкл','Sound off')}</small>}
          </button>}
          {holdingBroom && <div className={s.broomActions} role="group" aria-label={t('Подметать','Sweep')}>
            {([-1,1] as const).map(d=><button type="button" key={d}
              aria-label={d<0?t('Подмести влево','Sweep left'):t('Подмести вправо','Sweep right')}
              onPointerDown={ev=>{if(ev.pointerType==='touch'){ev.preventDefault();sweep(d)}}}
              onClick={ev=>{if(!touch || ev.detail===0)sweep(d)}}>
              {!touch && <kbd>{d<0?t('ЛКМ','LMB'):t('ПКМ','RMB')}</kbd>}
              <svg width="20" height="18" viewBox="0 0 20 18" fill="none" stroke="currentColor"
                strokeWidth="1.5" aria-hidden="true" style={{transform:d<0?'scaleX(-1)':undefined}}>
                <path d="M2 5c1 6 6 8 15 6m-4-4 4.5 4-4 4"/>
              </svg>
            </button>)}
          </div>}
          {!player.broom.held && (item==='tree' || item==='rolling') && <button type="button" className={s.cartAction}
            // При занятом джойстике второй палец не генерирует click. Для обычного
            // тапа ждём click: иначе под пальцем успеет появиться кнопка осмотра.
            onPointerDown={ev=>{
              if(ev.isPrimary || ev.pointerType!=='touch')return
              ev.preventDefault()
              pressCart()
            }}
            onClick={pressCart}>
            {!touch && <kbd>F</kbd>}{item==='rolling' ? t('Отпустить','Let go') : t('Катить','Roll')}
          </button>}
        </div>}
      </>}
      {playing && quest.radioCaption && <p className={s.dollCaption} data-radio-caption="" role="status">{t('Радио','Radio')} · {t('Здравствуй, добрый охотник.',platformDollGreeting)}</p>}
      {playing && !quest.radioCaption && caption && <p className={s.dollCaption} data-operator-caption="" role="status">{caption}</p>}
      {((playing && !picking && quest.phase!=='diagnosing') || mode === 'tour') && <div className={s.hud}>
        <div>{location}
          {playing && layer===1 && darkHud?.equipped && <div className={s.goal}>{t('Светочи','Flares')} · {darkHud.remaining} / {capacity}</div>}
          {playing && layer === 0 && <>{missionReady && <div className={s.goal}>{t('Найти инженера','Find the engineer')}</div>}<MissionNote goal={goalId} text={quest.objectiveFor(language)} notice={shownMission} visible={missionReady}/></>}
        </div>
        {!inspectingTree && <div className={s.tools}>
          {touch && playing && audioButton}
          {mode === 'tour' && <>{audioButton}<button onClick={finish}>{t('Пропустить','Skip')}</button></>}
          <button onClick={pause} aria-label={t('Пауза','Pause')}>{locked ? 'Esc' : 'Ⅱ'} &nbsp; {t('Пауза','Pause')}</button>
        </div>}
      </div>}
      {playing && treeInspection === 'looking' && <InspectionLook view={treeView} onExit={returnFromTree} onSkipCaption={skipCaption}/>}
      {touring && <input className={s.timeline} ref={slider} type="range" min="0" max={duration} step=".1"
        aria-label={t('Перемотка тура','Seek through tour')} defaultValue={tour.time} hidden={mode === 'pause'}
        onChange={e => { tour.time = e.currentTarget.valueAsNumber; tour.seek = true }}/>}
      {page === null && (menu || mode === 'landing' || mode === 'finish') &&
        <div className={s.menuShell} data-deploying={mode === 'landing'} inert={mode === 'landing'}>
        <header className={s.header}>
          <div className={s.brand}><img src="/mark.svg" width="48" height="28" alt=""/>wwwitch</div>
          <div className={s.headerMenu}>{nav}{languageSelector}</div>
        </header>
        {(mode === 'title' || mode === 'landing') && <Start tracker={lifeTracker} ready={ready} failed={failed} found={found}
          resume={() => open('resume')} deploy={() => start('play')}/>}
        {mode === 'pause' && <section className={s.hero}>
          <p className={s.role}><i/>{layerName(layer)}</p>
          <h1>{t('Пауза','Paused')}</h1>
          <div className={`${s.actions} ${s.pauseActions}`}>
            <button className={s.primary} onClick={() => start(tour.source)}>{t('Продолжить','Resume')} <Arrow/></button>
            <button className={s.secondary} onClick={restart}>{t('Начать заново','Start over')}</button>
            <button className={s.secondary} onClick={home}>{t('В меню','Main menu')}</button>
          </div>
        </section>}
        {import.meta.env.DEV && menu && !failed &&
          <details className={s.devLocations} onKeyDown={ev=>{if(ev.key==='Enter')ev.stopPropagation()}}>
            <summary>{t('Локации','Locations')} · DEV</summary>
            <div className={s.devLocationOptions} role="group" aria-label={t('Выбор локации','Select a location')}>
              {devLocations.map(destination=>
                <button type="button" key={destination.checkpoint} disabled={!ready}
                  onClick={()=>openDevLocation(destination)}>{layerName(destination.layer)}</button>)}
            </div>
          </details>}
        <footer className={s.footer}>
          <div className={s.tools}>
            {audioButton}
            {mode === 'finish' ? <button onClick={home}>{t('В меню','Main menu')}</button>
            : !failed && <button className={s.help} onClick={() => open('controls')} disabled={!ready}>
              <svg width="23" height="16" viewBox="0 0 23 16" fill="none" stroke="currentColor" aria-hidden="true">
                <path d="M1 1h21v14H1zM6 11.5h11M4 5h2m2 0h2m2 0h2m2 0h2M4 8h2m2 0h2m2 0h2m2 0h2" strokeWidth="1.3"/>
              </svg> {t('Управление','Controls')}
            </button>}
          </div>
          {(mode === 'title' || mode === 'landing')
            ? <div className={s.sector}><i/> {t('Участок','Sector')} {station04} &nbsp;/&nbsp; {t('Дрон','Drone')}</div>
            : location}
        </footer>
      </div>}
      {(picking || pickerLeaving) && <RecordPicker record={record} leaving={!picking} arrived={arrivedSleeves} side04={side04}
        onFlip={flipRecordSide} flipLocked={flipLocked} enabled={enabled} onSound={toggleAudio}
        onHover={setHovered} onSelect={selectRecord} onEject={()=>changeRecord(null)} onClose={()=>closePicker()}/>}
      {mode==='landing' && <div ref={deploymentShade} className={s.lanternShade} data-deployment-shade="" aria-hidden="true"/>}
      <div ref={gridShade} className={s.lanternShade} aria-hidden="true" data-grid-shade=""/>
      <div ref={lanternShade} className={s.lanternShade} aria-hidden="true" data-lantern-shade=""/>
      {panel && <Sheet page={panel.page} touch={touch} paused={mode === 'pause'} inWorld={panel.inWorld}
        navigate={next => setPanel({ page: next, inWorld: panel.inWorld, back: panel.page === 'resume' ? 'resume' : undefined })}
        close={closePanel} play={() => start(mode === 'pause' ? tour.source : 'play')}
        preview={mode === 'title' ? () => start('tour') : undefined}/>}
    </main>
  )
}
