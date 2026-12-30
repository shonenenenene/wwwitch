import { activeEquipment, cycleEquipment, stowFlare } from './shaft/equipment'
import {
  Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type MouseEvent as ReactMouseEvent, type ReactNode,
} from 'react'
import { Controls, InspectionLook, useMovement } from './shaft/Controls'
import { createInspectionPointer, type InspectionView, type TreeInspection } from './shaft/inspectionInput'
import { neutral, reset, spawn, liftPanel, requestDescent } from './shaft/motion'
import { useInputModality } from './shaft/inputModality'
import { ActionGesture } from './shaft/ActionGesture'
import { toggleCart } from './shaft/treeCart'
import { createLanternTravel, returnToTower } from './shaft/returnLantern'
import { yardAction } from './shaft/yardActions'
import { aimedQuestYardAction, aimedYardAction, blowerWorldAction } from './shaft/robotScanner'
import { interactionReachBonus } from './shaft/interactionAim'
import { createIntroQuest } from './shaft/introQuest'
import { carriesBlower,heldToolRelease,nearestBroom,createBroomHold,sweepWindupMs,useBroom,throwShaftBlower,takeShaftBlower, type SweepDirection } from './shaft/yardSweeping'
import { Caption } from './Caption'
import { captionMaxTapMs,createCaptionInputGuard } from './shaft/captionLane'
import { createRunSave } from './shaft/runSave'
import { layers, layerAt, checkpoints, streamStart, waterfall } from './shaft/route'
import { stationLayer } from './shaft/station04'
import { duration, type Mode } from './shaft/tour'
import { Soundscape } from './shaft/audio'
import type { VinylRecord, VinylSide } from './shaft/vinyl'
import { Sheet, type Page } from './Sheet'
import { navigatePanel, previousPanel, type PanelRoute } from './panelNavigation'
import { RecordPicker } from './RecordPicker'
import { MissionNote } from './MissionNote'
import { createMissionNotice,firstMissionDelay } from './missionNotice'
import { createPickerPointerGate } from './shaft/pickerPointer'
import { createRecordFlipGate } from './shaft/recordFlipGate'
import { createDarkGear, resetDarkGear } from './shaft/darkGear'
import { devLocations, placeAtDevLocation } from './shaft/devLocations'
import { DarkPanel, type DarkHud, type DarkInput } from './shaft/DarkPanel'
import { Start, type SceneStage } from './intro/Start'
import { LanguageContext, pick, readLanguage, writeLanguage, type Language } from './i18n'
import { placeAtDeployment } from './intro/flight'
import { readDeployed, rememberDeployment, clearDeployment } from './intro/instruments'
import s from './App.module.css'
import hudUi from './GameplayHUD.module.css'
import {PauseSummary,SettingsPanel} from './PauseSummary'
import {cleanliness,createHudContext,readHud,routeTask,writeHud} from './gameplayHud'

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
  const [hudContext]=useState(createHudContext)
  const [cleanupNotice]=useState(createHudContext)
  const [showHud,setShowHud]=useState(()=>readHud())
  const goalAnnounced=useRef<string|null>(null)
  const gridShade=useRef<HTMLDivElement>(null)
  const [,setQuestRevision] = useState(0)
  const refreshQuest = useCallback(()=>setQuestRevision(n=>n+1),[])
  const [lanternTravel] = useState(createLanternTravel)
  const [travelling, setTravelling] = useState(false)
  const lanternShade = useRef<HTMLDivElement>(null)
  const [panel, setPanel] = useState<PanelRoute|null>(null)
  const page = panel?.page ?? null
  const [{item,pickupRack}, setNearby] = useState<{item:ReturnType<typeof yardAction>;pickupRack?:number}>({item:null})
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
  const [captionInput]=useState(createCaptionInputGuard)
  const captionTap=useRef<{id:number;line:number;started:number;travel:number;x:number;y:number}|null>(null)
  const [treePointer] = useState(createInspectionPointer)
  const [treeView] = useState<InspectionView>(()=>({yaw:0,pitch:0}))
  const [pickerPointer] = useState(createPickerPointerGate)
  const [sceneStage, setSceneStage] = useState<SceneStage>('module')
  const [contextLost,setContextLost] = useState(false)
  const ready = sceneStage === 'ready' && !contextLost
  const [found, setFound] = useState(false)
  const [hasDeployed, setHasDeployed] = useState(()=>readDeployed())
  const [titleSettings,setTitleSettings]=useState(false)
  const titleSettingsButton=useRef<HTMLButtonElement>(null)
  const instruments=useRef<HTMLDivElement>(null)
  const returnToPanelTrigger=useRef<'start-dossier'|'pause-dossier'|'header-dossier'|null>(null)
  function recordDeployment(){
    if(!hasDeployed){rememberDeployment();setHasDeployed(true)}
  }
  const [failed, setFailed] = useState(false)
  const [layer, setLayer] = useState(0)
  const [inCurrent,setInCurrent]=useState(false)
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
  const broomChargeHint=useRef<HTMLSpanElement>(null)
  const broomButton=useRef<HTMLButtonElement>(null)
  const broomClick=useRef<{id:number;until:number}|null>(null)
  const [gear] = useState(createDarkGear)
  const [save]=useState(()=>createRunSave())
  const [session]=useState(()=>({player,input,quest,gear}))
  useEffect(()=>{
    const flush=()=>save.capture(session)
    window.addEventListener('pagehide',flush)
    return ()=>window.removeEventListener('pagehide',flush)
  },[save,session])
  const [darkInput] = useState<DarkInput>(()=>({take:false,ignite:false,holding:false,release:false,cancel:false}))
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
  const {touch,current:inputMode} = useInputModality()
  function setItem(next:ReturnType<typeof yardAction>){
    const rack=next==='takeBroom'?nearestBroom(player.broom,player.x,player.z,player.y,interactionReachBonus(inputMode.current))?.rack:undefined
    setNearby(previous=>previous.item===next && previous.pickupRack===rack ? previous : {item:next,pickupRack:rack})
  }
  const touchUnlock=useRef(false)
  const playing = mode === 'play'
  const intro = mode === 'title' || mode === 'landing'
  const touring = mode === 'tour' || (mode === 'pause' && tour.source === 'tour')
  const menu = mode === 'title' || mode === 'pause'
  const inspectingTree = treeInspection !== 'outside'
  const gridSequence=quest.gridSequence
  const goalId=quest.goalId, missionReady=shownMission.ready
  useEffect(()=>{if(quest.setCaptionLanguage(language))refreshQuest()},[quest,language,refreshQuest])
  const advanceMissionNotice=useCallback((dt:number)=>{
    save.capture(session,dt)
    const carried=-player.z>=streamStart && -player.z<waterfall.pool
    if(carried!==inCurrent)setInCurrent(carried)
    const notice=shownMission.advance(dt)
    const context=hudContext.advance(layer===0?`0:${quest.goalId}`:String(layer),dt)
    const cleanup=cleanupNotice.advance(String(player.broom.cleanup.removed.size),dt)
    if(notice || context || cleanup)refreshQuest()
  },[shownMission,hudContext,cleanupNotice,refreshQuest,layer,quest,player,inCurrent,save,session])
  useEffect(()=>{
    if(!playing || layer!==0 || gridSequence || !missionReady || goalAnnounced.current===goalId)return
    goalAnnounced.current=goalId
    sound.objectiveCue()
  },[playing,layer,goalId,missionReady,gridSequence,sound])
  useMovement(input, playing && !picking && !inspectingTree && !travelling && !gridSequence)

  const lockMouse = useCallback(async () => {
    const target = stage.current
    if (pickerOpen.current || treeOpen.current || inputMode.current==='touch' || !target?.requestPointerLock || document.pointerLockElement) return
    // После Esc браузер может отклонить даже явное «Продолжить».
    // При отказе оставляем доступными клик по сцене и обзор перетаскиванием.
    try { await target.requestPointerLock() }
    catch { /* Захват недоступен в этом браузере. */ }
  }, [inputMode])

  useEffect(()=>{
    if(touch && locked && document.pointerLockElement===stage.current){
      touchUnlock.current=true
      document.exitPointerLock()
    }
  },[touch,locked])

  const skipCaption=useCallback((id:number)=>{
    const skipped=quest.skipCaption(id)
    if(!skipped)return false
    if(skipped==='radio')sound.clearRadioGreeting()
    refreshQuest()
    return true
  },[quest,sound,refreshQuest])

  const inspectionCaption=useCallback((press=false)=>{
    const ready=press?captionInput.begin(performance.now(),quest.readyCaptionId):quest.readyCaptionId
    return ready??(quest.speech?-1:null)
  },[quest,captionInput])

  function captureCaptionStart(ev:ReactPointerEvent<HTMLElement>){
    broomClick.current=null
    captionTap.current=null
    if(!playing || picking || inspectingTree || travelling || player.broom.held || layer!==0 || page!==null || !ev.isPrimary || ev.button!==0
      || ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey)return
    // Do not steal real HUD controls, menu clicks, or record interactions.
    if(ev.target!==stage.current && !(ev.target instanceof Element && ev.target.matches('canvas,[data-view-surface]')))return
    const line=captionInput.begin(performance.now(),quest.readyCaptionId)
    if(line!==null)captionTap.current={id:ev.pointerId,line,started:performance.now(),x:ev.clientX,y:ev.clientY,travel:0}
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
      || performance.now()-tap.started>captionMaxTapMs || !skipCaption(tap.line))return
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
  const swing=useRef<{dir:SweepDirection;start:number;id:number|'mouse'}|null>(null)
  function stopSwing(){
    swing.current=null
    player.broom.windup=0
  }
  const cancelBroomHold=useCallback(()=>{
    stopSwing()
    broomHold.cancel()
    cancelAnimationFrame(broomChargeFrame.current)
    broomButton.current?.style.removeProperty('--broom-charge')
    broomChargeHint.current?.style.removeProperty('--broom-charge')
  },[broomHold])
  const pause = useCallback(() => {
    save.capture(session)
    cancelLantern()
    cancelBroomHold()
    darkInput.take = darkInput.ignite = darkInput.release = darkInput.holding = false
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
  }, [cancelLantern, cancelBroomHold, darkInput, finishTreeInspection, quest, resetFlip, save, session])
  const handleContextChange = useCallback((lost:boolean) => {
    if (lost) pause()
    setContextLost(lost)
  }, [pause])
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
    hudContext.reset()
    cleanupNotice.reset()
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
    darkInput.take=darkInput.ignite=darkInput.holding=darkInput.release=darkInput.cancel=false
    sound.clearRadioGreeting()
    clearSessionMenus()
    tour.seek=true
    setLayer(0)
  }
  function home() {
    save.capture(session)
    save.disable()
    resetSession()
    setFound(false)
    setMode('title')
  }
  function resetProgress(){
    save.clear()
    clearDeployment()
    setHasDeployed(false)
    setTitleSettings(false)
    setPanel(null)
    home()
  }
  function closeTitleSettings(){
    setTitleSettings(false)
    requestAnimationFrame(()=>titleSettingsButton.current?.focus({preventScroll:true}))
  }
  function restart() {
    resetSession()
    placeAtDeployment(player,input)
    save.enable()
    save.capture(session)
    start('play',null,true)
  }
  function openDevLocation(destination:(typeof devLocations)[number]) {
    if (!import.meta.env.DEV || failed || !ready) return
    save.disable()
    placeAtDevLocation(player,input,gear,destination)
    shownMission.clear()
    // Scene shortcuts are for reviewing locations independently, without replaying the story.
    quest.reset(destination.layer===0?'powered':'read')
    player.serviceLamp=quest.lamp
    refreshQuest()
    darkInput.take=darkInput.ignite=darkInput.holding=darkInput.release=darkInput.cancel=false
    clearSessionMenus()
    tour.seek=true
    setLayer(destination.layer)
    start('play',null,true)
  }
  function open(p: Page, trigger:typeof returnToPanelTrigger.current=null) {
    returnToPanelTrigger.current=trigger
    pause()
    setPanel({ page: p, inWorld: playing })
  }
  useEffect(()=>{
    if(!playing && player.cart.held)toggleCart(player)
  },[playing,player])

  function useCart() {
    if (!playing || treeOpen.current || lanternTravel.active || gridSequence || player.broom.held) return
    if(!player.cart.held && aimedYardAction('tree',player,input)!=='tree')return
    if(toggleCart(player,interactionReachBonus(inputMode.current)))stowFlare(gear)
    stage.current?.focus({preventScroll:true})
  }
  function pressCart() {
    // Не меняем действие при запаздывании подсказки на один кадр.
    if (player.cart.held !== (item === 'rolling')) return
    useCart()
  }

  function descend() {
    if (!quest.liftUnlocked || liftPanel(player)!=='ready') return
    requestDescent(player,quest.powered,quest.liftUnlocked)
    stage.current?.focus({preventScroll:true})
  }

  function arriveAtTower() {
    if (!returnToTower(player,input,interactionReachBonus('touch'))) return
    resetDarkGear(gear,true)
    save.capture(session)
    darkInput.take=darkInput.ignite=darkInput.holding=darkInput.release=darkInput.cancel=false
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
  const canUseHandTool=playing && gear.lookAge<0 && !picking && !inspectingTree && !travelling && !gridSequence && page===null && !hidden
  const broomInputActive=canUseHandTool && layer===0
  const {percent}=cleanliness(player.broom.cleanup)
  const showCleanup=broomInputActive && percent>0 && (player.broom.held || cleanupNotice.revealed)
  const selected=activeEquipment(player.broom,gear)
  const hasEquipment=player.broom.owned.some(Boolean) || gear.equipped
  const flareInHand=selected==='flare'
  const shaftBlower=carriesBlower(player.broom) && layer===1 && !inCurrent
  const shaftThrowActive=canUseHandTool && shaftBlower && player.liftProgress===1 && !gear.engulf
  const blowerInputActive=canUseHandTool && !inCurrent && carriesBlower(player.broom)
  const throwInputActive=broomInputActive || shaftThrowActive
  useEffect(()=>{
    if(!throwInputActive)cancelBroomHold()
    window.addEventListener('blur',cancelBroomHold)
    return ()=>{window.removeEventListener('blur',cancelBroomHold);cancelBroomHold()}
  },[throwInputActive,cancelBroomHold])

  const [,refreshHandTool]=useState(0)
  const blowerTrigger=useRef<HTMLButtonElement>(null)
  const blowerPointer=useRef<number|'mouse'|'key'|null>(null)
  const stopBlower=useCallback(()=>{
    blowerPointer.current=null;blowerTrigger.current?.removeAttribute('data-running')
    player.broom.blowing=false
    sound.blower(false)
  },[player,sound])
  function startBlower(id:number|'mouse'|'key'){
    if(!blowerInputActive || !carriesBlower(player.broom) || player.broom.charge || gear.engulf || blowerPointer.current!==null)return
    blowerPointer.current=id;player.broom.blowing=true;blowerTrigger.current?.setAttribute('data-running','');sound.blower(true)
  }
  useEffect(()=>{
    if(!blowerInputActive)stopBlower()
    const released=(ev:PointerEvent)=>{if(ev.pointerId===blowerPointer.current || (ev.pointerType==='mouse' && blowerPointer.current==='mouse'))stopBlower()}
    const mouseReleased=()=>{if(blowerPointer.current==='mouse')stopBlower()}
    const visibility=()=>{if(document.hidden)stopBlower()}
    window.addEventListener('pointerup',released);window.addEventListener('pointercancel',released)
    window.addEventListener('mouseup',mouseReleased);window.addEventListener('blur',stopBlower)
    document.addEventListener('visibilitychange',visibility)
    return ()=>{window.removeEventListener('pointerup',released);window.removeEventListener('pointercancel',released)
      window.removeEventListener('mouseup',mouseReleased);window.removeEventListener('blur',stopBlower)
      document.removeEventListener('visibilitychange',visibility);stopBlower()}
  },[blowerInputActive,stopBlower])

  function switchEquipment(direction:1|-1){
    if(!canUseHandTool || gear.engulf || player.cart.held || inCurrent)return
    if(!cycleEquipment(player.broom,gear,direction))return
    stopBlower()
    cancelBroomHold()
    darkInput.ignite=darkInput.holding=darkInput.release=darkInput.take=false
    darkInput.cancel=true
    if(layer===0)setItem(aimedQuestYardAction(quest,player,input,inputMode.current))
    refreshHandTool(n=>n+1)
  }
  useEffect(()=>{
    if(!canUseHandTool || !hasEquipment || inCurrent || player.cart.held)return
    const wheel=(ev:WheelEvent)=>{
      if(!ev.deltaY || ev.ctrlKey || ev.metaKey || ev.defaultPrevented)return
      ev.preventDefault()
      switchEquipment(ev.deltaY<0 ? -1 : 1)
    }
    window.addEventListener('wheel',wheel,{passive:false})
    return ()=>window.removeEventListener('wheel',wheel)
  })

  function blowerInteraction(){
    if(!carriesBlower(player.broom))return false
    if(quest.dollInteractionActive)return true
    if(liftPanel(player)!==null)return true
    return layer===1 ? gear.prompt.startsWith('E ·') : !!blowerWorldAction(quest,player,input,inputMode.current)
  }
  function pressBroom(source:'key'|'button'|number){
    if(blowerInteraction() || (!shaftThrowActive && (!broomInputActive || !player.grounded || player.liftProgress!==0)) ||
      !broomHold.begin(source,player.broom,performance.now()))return false
    if(player.broom.rack===1)stopBlower()
    const charge=(now:number)=>{
      const progress=broomHold.update(player.broom,now)
      if(!progress){cancelBroomHold();return}
      broomButton.current?.style.setProperty('--broom-charge',String(progress))
      broomChargeHint.current?.style.setProperty('--broom-charge',String(progress))
      broomChargeFrame.current=requestAnimationFrame(charge)
    }
    broomChargeFrame.current=requestAnimationFrame(charge)
    return true
  }
  function releaseBroom(source:'key'|'button'|number){
    const strength=broomHold.finish(source,player.broom,performance.now())
    if(strength===null)return
    cancelBroomHold()
    if(blowerInteraction())return
    if(shaftThrowActive){
      if(strength===0)return
      if(throwShaftBlower(player.broom,player,input.yaw,input.pitch,strength)){
        stopBlower()
        refreshHandTool(n=>n+1)
        stage.current?.focus({preventScroll:true})
      }
    }else if(broomInputActive)putBroom(strength)
  }
  function putBroom(strength=0){
    if(!broomInputActive || !player.grounded || player.liftProgress!==0 || !player.broom.held)return
    const target=heldToolRelease(player.broom,player.x,player.z,player.y,strength)
    if(!target || !useBroom(player.broom,target,player.x,player.z,input.yaw,performance.now(),
      -1,player.y,player.cart,strength,input.pitch))return
    if(player.broom.rack===1)stopBlower()
    setItem(aimedQuestYardAction(quest,player,input,inputMode.current))
    stage.current?.focus({preventScroll:true})
  }
  function beginSwing(dir:SweepDirection,id:number|'mouse'){
    const start=performance.now()
    const b=player.broom
    if(!canUseHandTool || inCurrent || swing.current || b.charge || b.rack!==0 || !b.held || start<b.readyAt)return
    const action=swing.current={dir,start,id}
    const pull=()=>{
      if(swing.current!==action)return
      if(!b.held || b.rack!==0 || b.charge){stopSwing();return}
      b.windup=dir*Math.min(1,(performance.now()-start)/sweepWindupMs)
      if(Math.abs(b.windup)<1)requestAnimationFrame(pull)
    }
    pull()
  }
  function releaseSwing(id:number|'mouse',dir:SweepDirection){
    const held=swing.current
    if(held?.id!==id || held.dir!==dir)return
    stopSwing()
    sweep(dir,Math.min(1,(performance.now()-held.start)/sweepWindupMs))
  }
  useEffect(()=>{
    const up=(ev:MouseEvent)=>{
      if(ev.button===0 || ev.button===2)releaseSwing('mouse',ev.button===0?-1:1)
    }
    window.addEventListener('mouseup',up)
    return ()=>window.removeEventListener('mouseup',up)
  })
  function sweep(direction:SweepDirection,force=0){
    if(!canUseHandTool || inCurrent || !player.broom.held || !player.grounded)return
    useBroom(player.broom,'sweep',player.x,player.z,input.yaw,performance.now(),direction,player.y,player.cart,force,input.pitch)
  }
  function broomMouse(ev:ReactMouseEvent<HTMLElement>){
    if(inputMode.current==='touch' || (ev.nativeEvent as MouseEvent & {sourceCapabilities?:{firesTouchEvents:boolean}}).sourceCapabilities?.firesTouchEvents ||
      !player.broom.held || !(ev.button===0 || ev.button===2) || ev.altKey || ev.metaKey || ev.ctrlKey)return
    if(ev.target!==stage.current && !(ev.target instanceof Element && ev.target.matches('canvas,[data-view-surface]')))return
    if(carriesBlower(player.broom)){if(ev.button===0)startBlower('mouse');return}
    beginSwing(ev.button===0?-1:1,'mouse')
  }
  function interact() {
    // Сразу после F подсказка предыдущего кадра ещё может показывать «Отпустить».
    if (!playing || gear.lookAge>=0 || treeOpen.current || lanternTravel.active || gridSequence || inCurrent) return
    cancelBroomHold()
    if(liftPanel(player)!==null){ stopBlower(); descend(); return }
    if(layer===1 && player.liftProgress===1){
      if(item==='takeBroom' && player.grounded && takeShaftBlower(player.broom,player,input.yaw,interactionReachBonus(inputMode.current))){
        stowFlare(gear)
        refreshHandTool(n=>n+1)
        setItem(null);stage.current?.focus({preventScroll:true})
      }else darkInput.take=true
      return
    }
    const target=aimedQuestYardAction(quest,player,input,inputMode.current)
    if(layer===0 && player.broom.held && target!=='takeBroom'){
      if(!carriesBlower(player.broom)||target==='dropBroom'||target==='returnBroom'){putBroom();return}
      if(target)stopBlower()
    }
    if (target === 'returnLantern') {
      if (reduced) arriveAtTower()
      else if (lanternTravel.start()) setTravelling(true)
    } else if (target === 'doll') {
      if(quest.interactDoll()) refreshQuest()
      stage.current?.focus({preventScroll:true})
    } else if (target === 'upperPanel') {
      if(quest.inspectFeeder()) refreshQuest()
      stage.current?.focus({preventScroll:true})
    } else if (target === 'pylonPanel') {
      if(!quest.usePanel()) return
      player.serviceLamp=quest.lamp
      refreshQuest()
      stage.current?.focus({preventScroll:true})
    } else if (target === 'takeBroom') {
      stopBlower()
      if(useBroom(player.broom,target,player.x,player.z,input.yaw,performance.now(),-1,player.y,undefined,0,0,interactionReachBonus(inputMode.current))){
        stowFlare(gear)
        refreshHandTool(n=>n+1)
      }
      setItem(aimedQuestYardAction(quest,player,input,inputMode.current))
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
      if(!quest.powered)return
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
  useEffect(()=>{
    const trigger=returnToPanelTrigger.current
    if(!panel && (menu || mode==='finish') && trigger){
      stage.current?.querySelector<HTMLButtonElement>('[data-'+trigger+']')?.focus({preventScroll:true})
      returnToPanelTrigger.current=null
    }
  },[menu,mode,panel])
  function openStartDossier(){open('resume','start-dossier')}
  function closePanel() {
    const back=previousPanel(panel)
    if (back) setPanel(back)
    else if (panel?.inWorld && !failed) start('play')
    else setPanel(null)
  }
  function toggleAudio() {
    const defer = failed || mode === 'pause'
    const active = sound.toggle(!enabled && !defer, record)
    setAudio(defer ? !enabled : active)
  }
  function start(next: 'play' | 'tour', selected = record, skipLanding = false) {
    if (failed || !ready) return
    tour.source = next
    setPanel(null)
    returnToPanelTrigger.current=null
    if(next==='play' && mode==='title' && !skipLanding){
      setTitleSettings(false)
      if(save.current){
        resetSession()
        save.restore(session)
        refreshQuest()
        setLayer(layerAt(-player.z,player.y+1.7,player.x))
        setInCurrent(-player.z>=streamStart && -player.z<waterfall.pool)
        skipLanding=true
      }else{
        placeAtDeployment(player,input)
        if(reduced)recordDeployment()
      }
      save.enable()
    }
    const deploy = next === 'play' && !skipLanding && !reduced &&
      (mode === 'title' || (mode === 'pause' && interruptedLanding.current))
    setMode(deploy ? 'landing' : next)
    setAudio(sound.toggle(enabled, next === 'play' ? selected : null))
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
      // A hybrid can switch to touch while the camera owns the mouse. Releasing
      // for that gesture is not an Escape, including during a tree inspection.
      if(!captured && touchUnlock.current){
        touchUnlock.current=false
        treePointer.start(false)
        return
      }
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
        save.capture(session)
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
  }, [cancelLantern, pause, pickerPointer, returnFromTree, treePointer, save, session])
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
    if (!canUseHandTool || inCurrent || !flareInHand) return
    let flareHeld=false
    const cancel=()=>{
      flareHeld=false
      darkInput.ignite=darkInput.holding=darkInput.release=false
      darkInput.cancel=true
    }
    const down=(ev:MouseEvent)=>{
      if(ev.button!==2 || gear.stowed || inputMode.current==='touch' || darkInput.holding || gear.engulf || gear.swing || gear.igniting || !gear.hasFlare ||
        !(ev.target===stage.current || (ev.target instanceof Element && ev.target.matches('canvas,[data-view-surface]'))))return
      ev.preventDefault()
      if(!gear.lit){darkInput.ignite=true;return}
      flareHeld=true;darkInput.holding=true
    }
    const up=(ev:MouseEvent)=>{
      if(ev.button!==2||!flareHeld)return
      if(inputMode.current==='touch' || !darkInput.holding){cancel();return}
      flareHeld=false;darkInput.holding=false;darkInput.release=true
    }
    const direct=(ev:PointerEvent)=>{if(flareHeld && ev.pointerType!=='mouse')cancel()}
    window.addEventListener('pointerdown',direct,true)
    window.addEventListener('mousedown',down)
    window.addEventListener('mouseup',up)
    window.addEventListener('blur',cancel)
    return ()=>{
      window.removeEventListener('pointerdown',direct,true)
      window.removeEventListener('mousedown',down)
      window.removeEventListener('mouseup',up)
      window.removeEventListener('blur',cancel)
      cancel()
    }
  },[darkInput,gear,canUseHandTool,inCurrent,flareInHand,inputMode])

  useEffect(() => {
    const key = (ev: KeyboardEvent) => {
      if (ev.repeat || ev.ctrlKey || ev.altKey || ev.metaKey || page !== null || titleSettings) return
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
        if (mode === 'title' && (failed || !ready)) openStartDossier()
        else start(mode === 'title' ? 'play' : tour.source)
      }
      if (gridSequence && playing) return
      if (playing && ev.code === 'KeyR' && !inCurrent) {
        cancelLantern()
        cancelBroomHold()
        reset(player, input)
        if(player.checkpoint===0) placeAtDeployment(player,input)
        darkInput.ignite=darkInput.holding=darkInput.release=false
        darkInput.cancel=true
        if(player.checkpoint===0)resetDarkGear(gear)
        changeRecord(null)
      }
      if (playing && ev.code === 'KeyE') {
        if(item!=='takeBroom' && !blowerInteraction() && (shaftThrowActive || (player.broom.held && layer===0)) && liftPanel(player)===null){ev.preventDefault();pressBroom('key')}
        else interact()
      }
      if (playing && ev.code === 'KeyF') useCart()
    }
    const up=(ev:KeyboardEvent)=>{if(ev.code==='KeyE')releaseBroom('key')}
    window.addEventListener('keydown', key)
    window.addEventListener('keyup',up)
    return ()=>{window.removeEventListener('keydown',key);window.removeEventListener('keyup',up)}
  })

  const handAction=item==='dropBroom'||item==='returnBroom'
  const holdingBroom=layer===0 && handAction && !(carriesBlower(player.broom)&&quest.dollInteractionActive)
  const holdingBlower=holdingBroom && carriesBlower(player.broom)
  const blowerDischarge=touch ?
    <button type="button" ref={blowerTrigger} className={s.blowerTrigger} aria-label={t('Сдувать • удерживать','Blow • hold')}
      onPointerDown={ev=>{if(ev.button===0){ev.preventDefault();ev.currentTarget.setPointerCapture(ev.pointerId);startBlower(ev.pointerId)}}}
      onLostPointerCapture={ev=>{if(blowerPointer.current===ev.pointerId)stopBlower()}}
      onKeyDown={ev=>{if(ev.code==='Space'||ev.code==='Enter'){ev.preventDefault();if(!ev.repeat)startBlower('key')}}}
      onKeyUp={ev=>{if(ev.code==='Space'||ev.code==='Enter'){ev.preventDefault();if(blowerPointer.current==='key')stopBlower()}}}
      onBlur={()=>{if(blowerPointer.current==='key')stopBlower()}}>
      <kbd>{t('Удерживать','Hold')}</kbd> {t('Сдувать','Blow')}
    </button> : <span className={s.equipmentHint}>
      <kbd>{t('Удерживать ЛКМ','Hold LMB')}</kbd> {t('Сдувать','Blow')}
    </span>
  const sweepActions=selected==='broom' && !inCurrent ? <div className={s.broomActions} role="group" aria-label={t('Подметать','Sweep')}>
            {([-1,1] as const).map(d=><button type="button" key={d}
              aria-label={d<0?t('Подмести влево','Sweep left'):t('Подмести вправо','Sweep right')}
              onPointerDown={ev=>{if(ev.button===0){ev.currentTarget.setPointerCapture(ev.pointerId);beginSwing(d,ev.pointerId)}}}
              onPointerUp={ev=>releaseSwing(ev.pointerId,d)}
              onLostPointerCapture={ev=>{if(swing.current?.id===ev.pointerId)stopSwing()}}
              onClick={ev=>{if(ev.detail===0 && ev.nativeEvent.type==='click' && !('pointerType' in ev.nativeEvent && ev.nativeEvent.pointerType))sweep(d)}}>
              {!touch && <kbd>{d<0?t('ЛКМ','LMB'):t('ПКМ','RMB')}</kbd>}
              {d<0?t('Замах влево','Wind up left'):t('Замах вправо','Wind up right')}
            </button>)}
          </div> : null
  const shaftTools=layer!==0 && !inCurrent && (carriesBlower(player.broom) || sweepActions) ? <>
          {carriesBlower(player.broom) && blowerDischarge}
          {sweepActions}
          {shaftThrowActive && !darkHud?.canTake && (touch ? <button type="button" ref={broomButton} className={s.shaftBlowerThrow}
            aria-label={t('Удерживать, чтобы выбросить воздуходувку','Hold to throw the blower')}
            onPointerDown={ev=>{if(ev.button===0&&pressBroom(ev.pointerId)){ev.preventDefault();ev.currentTarget.setPointerCapture(ev.pointerId)}}}
            onPointerUp={ev=>releaseBroom(ev.pointerId)}
            onLostPointerCapture={ev=>{if(broomHold.owns(ev.pointerId))cancelBroomHold()}}
            onPointerCancel={ev=>{if(broomHold.owns(ev.pointerId))cancelBroomHold()}}
            onContextMenu={ev=>ev.preventDefault()}
            onKeyDown={ev=>{if(ev.code==='Space'||ev.code==='Enter'){ev.preventDefault();if(!ev.repeat)pressBroom('button')}}}
            onKeyUp={ev=>{if(ev.code==='Space'||ev.code==='Enter'){ev.preventDefault();releaseBroom('button')}}}
            onBlur={()=>{if(broomHold.owns('button'))cancelBroomHold()}}>
            <ActionGesture touch inputKey="E" hold={t('Выбросить воздуходувку','Throw blower')}/>
          </button> : <span className={s.equipmentHint} ref={el=>{broomChargeHint.current=el}}>
            <ActionGesture touch={false} inputKey="E" hold={t('Выбросить воздуходувку','Throw blower')}/>
          </span>)}
        </> : undefined
  const toolNames={broom:t('Веник','Broom'),blower:t('Воздуходувка','Blower'),flare:t('Светоч','Flare'),empty:t('Свободные руки','Hands free')}
  const prompts = {
    desk:t('Проверить компьютер','Check the computer'), tree:t('Осмотреть бонсай','Inspect bonsai'), rolling:t('Отпустить','Let go'),
    takeBroom:pickupRack===1?t('Взять воздуходувку','Pick up the blower'):t('Взять веник','Pick up the broom'), dropBroom:t('Положить','Put down'),returnBroom:t('Вернуть','Return'),
    returnLantern:t('Вернуться к ЛЭП','Return to the tower'),
    upperPanel:t('Проверить электрощиток','Inspect the electrical panel'),
    serviceLantern:t('Осмотреть фонарь','Inspect the lantern'),
    doll:'…',
    pylonPanel:t('Восстановить питание','Restore power'),
    radio: readError ? t('Выбрать пластинку · запись не читается','Choose a record · Playback failed') : t('Выбрать пластинку','Choose a record'),
  }
  const savedPlace=save.current && (save.current.tower ? t('Под ЛЭП','Power tower') :
    layerName(layerAt(checkpoints[save.current.checkpoint])))
  const droneMenu=(mode==='title' && !titleSettings) || mode==='landing'
  const languageSelector=<div className={s.language} role="group" aria-label={t('Язык игры','Game language')}>
    <button type="button" lang="ru" aria-label="Русский" aria-pressed={language==='ru'} onClick={()=>changeLanguage('ru')}>RU</button>
    <button type="button" lang="en" aria-label="English" aria-pressed={language==='en'} onClick={()=>changeLanguage('en')}>EN</button>
  </div>
  const nav = <nav aria-label={t('Информация','Information')}>
    {mode!=='title' && mode!=='landing' && mode!=='pause' && <button data-header-dossier="" onClick={() => open('resume','header-dossier')}>{t('Карточка Сектор-инженера','Sector Engineer Card')} <Arrow diagonal/></button>}
  </nav>

  const audioButton = <button onClick={toggleAudio} className={s.audio} aria-pressed={enabled} aria-label={t('Звук','Sound')}>
    <span className={s.wave} aria-hidden="true">{[5, 11, 19, 9, 15, 7, 12].map(h => <i key={h} style={{height: h}}/>)}</span>
    {t('Звук','Sound')} <span>{enabled ? t('Вкл','On') : t('Выкл','Off')}</span>
  </button>
  const watchingLance=playing && gear.lookAge>=0
  const overviewGoal=t('Найти инженера','Find the engineer')
  const task=inCurrent ? t('Течение несёт вас · осмотритесь','Carried by the current · look around') : routeTask(language,layer,quest.objectiveFor(language))
  const location = <div className={s.sector}><i/> {stationLayer(layer)} &nbsp;/&nbsp; {layerName(layer)}</div>

  return (
    <main ref={stage} className={s.app} tabIndex={-1} data-play={!menu} data-paused={mode==='pause' || titleSettings} data-ready={ready && !failed}
      onMouseDown={broomMouse} onContextMenu={ev=>{
        if(playing && (layer===1 || flareInHand || player.broom.held) && page===null && !picking && !inspectingTree &&
          (ev.target===stage.current || (ev.target instanceof Element && ev.target.matches('canvas,[data-view-surface]'))))ev.preventDefault()
      }}
      onPointerDownCapture={captureCaptionStart} onPointerMoveCapture={captureCaptionTravel}
      onPointerCancelCapture={()=>{captionTap.current=null}} onClickCapture={captureCaptionClick}
      data-input={touch?'touch':'keys'}
      data-show-hud={!playing || showHud}
      data-action-ready={!!(item || liftStatus!==null || darkHud?.canTake)}
      data-language={language} data-intro={intro} data-failed={failed} data-layer={layer} data-quest={quest.phase} data-shelf-return={pickerLeaving || undefined}>
      {!failed && <SceneBoundary onError={noGraphics}>
        <Suspense fallback={null}>
          <Scene mode={mode} resumeAt={mode==='title' && save.current?.checkpoint ? checkpoints[save.current.checkpoint] : undefined}
            inputMode={inputMode} gridShade={gridShade} input={input} player={player} sound={sound} record={record} reduced={reduced}
            scanFrame={scanFrame} quest={quest} onQuestChange={refreshQuest} onMissionFrame={advanceMissionNotice} gear={gear} darkInput={darkInput} onDarkHud={setDarkHud} onLiftPanel={setLiftStatus}
            picker={picking ? {hovered,side04,turn04,touch} : undefined} onPickerArrival={setArrivedSleeves} onPickerFlipSettled={flipGate.settled}
            treeInspection={treeInspection} inspectionSubject={inspectionSubject} treeView={treeView} onTreeReturned={finishTreeInspection}
            deploymentShade={deploymentShade} lifeTracker={lifeTracker} instruments={instruments} found={found} onFound={() => setFound(true)}
            onLanded={() => {
              interruptedLanding.current = false
              recordDeployment()
              setMode(prev => prev === 'landing' ? 'play' : prev)
            }}
            hidden={hidden || contextLost || (page !== null && ready)} onLayer={setLayer} onNearby={setItem} onStage={setSceneStage}
            onEject={() => changeRecord(null)}
            onContextChange={handleContextChange} onError={noGraphics} onFinish={finish} onLanternFrame={advanceLanternTravel} tour={tour} slider={slider}/>
        </Suspense>
      </SceneBoundary>}
      <div key={page ?? (titleSettings ? 'settings' : !ready && !failed ? 'loading' : mode)} className={s.refocus} aria-hidden="true"/>
      {intro && <div className={s.introShade} aria-hidden="true"/>}
      {playing && !picking && !inspectingTree && !travelling && <>
        {!gridSequence && <Controls input={input} touch={touch && !inCurrent && !watchingLance} swimming={layer===2} lockMouse={()=>{if(!captionTap.current)void lockMouse()}}/>}
        {canUseHandTool && hasEquipment && !inCurrent && !gear.engulf && !player.cart.held && (touch ?
          <button type="button" className={s.cycleTool}
            aria-label={t('Сменить предмет','Cycle item')+' · '+toolNames[selected??'empty']}
            onPointerDown={ev=>{if(ev.pointerType==='touch'&&!ev.isPrimary){ev.preventDefault();switchEquipment(1)}}}
            onClick={()=>switchEquipment(1)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M4 10a8.3 8.3 0 0 1 15-3l1 2m0-5v5h-5M20 14a8.3 8.3 0 0 1-15 3l-1-2m0 5v-5h5"/>
            </svg>
            {t('Сменить','Switch')}
          </button> : showHud && <span className={s.wheelHint}>{t('Колесо ↕','Wheel ↕')} · {toolNames[selected??'empty']}</span>)}
        {canUseHandTool && !inCurrent && darkHud && <DarkPanel state={darkHud} input={darkInput} touch={touch} blowerControls={shaftTools}/>}
        {!darkHud && canUseHandTool && !gear.engulf && shaftTools && <div className={s.equipmentControls}>{shaftTools}</div>}

        {layer===1 && item==='takeBroom' && canUseHandTool && !gear.engulf && <div className={`${s.interact} ${s.shaftBlowerPickup}`} data-equipment-controls="shaft-blower-pickup">
          <button type="button" onPointerDown={ev=>{
            if(ev.pointerType==='touch'&&!ev.isPrimary){ev.preventDefault();interact()}
          }} onClick={interact}>{!touch&&<kbd>E</kbd>} {t('Подобрать воздуходувку','Pick up the blower')}</button>
        </div>}
        {showHud && <div ref={scanFrame} className={s.scanFrame} data-scan-frame="" aria-hidden="true" hidden/>}
        {showHud && !gridSequence && !watchingLance && <div className={s.crosshair} data-world-reticle="" aria-hidden="true">
          <svg width="11" height="11" viewBox="0 0 11 11" stroke="currentColor" fill="none"><path d="M.5 3V.5H3m5 0h2.5V3m0 5v2.5H8m-5 0H.5V8"/></svg>
        </div>}
        {liftStatus==='offline' && <div className={s.liftPanel} role="status">{t('Лифт · нет питания','Lift · No power')}</div>}
        {liftStatus==='computer' && <div className={s.liftPanel} role="status">
          {quest.phase==='life' ? t('Лифт · осмотрите бонсай и компьютер','Lift · Inspect the bonsai and computer') :
            quest.phase==='computer' ? t('Лифт · осмотрите бонсай во дворе','Lift · Inspect the bonsai in the yard') :
            t('Лифт · проверьте компьютер в вагончике','Lift · Check the computer in the trailer')}
        </div>}
        {liftStatus==='ready' && <div className={s.liftPanel}>
          <button type="button" onClick={descend} onPointerDown={ev=>{
            if(ev.pointerType==='touch' && !ev.isPrimary){ev.preventDefault();descend()}
          }}>{!touch && <kbd>E</kbd>} {t('Спуститься','Descend')} ↓ 714 {t('м','m')}</button>
        </div>}
        {layer===0 && !holdingBroom && canUseHandTool && carriesBlower(player.broom) &&
          <div className={s.equipmentControls} data-equipment-controls="yard-blower">{blowerDischarge}</div>}
        {(layer===0 || item==='returnLantern') && item && (!handAction||holdingBroom) && !gridSequence && <div
          className={holdingBroom || item==='rolling' ? s.equipmentControls : s.interact}
          data-equipment-controls={holdingBroom || item==='rolling' ? 'yard' : undefined}>
          {holdingBroom ? <button key="broom-release" ref={broomButton} type="button" className={s.broomRelease}
            aria-label={holdingBlower?t('Удерживать: бросить воздуходувку','Hold to throw the blower'):prompts[item]} aria-describedby="broom-hold-hint"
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
            <ActionGesture touch={touch} inputKey="E" tap={holdingBlower ? undefined : prompts[item]} hold={t('Бросить','Throw')} labelId="broom-hold-hint"/>
          </button> : item!=='rolling' && <button key="world-interaction" type="button" aria-label={item==='doll'?t('Кукла · …','Doll · …'):undefined} onPointerDown={ev=>{
            if((ev.pointerType!=='touch' && ev.pointerType!=='pen') || (ev.isPrimary && item!=='returnLantern'))return
            ev.preventDefault()
            interact()
          }} onClick={ev=>{
            if(item!=='returnLantern' || ev.detail===0 || !touch)interact()
          }}>
            {!touch && <kbd>E</kbd>}{prompts[item]}
            {item==='radio' && !enabled && <small>{t('Звук выкл','Sound off')}</small>}
          </button>}
          {holdingBlower && blowerDischarge}
          {holdingBroom && sweepActions}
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
      {playing && <Caption quest={quest}/>}
      {((playing && !picking && quest.phase!=='diagnosing' && quest.phase!=='tripping') || mode === 'tour') && <div className={s.hud}>
        <div>{mode==='tour' ? location : showHud && !watchingLance && <>
          <div data-current-objective="">
            {layer===0 ? <MissionNote goal={goalId} text={task} notice={shownMission} visible={missionReady}/>
              : <div className={hudUi.routeTask}>{task}</div>}
          </div>
          {showCleanup && <div className={hudUi.cleanliness} data-cleanliness="" data-complete={percent===100}
            role="progressbar" aria-label={t('Чистота','Cleanliness')} aria-valuenow={percent}>
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              {percent===100?<path d="M2 8l4 4 8-9" stroke="currentColor" strokeWidth="2" fill="none"/>:
                <path d="M6 3l1.6 4.4L12 9l-4.4 1.6L6 15l-1.6-4.4L0 9l4.4-1.6ZM13 0l.8 2.2L16 3l-2.2.8L13 6l-.8-2.2L10 3l2.2-.8Z" fill="currentColor"/>}
            </svg>
            {t('Чистота','Cleanliness')}
            <span>{language==='ru'?String(percent).replace('.',','):percent}%</span>
            <div className={hudUi.cleanlinessTrack}><i style={{width:percent+'%'}}/></div>
          </div>}
          <div className={hudUi.context} data-hud-context="" data-revealed={hudContext.revealed} aria-hidden={!hudContext.revealed}>
            {location}
            <div className={`${hudUi.contextLine} ${hudUi.mainGoal}`}>{overviewGoal}</div>
          </div>
          {layer===1 && darkHud?.equipped && <div className={hudUi.contextLine}>{t('Светочи','Flares')} · ∞</div>}
        </>}</div>
        {!inspectingTree && <div className={s.tools}>
          {mode === 'tour' && <>{audioButton}<button onClick={finish}>{t('Пропустить','Skip')}</button></>}
          <button onClick={pause} aria-label={t('Пауза','Pause')}><kbd>{locked ? 'Esc' : 'Ⅱ'}</kbd>  {t('Пауза','Pause')}</button>
        </div>}
      </div>}
      {playing && treeInspection === 'looking' && <InspectionLook view={treeView} onExit={returnFromTree} getCaption={inspectionCaption} onSkipCaption={skipCaption}/>}
      {touring && <input className={s.timeline} ref={slider} type="range" min="0" max={duration} step=".1"
        aria-label={t('Перемотка тура','Seek through tour')} defaultValue={tour.time} hidden={mode === 'pause'}
        onChange={e => { tour.time = e.currentTarget.valueAsNumber; tour.seek = true }}/>}
      {(page === null || mode === 'title') && (menu || mode === 'landing' || mode === 'finish') &&
        <div hidden={page !== null} className={s.menuShell} data-deploying={mode === 'landing'} inert={mode === 'landing'}>
        {mode==='finish' && <header className={s.header}>
          <div className={s.brand}><img src="/mark.svg" width="48" height="28" alt=""/>wwwitch</div>
          <div className={s.headerMenu}>{nav}{languageSelector}</div>
        </header>}
        {mode==='title' && titleSettings && <SettingsPanel persistent={save.persistent} audio={audioButton} controls={()=>open('controls')} showHud={showHud} onSetHud={v=>{setShowHud(v);writeHud(v)}} onReset={resetProgress} onBack={closeTitleSettings}/>}
        {droneMenu && <Start tracker={lifeTracker} stage={failed ? 'failed' : contextLost ? 'optics' : sceneStage} found={found}
          savedPlace={savedPlace} instruments={instruments} resume={openStartDossier} deploy={() => start('play')}/>}
        {mode==='pause' && <PauseSummary persistent={save.persistent} recovering={contextLost} audio={audioButton}
          location={stationLayer(layer)+' / '+layerName(layer)} goal={overviewGoal} task={task}
          touring={touring} touch={touch} showHud={showHud} onSetHud={visible=>{setShowHud(visible);writeHud(visible)}}
          resume={()=>start(tour.source)} restart={restart} home={home} onReset={resetProgress}
          dossier={()=>open('resume','pause-dossier')} controls={()=>open('controls')}/>}
        {import.meta.env.DEV && menu && ready && !failed && !titleSettings &&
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
            {mode!=='finish' && languageSelector}
            {droneMenu && <button type="button" className={s.gear} ref={titleSettingsButton}
              aria-label={t('Настройки','Settings')} onClick={()=>setTitleSettings(true)}>
              <svg viewBox="0 0 32 32" width="27" height="27" stroke="currentColor" strokeWidth="1.25" fill="none" aria-hidden="true">
                <circle cx="16" cy="16" r="5"/>
                <path d="M13 2h6l.8 3.8 2.5 1 3.3-2 4 4-2 3.3 1 2.5 2.4.4v4l-3.1.8-1 2.5 1.8 3-4 4-3-1.8-2.5 1L19 31h-6l-.8-3.6-2.5-1-3.3 1.9-4-4 2-3.3-1-2.5L1 18v-5l3.3-.8 1-2.5-1.8-3 4-4 3 2 2.5-1Z"/>
              </svg>
            </button>}
            {mode==='finish' && <button onClick={home}>{t('В меню','Main menu')}</button>}
          </div>
          {mode==='finish' && location}
        </footer>
      </div>}
      {(picking || pickerLeaving) && <RecordPicker record={record} leaving={!picking} arrived={arrivedSleeves} side04={side04}
        onFlip={flipRecordSide} flipLocked={flipLocked} enabled={enabled} onSound={toggleAudio}
        onHover={setHovered} onSelect={selectRecord} onEject={()=>changeRecord(null)} onClose={()=>closePicker()}/>}
      {mode==='landing' && <div ref={deploymentShade} className={s.lanternShade} data-deployment-shade="" aria-hidden="true"/>}
      <div ref={gridShade} className={s.lanternShade} aria-hidden="true" data-grid-shade=""/>
      <div ref={lanternShade} className={s.lanternShade} aria-hidden="true" data-lantern-shade=""/>
      {panel && <Sheet page={panel.page} touch={touch} paused={mode === 'pause'} inWorld={panel.inWorld}
        navigate={next => setPanel(navigatePanel(panel,next))}
        close={closePanel} play={() => start(mode === 'pause' ? tour.source : 'play')}
        preview={mode === 'title' ? () => start('tour') : undefined}/>}
    </main>
  )
}
