import { activeEquipment } from '@/shaft/equipment';
import { cleanliness } from '@/gameplayHud';
import { tremor } from '@/shaft/circuitPulses';
import type { SceneStage } from '@/intro/Start';
import { createRenderer } from './mobileViewport';
import { createRenderBudget, watchContext } from './renderBudget';
import { Suspense, use, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerspectiveCamera, Vector3, Vector4, type BufferGeometry } from 'three';
import { loadColossi } from '@/shaft/loadColossi';
import { loadPortraits, type Portraits } from '@/shaft/materials';
import { glassView } from '@/shaft/layers/colossi';
import { buildShaft } from '@/shaft/architecture';
import { createBonsaiInspection, type InspectionView, type TreeInspection } from '@/shaft/bonsaiInspection';
import { loadCabinAtlas, loadCabinModel, type CabinAtlas } from '@/shaft/cabin';
import { loadGarage, type Garage } from '@/shaft/garage';
import { droneView, landingDuration, jacketTarget, lifeTarget, placeAtDeployment } from '@/intro/flight';
import { aimCorrection, createInstrumentFeed, sightClosure } from '@/intro/instruments';
import { createDeploymentMist } from '@/intro/deploymentMist';
import {
  advanceTour,
  duration,
  tourCircuitTime,
  tourView,
  usesTourCamera,
  type Mode,
} from '@/shaft/tour';
import { starterHeight } from '@/shaft/starter';
import { checkpoints, clamp, streamStart, layerAt, lift, smooth, waterfall } from '@/shaft/route';
import { yardAction } from '@/shaft/yardActions';
import { carriesBlower,nearShaftBlower,nearestBroom,stepBroom } from '@/shaft/yardSweeping';
import { aimedQuestYardAction } from '@/shaft/robotScanner';
import { blowerJet } from '@/shaft/blowerAir';
import { interactionReachBonus, type InteractionInput } from '@/shaft/interactionAim';
import type { IntroQuest } from '@/shaft/introQuest';
import { gridRestoreView } from '@/shaft/gridRestoreView';
import { tripContacts } from '@/shaft/gridTimeline';
import { createFeederLook, createServiceLanternLook, gridReturn, turnToGridTrip } from '@/shaft/introCameraCue';
import { diagnosisSeconds, restoreSeconds } from '@/shaft/introQuest';
import { dollSite, serviceFloorHeight } from '@/shaft/serviceWalk';
import { createLanceLook,lightLance } from '@/shaft/lance';
import { stepInWater, waterTransition, weather, type Weather } from '@/shaft/journey';
import { reset, step, liftPanel, type Input, type Player } from '@/shaft/motion';
import type { Soundscape } from '@/shaft/audio';
import { shade, stepDarkGear, type DarkGear } from '@/shaft/darkGear';
import { throwSway } from '@/shaft/svetochMotion';
import { createDarkGearVisual } from '@/shaft/darkGearVisual';
import type { DarkHud, DarkInput } from '@/shaft/DarkPanel';
import type { VinylRecord } from '@/shaft/vinyl';
import { createRecordFlight, type RecordPicker } from './recordFlight';
import styles from './Scene.module.css';
import { ScannerFeed } from './ScannerFeed';

const manualFrames = import.meta.env.DEV && location.search === '?test';

type Props = {
  mode: Mode;
  slider: RefObject<HTMLInputElement | null>;
  tour: { time: number; source: 'play' | 'tour'; seek: boolean };
  onFinish: () => void;
  onLanternFrame: (dt: number) => boolean;
  quest: IntroQuest;
  gridShade: RefObject<HTMLDivElement | null>;
  scanFrame: RefObject<HTMLDivElement | null>;
  onQuestChange: () => void;
  onMissionFrame: (dt:number) => void;
  hidden: boolean;
  resumeAt?: number;
  input: Input;
  inputMode: RefObject<InteractionInput>;
  player: Player;
  sound: Soundscape;
  gear: DarkGear;
  darkInput: DarkInput;
  onDarkHud: (hud: DarkHud | null) => void;
  onLiftPanel: (status: ReturnType<typeof liftPanel>) => void;
  record: VinylRecord | null;
  picker?: RecordPicker;
  treeInspection: TreeInspection;
  inspectionSubject: 'tree'|'lantern';
  treeView: InspectionView;
  onTreeReturned: () => void;
  onPickerArrival: (mask: number) => void;
  onPickerFlipSettled: (turn: number) => void;
  onEject: () => void;
  reduced: boolean;
  onLayer: (index: number) => void;
  onNearby: (item: ReturnType<typeof yardAction>) => void;
  onStage: (stage: SceneStage) => void;
  deploymentShade: RefObject<HTMLDivElement | null>;
  lifeTracker: RefObject<HTMLDivElement | null>;
  instruments: RefObject<HTMLDivElement | null>;
  found: boolean;
  onFound: () => void;
  onLanded: () => void;
  onContextChange: (lost: boolean) => void;
  onError: () => void;
};

function Shaft({
  mode,
  input,
  inputMode,
  player,
  reduced,
  sound,
  gear,
  darkInput,
  onDarkHud,
  onLiftPanel,
  record,
  picker,
  treeInspection,
  inspectionSubject,
  treeView,
  onTreeReturned,
  onPickerArrival,
  onPickerFlipSettled,
  onEject,
  onLayer,
  onNearby,
  onFinish,
  onLanternFrame,
  quest,
  gridShade,
  onQuestChange,
  onMissionFrame,
  tour,
  slider,
  hidden,
  resumeAt,
  onStage,
  onContextChange,
  deploymentShade,
  lifeTracker,
  instruments,
  found,
  onFound,
  onLanded,
  cabinImage,
  garage,
  room,
  portraits,
}: Props & { cabinImage: CabinAtlas; garage: Garage; room: BufferGeometry; portraits: Portraits }) {
  const { scene, gl, size, setDpr, camera, clock, advance } = useThree();
  const shaft = useRef<ReturnType<typeof buildShaft> | null>(null);
  const deploymentMist = useRef<ReturnType<typeof createDeploymentMist> | null>(null);
  const records = useRef<ReturnType<typeof createRecordFlight> | null>(null);
  const darkVisual = useRef<ReturnType<typeof createDarkGearVisual> | null>(null);
  const lastDarkHud = useRef('');
  const arrived = useRef(0);
  const bonsaiLookRef = useRef<ReturnType<typeof createBonsaiInspection> | null>(null);
  const bonsaiLook = (bonsaiLookRef.current ??= createBonsaiInspection());
  const lanternLookRef=useRef<ReturnType<typeof createServiceLanternLook>|null>(null);
  const lanternLook=(lanternLookRef.current??=createServiceLanternLook());
  const feederLook=useRef<ReturnType<typeof createFeederLook>|null>(null);
  feederLook.current??=createFeederLook();
  const flight = useRef(0);
  const landing = useRef(0);
  const sensor=useRef(createInstrumentFeed());
  const lanceLook=useRef(createLanceLook());
  const targetNdc=useRef(new Vector3());
  useLayoutEffect(() => {
    if (mode === 'title') { flight.current = 0; landing.current = 0; }
  }, [mode]);
  const lastLayer = useRef(-1);
  const lastLift = useRef<ReturnType<typeof liftPanel>>(null);
  const lastItem = useRef<ReturnType<typeof yardAction>>(null);
  const lastPickupRack = useRef<number|undefined>(undefined);
  const time = useRef(0);
  const previous = useRef<Weather | undefined>(undefined);
  const ready = useRef(false);

  // В режиме проверки Playwright продвигает те же кадры, что и обычный рендер.
  useEffect(() => {
    if (!manualFrames) return;
    const debug = window as Window & {
      advanceTime?: (ms: number) => void;
      render_game_to_text?: () => string;
      seekPlayCheckpoint?: (index: number) => boolean;
    };
    debug.advanceTime = (ms) => {
      const count = Math.max(1, Math.ceil(ms / 100));
      for (let i = 0; i < count; i++) advance(clock.elapsedTime + ms / count / 1000);
    };
    debug.seekPlayCheckpoint = (index) => {
      if (mode !== 'play' || !Number.isInteger(index) || index < 0 || index >= checkpoints.length)
        return false;
      reset(player, input, index);
      input.forward = input.side = 0;
      input.run = false;
      tour.seek = true;
      return true;
    };
    debug.render_game_to_text = () =>
      JSON.stringify({
        mode,
        record: record?.id ?? null,
        picker: !!picker,
        layer: lastLayer.current,
        axes: 'metres, +Y up, -Z forward',
        flight: flight.current,
        recordHover: picker?.hovered ?? null,
        recordArrived: arrived.current,
        recordSide: record?.side ?? null,
        previewSide: picker?.side04 ?? null,
        treeInspection,
        treeFraming: inspectionSubject==='lantern'?lanternLook.amount:bonsaiLook.amount,
        inspectionSubject,
        treeView: {...treeView},
        renderedLook: camera.getWorldDirection(camera.position.clone()).toArray(),
        fov: (camera as PerspectiveCamera).fov,
        eye: camera.position.toArray(),
        heading: [input.yaw, input.pitch],
        cleanliness: cleanliness(player.broom.cleanup),
        player: tour.source === 'play' ? player : undefined,
        nearby: mode === 'play' && !quest.gridSequence ? aimedQuestYardAction(quest,player,input,inputMode.current) : null,
        quest: {
          phase:quest.phase, powered:quest.powered, gridLive:quest.gridLive, liftUnlocked:quest.liftUnlocked,
          objective:quest.objective, caption:quest.caption, speech:quest.speech, treeExitLocked:quest.treeExitLocked,
          tripAge:quest.tripAge, diagnosisAge:quest.diagnosisAge, restorationAge:quest.restorationAge,
        },
        panel: document.querySelector('dialog[open] h2')?.textContent,
        tour: tour.time,
        lift: previous.current?.descent,
        gate: previous.current?.gate,
        shaft: {
          flash: previous.current?.flash ?? 0,
          bolt: previous.current?.bolt ?? 0,
          arc: shaft.current?.recordLighting.arc.value.toArray(),
          engulf: gear.engulf,
          equipped: gear.equipped,
          tool: activeEquipment(player.broom,gear),
          flare: gear.lit && !gear.stowed,
          remaining: gear.equipped ? '∞' : 0,
          charge: gear.charge,
          lamps: gear.lights.length,
          burned: !!gear.burn,
          prompt: gear.prompt,
        },
      });
    if (!ready.current) debug.advanceTime(0);
    return () => {
      delete debug.seekPlayCheckpoint;
      delete debug.advanceTime;
      delete debug.render_game_to_text;
    };
  }, [
    advance,
    camera,
    clock,
    mode,
    player,
    input,
    tour,
    gear,
    record,
    picker,
    treeInspection,
    inspectionSubject,
    treeView,
    bonsaiLook,
    lanternLook,
    quest,
  ]);

  const [budget] = useState(createRenderBudget);
  const [viewport] = useState(() => new Vector4());
  useLayoutEffect(() => {
    setDpr(budget.resize(size.width, size.height));
  }, [budget, size.height, size.width, setDpr]);
  useLayoutEffect(() => watchContext(gl.domElement, lost => {
    // Restore the visible rectangle after the browser resets GL to the
    // entire backing store. This must also work without a resize event.
    if (!lost) {
      gl.setRenderTarget(null);
      shaft.current?.shaders.reset();
    }
    onContextChange(lost);
  }), [gl, onContextChange]);
  useEffect(() => budget.reset(), [budget, mode, hidden]);

  useLayoutEffect(() => {
    const world = buildShaft(cabinImage, garage, room, portraits);
    shaft.current = world;
    const sleeves = createRecordFlight(world.recordLighting);
    records.current = sleeves;
    const tools = createDarkGearVisual(world.recordLighting);
    darkVisual.current = tools;
    const mist = createDeploymentMist();
    deploymentMist.current = mist;
    scene.add(world.root, sleeves.root, tools.root, mist.mesh);
    world.shaders.add(mist.mesh, sleeves.root, tools.root);
    return () => {
      scene.remove(world.root, sleeves.root, tools.root, mist.mesh);
      deploymentMist.current = null;
      mist.dispose();
      records.current = null;
      darkVisual.current = null;
      sleeves.dispose();
      tools.dispose();
      world.dispose();
    };
  }, [scene, cabinImage, garage, room, portraits]);

  useEffect(() => {
    if (hidden || mode === 'pause' || mode === 'finish') return;
    // The target scene supplies the same lighting/environment as the real draw.
    return shaft.current?.shaders.start(object => {
      if (!gl.getContext().isContextLost()) gl.compile(object, camera, scene);
    });
  }, [gl, camera, scene, hidden, mode]);

  useEffect(() => {
    if (hidden) return;
    if (mode === 'play' || mode === 'tour') return shaft.current?.route.preload();
    if (mode === 'title' && resumeAt !== undefined) return shaft.current?.route.preload(resumeAt);
  }, [hidden, mode, resumeAt]);

  useEffect(() => {
    const world = shaft.current;
    if (!world) return;
    let live = true;
    loadColossi().then(
      models => { if (live) world.installSculptures(models); },
      error => { if (live) console.warn('Sculptures unavailable', error); }
    );
    return () => { live = false; };
  }, []);

  useFrame(({ camera, size }, delta) => {
    if (!(camera instanceof PerspectiveCamera)) return;
    if (mode !== 'play') {bonsaiLook.reset();lanternLook.reset();}
    if (mode !== 'play' && records.current?.inFlight)
      records.current.update(camera, 0, undefined, true, record);
    if ((!picker || mode !== 'play') && arrived.current) {
      arrived.current = 0;
      onPickerArrival(0);
    }
    if (mode !== 'landing' || hidden) deploymentMist.current?.frame(0,0);
    if (hidden || mode === 'pause') {
      if(gridShade.current)gridShade.current.style.opacity='0';
      return;
    }
    const world = shaft.current;
    if (!world) return;
    if (!manualFrames && (mode === 'play' || mode === 'tour' || (mode === 'title' && !reduced))) {
      const dpr=budget.step(delta);
      if (dpr !== undefined) setDpr(dpr);
    }
    const dt = Math.min(delta, 0.1);
    time.current += dt;
    const previousTrip=quest.tripAge;
    if(mode==='play'){
      onMissionFrame(dt);
      if(quest.frame(player,dt,treeInspection!=='outside')) onQuestChange();
      input.gridPowered=quest.powered;
      input.liftUnlocked=quest.liftUnlocked;
      player.serviceLamp=quest.lamp;
    }
    const restoreCue=mode==='play' && quest.takeRestoreCue();
    const tripping=mode==='play' && quest.phase==='tripping';
    const gridSequence=mode==='play' && quest.gridSequence;
    const restoring=mode==='play' && quest.phase==='restoring';
    const diagnosing=mode==='play' && quest.phase==='diagnosing';
    const restoreAge=quest.restorationAge, diagnoseAge=quest.diagnosisAge;
    world.setFeederFocus(diagnosing?diagnoseAge:null);
    const gridCut=restoring?gridReturn(restoreAge,restoreSeconds,reduced):null;
    if(gridShade.current){
      const opacity=String(gridCut?.shade??0);
      if(gridShade.current.style.opacity!==opacity)gridShade.current.style.opacity=opacity;
    }
    const gridView=gridRestoreView(gridCut?.picture==='trailer',reduced,size.width/size.height,restoreAge,player.cart);
    if(tripping)turnToGridTrip(input,player,previousTrip,quest.tripAge,reduced);
    const renderHeight=gl.getCurrentViewport(viewport).w;
    world.updateTrip(tripping?quest.tripAge:null,reduced,renderHeight);
    world.setGridPower(usesTourCamera(mode,tour.source) || quest.gridLive,restoreCue);
    if(restoreCue) { sound.prepareRadio(); sound.gridRestore(); }
    if (mode === 'title' || mode === 'landing') {
      if (mode === 'title') { if (!reduced) flight.current += dt; }
      else landing.current = Math.min(landingDuration, landing.current + dt);
      const view = droneView(
        flight.current,
        size.width <= size.height,
        reduced,
        landing.current,
        size.width/size.height
      );
      if (deploymentShade.current) deploymentShade.current.style.opacity = String(view.blackout);
      if (mode === 'landing') deploymentMist.current?.frame(landing.current,view.mist);
      camera.position.set(view.x, view.y, view.z);
      const correction=aimCorrection(flight.current,reduced,landing.current);
      camera.rotation.set(view.pitch+correction*.32, view.yaw+correction, 0, 'YXZ');
      if (view.fov !== camera.fov) {
        camera.fov = view.fov;
        camera.updateProjectionMatrix();
      }
      const frame=lifeTracker.current;
      if(frame){
        const scale=sightClosure(landing.current);
        const style=frame.style;
        const put=(name:string,value:string)=>{if(style.getPropertyValue(name)!==value)style.setProperty(name,value)};
        put('--acquire-scale',scale.toFixed(3));
        if(scale>0){
          camera.updateMatrixWorld();
          const ndc=targetNdc.current.set(lifeTarget.x,lifeTarget.y,lifeTarget.z).project(camera);
          put('--track-x',((ndc.x+1)*50).toFixed(2)+'vw');
          put('--track-y',((1-ndc.y)*50).toFixed(2)+'%');
          ndc.set(jacketTarget.x,jacketTarget.y,jacketTarget.z).project(camera);
          put('--jacket-x',((ndc.x+1)*50).toFixed(2)+'vw');
          put('--jacket-y',((1-ndc.y)*50).toFixed(2)+'%');
          const distance=Math.hypot(view.x-lifeTarget.x,view.y-lifeTarget.y,view.z-lifeTarget.z);
          put('--scan-size',Math.round(size.height*1.35/(distance*Math.tan(view.fov*Math.PI/360))/2)*2+'px');
        }
      }
      sensor.current(instruments.current,dt,flight.current,view);
      const atmosphere = weather(-view.z, view.y, time.current, reduced, view.x, 0, false);
      world.updateRobot(player, input.yaw, false, reduced, false);
      world.updateBroom(player.broom, camera, time.current, false, reduced);
      world.setServiceLamp(quest.lamp);
      world.update(
        reduced ? 0 : time.current,
        renderHeight,
        reduced,
        atmosphere,
        !ready.current
      );
      sound.update(atmosphere, false, camera, time.current, null);
      darkVisual.current?.update(camera, dt, null, reduced);
      if (lastDarkHud.current) {
        lastDarkHud.current = '';
        onDarkHud(null);
      }
      sound.updateDarkZone(null, camera);
      previous.current = undefined;
      lastItem.current = null;
      lastLift.current = null;
      if (!found && view.found) onFound();
      if (!ready.current) {
        ready.current = true;
        // Fiber renders synchronously after useFrame. Reveal only after that draw.
        requestAnimationFrame(() => onStage('ready'));
      }
      if (mode === 'landing' && (reduced || landing.current >= landingDuration)) onLanded();
      return;
    }
    let fell = false;
    const lanternTransit = mode === 'play' && onLanternFrame(dt);
    if (
      mode === 'play' &&
      gear.lookAge<0 && !lanternTransit &&
      !gridSequence &&
      !gear.engulf &&
      !picker &&
      treeInspection === 'outside' &&
      !records.current?.inFlight
    ) {
      const wasGrounded = player.grounded;
      const travel = player.travel;
      const count = Math.ceil(dt * 120);
      for (let i = 0; i < count; i++) {
        if (step(player,input,dt / count)) fell = true;
      }
      if (fell && player.checkpoint === 0) placeAtDeployment(player,input);
      const landed = !wasGrounded && player.grounded;
      if (
        !fell &&
        (landed ||
          (player.grounded && Math.floor(player.travel / 1.95) > Math.floor(travel / 1.95)))
      ) {
        const splash = stepInWater(player.x, player.y, player.z);
        sound.step(landed, splash);
        if (splash && !reduced) shaft.current?.ripple(player.x, player.z, landed);
      }
      if (player.liftProgress > 0) world.route.ensure(-player.z);
      stepBroom(player.broom,dt,player.cart,world.flareCollision);
      const panel = liftPanel(player,quest.powered,quest.liftUnlocked);
      if (panel !== lastLift.current) {
        lastLift.current = panel;
        onLiftPanel(panel);
      }
      const reach=interactionReachBonus(inputMode.current);
      const shaftPickup=player.liftProgress===1 && -player.z<streamStart && player.grounded && nearShaftBlower(player.broom,player,input.yaw,reach,world.flareCollision);
      const item = shaftPickup ? 'takeBroom' : aimedQuestYardAction(quest,player,input,inputMode.current);
      const rack=item==='takeBroom' ? (shaftPickup?1:nearestBroom(player.broom,player.x,player.z,player.y,reach)?.rack):undefined;
      if (item !== lastItem.current || rack !== lastPickupRack.current) {
        lastItem.current = item;
        lastPickupRack.current = rack;
        onNearby(item);
      }
    } else if (gridSequence && lastItem.current !== null) {
      lastItem.current = null;
      onNearby(null);
    }
    if (mode === 'play') {
      if (
        stepDarkGear(
          gear,
          dt,
          player,
          { ...darkInput, yaw: input.yaw, pitch: input.pitch },
          fell,
          world.flareCollision,
          interactionReachBonus(inputMode.current),
          player.liftProgress===1?blowerJet(player.broom):null,
          carriesBlower(player.broom)
        )
      ) {
        reset(player, input, 1);
        sound.blower(false);
        darkInput.holding = false;
        fell = true;
      }
      if(gear.lookAge>=0){
        input.yaw=gear.lookYaw;input.pitch=gear.lookPitch;input.jump=false
        player.vx=player.vz=0
        darkInput.holding=false
      }
      if (gear.engulf) darkInput.holding = false;
      darkInput.take = darkInput.ignite = darkInput.release = darkInput.cancel = false;
    }
    let liftProgress = player.liftProgress;
    if (usesTourCamera(mode, tour.source)) {
      tour.time = advanceTour(tour.time, Math.min(0.5, delta), mode, hidden);
      if (slider.current) slider.current.value = String(tour.time);
      const view = tourView(tour.time, reduced);
      liftProgress = view.liftProgress;
      const jolt=glassView(view.s,reduced).shake;
      camera.position.set(view.x, view.y+jolt*.074, -view.s);
      camera.rotation.set(view.pitch, view.yaw, jolt*.008, 'YXZ');
      if (mode === 'tour' && tour.time >= duration) onFinish();
    } else {
      const bob = reduced ? 0 : Math.sin((player.travel / 1.95) * Math.PI) * 0.026;
      // Ноги идут по отдельным проступям, взгляд плавно проходит перепад.
      const base =
        player.grounded && -player.z < lift.entry
          ? (serviceFloorHeight(player.x, player.z) ?? starterHeight(player.x, player.z, true))
          : player.y;
      camera.position.set(player.x, 1.7 + base + bob, player.z);
      const fall = reduced
        ? 0
        : smooth(waterfall.lip - 3, waterfall.lip + 18, -player.z) *
          (1 - smooth(waterfall.impact - 4, waterfall.pool, -player.z));
      // Keep look input independent of the current, including inside the spiral.
      const station=player.intakeProgress || -player.z;
      const slope=reduced?0:smooth(streamStart-2,streamStart+10,station)*(1-smooth(525,537,station));
      const plunge=.41+.88*smooth(505,520,station);
      const view=glassView(station,reduced);
      camera.position.y+=view.shake*.074;
      camera.rotation.set(
        clamp(input.pitch - slope*plunge - fall * Math.max(0, 1.05 + input.pitch*.6) + view.pitch,-1.49,1.49),
        input.yaw + view.yaw + slope*.44*smooth(505,512,station)*(1-smooth(512,516,station)),
        view.shake*.008,
        'YXZ'
      );
    }
    if (
      !reduced &&
      mode === 'play' &&
      gear.active &&
      (gear.charge || gear.swing || gear.drawDelay)
    ) {
      const sway = throwSway(gear);
      camera.rotation.x += sway.pitch;
      camera.rotation.z += sway.roll;
    }
    const observerFov =
      mode === 'play'
        ? inspectionSubject==='lantern'
          ? lanternLook.frame(camera,dt,treeInspection==='looking',reduced,74,treeView)
          : bonsaiLook.frame(camera, dt, treeInspection === 'looking', reduced, player.cart, 74, treeView)
        : 74;
    const looking=mode==='play' && gear.lookAge>=0;
    const fov=gridView?.fov ?? (looking?lanceLook.current(camera,gear.lookAge,reduced,observerFov):observerFov);
    if (mode === 'play' && treeInspection === 'returning' && !(inspectionSubject==='lantern'?lanternLook.amount:bonsaiLook.amount)) onTreeReturned();
    if ((!diagnosing || reduced) && camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    const sleeves = records.current;
    sleeves?.update(camera, dt, mode === 'play' ? picker : undefined, reduced, record);
    if (sleeves && sleeves.arrived !== arrived.current) {
      arrived.current = sleeves.arrived;
      onPickerArrival(sleeves.arrived);
    }
    const settled = sleeves?.settledFlip;
    if (mode === 'play' && picker && settled && settled === picker.turn04)
      onPickerFlipSettled(settled);
    const machineTime = mode === 'tour' ? tourCircuitTime(tour.time) : time.current;
    if (!reduced && -camera.position.z > 535 && -camera.position.z < waterfall.lip) {
      const shake = tremor(machineTime, -camera.position.z);
      camera.position.y += shake.y;
      camera.rotation.z += shake.roll;
    }
    const { x, y, z } = camera.position;
    const s = -z;
    // До закрытия входа игрок может отказаться от спуска и уйти на остров.
    const layer = liftProgress === 0 && s <= lift.center ? 0 : layerAt(s, y, x);
    if (lastLayer.current !== layer) {
      lastLayer.current = layer;
      onLayer(layer);
    }
    const atmosphere = weather(s, y, time.current, reduced, x, liftProgress, mode==='tour' || quest.liftUnlocked);
    if(looking)lightLance(atmosphere,gear.lookAge,reduced);
    const firstPerson = mode === 'play' && !looking && !picker && !gridSequence && treeInspection === 'outside' && !lanternTransit;
    const inShaft = mode === 'play' && layer === 1 && player.liftProgress === 1 && s < streamStart;
    const touring = mode === 'tour';
    const showLandingKit =
      layer === 1 && atmosphere.gate > 0 && (touring ? s < 80 : mode === 'play' && s < lift.exit);
    darkVisual.current?.update(
      camera,
      dt,
      firstPerson && (inShaft || gear.equipped) ? gear : null,
      reduced,
      atmosphere.flash,
      showLandingKit,
      touring
    );
    if (mode === 'tour' && layer === 1 && liftProgress === 1) {
      world.recordLighting.flare.value.set(x - 0.55, y - 0.42, z - 0.68, 0.72);
    }
    const show = mode==='play' && !looking && !gear.engulf && !!(gear.prompt || gear.equipped || carriesBlower(player.broom));
    const hud: DarkHud | null = show
      ? {
          prompt: gear.prompt,
          equipped: gear.equipped,
          hasFlare: gear.hasFlare && !gear.stowed && !gear.swing && !gear.engulf,
          lit: gear.lit,
          igniting: gear.igniting,
          canTake: gear.prompt.startsWith('E ·'),
          charge: darkInput.holding ? Math.floor(gear.charge * 16) / 16 : 0,
        }
      : null;
    const key = hud ? JSON.stringify(hud) : '';
    if (key !== lastDarkHud.current) {
      lastDarkHud.current = key;
      onDarkHud(hud);
    }
    const transition = waterTransition(previous.current, atmosphere, tour.seek);
    if (transition && transition !== 'cut') sound.splash(transition);
    const openingGate = transition !== 'cut' && previous.current?.gate === 0 && atmosphere.gate > 0;
    const cart = mode === 'play' ? player.cart : undefined;
    const activeRecord = mode === 'play' && quest.gridLive && !fell && layer === 0 ? record : null;
    if (record && !activeRecord) onEject();
    const hunter = inShaft && gear.shades.find(a =>
      !a.burn && !a.dispersed && a.activation>.08 &&
      Math.hypot(player.x-a.x,player.z-a.z)<(a.pursuit>0 ? 24 : 18)
    );
    sound.update(atmosphere, openingGate, camera, time.current, activeRecord, cart, mode==='play' && player.serviceLamp, !!hunter);
    sound.updateDarkZone(
      inShaft || (atmosphere.water > 0.02 && s < waterfall.lip)
        ? {
            time: time.current,
            underwater: atmosphere.water,
            machineTime,
            cut: transition === 'cut',
            inHand: inShaft && gear.lit && !gear.stowed,
            lights: inShaft ? gear.lights : undefined,
          }
        : null,
      camera
    );
    if (inShaft) {
      if (hunter) sound.darkCue('hunt',hunter);
      if (gear.landed) sound.darkCue('land', gear.landed);
      if (gear.hit) sound.darkCue('burn', gear.hitShade ?? shade);
      if (gear.dispersedShade) sound.darkCue('disperse', gear.dispersedShade);
    }
    if (mode==='play') {
      if (gear.struck) sound.darkCue('strike');
      if (gear.ignited) sound.darkCue('flare');
    }
    previous.current = atmosphere;
    tour.seek = false;
    const yardPlay = firstPerson && layer === 0;
    const shaftCarry=firstPerson && layer!==0 && player.broom.held;
    world.updateBroom(player.broom, camera, time.current, yardPlay, reduced, player, input, shaftCarry);
    const holdingFlare=!gear.stowed && !!(gear.hasFlare || gear.drawDelay);
    // A quick switch can overlap the last frames of tool recoil.
    if(holdingFlare)world.broomHands.visible=false;
    world.updateRobot(player, input.yaw, firstPerson, reduced, world.broomHands.visible || holdingFlare);
    world.setServiceLamp(player.serviceLamp);
    sound.updateGridFault(camera,time.current,mode==='play' && layer===0 && !tripping && !quest.gridLive,diagnosing?diagnoseAge:null);
    const radioId=mode==='play'?quest.audibleRadioId:null;
    sound.syncRadioGreeting(radioId,camera,dollSite,quest.radioOffset);
    const spark = world.update(
      reduced ? 0 : time.current,
      renderHeight,
      reduced,
      atmosphere,
      transition === 'cut',
      activeRecord,
      cart,
      activeRecord ? sound.recordMotion : undefined,
      machineTime
    );
    if (inShaft && spark) sound.darkCue('arc', spark);
    const sweep=world.takeSweepSound();
    if (sweep) sound.sweep(sweep);
    for (const cue of world.takeGridJunctions()) sound.gridJunction(camera,cue);
    if(tripping)tripContacts.forEach((contact,index)=>{
      if(previousTrip<contact.at-1e-8 && quest.tripAge>=contact.at-1e-8)sound.tripSpark(camera,contact,index);
    });
    // Override only the rendered camera: the robot, spatial audio and input
    // heading remain at the switch. Pausing above freezes this shot and the feed.
    if (gridView) {
      camera.position.set(...gridView.eye);
      camera.lookAt(...gridView.target);
    } else if(diagnosing && !reduced){
      const focusFov=feederLook.current?.(camera,diagnoseAge,diagnosisSeconds,observerFov)??observerFov;
      if(camera.fov!==focusFov){camera.fov=focusFov;camera.updateProjectionMatrix();}
    }
  });
  return null;
}

// Проверка до Canvas позволяет показать текстовый вариант даже при отказе драйвера.
function supportsWebGL() {
  const probe = document.createElement('canvas').getContext('webgl2');
  probe?.getExtension('WEBGL_lose_context')?.loseContext();
  return !!probe;
}
const supported = supportsWebGL();

export default function Scene(props: Props) {
  const { onError } = props;
  useEffect(() => {
    if (!supported) onError();
  }, [onError]);
  if (!supported) return null;
  return <Suspense fallback={<LoadingAssets onStage={props.onStage} />}>
    <TexturedScene {...props} />
  </Suspense>;
}

function LoadingAssets({ onStage }: Pick<Props, 'onStage'>) {
  useLayoutEffect(() => onStage('assets'), [onStage]);
  return null;
}

let yardAssets: Promise<[CabinAtlas, Garage, BufferGeometry, Portraits]> | undefined;

function TexturedScene(props: Props) {
  // The first frame needs the yard only. Late models can arrive after deployment.
  const [cabinImage, garage, room, portraits] = use(
    (yardAssets ??= Promise.all([loadCabinAtlas(), loadGarage(), loadCabinModel(), loadPortraits()]))
  );
  useLayoutEffect(() => props.onStage('optics'), [props.onStage]);
  return (
    <Canvas
      className={styles.canvas}
      dpr={0.86}
      frameloop={
        manualFrames
          ? 'never'
          : props.hidden ||
              props.mode === 'pause' ||
              (props.reduced && props.found && props.mode === 'title')
            ? 'demand'
            : 'always'
      }
      camera={{ near: 0.045, far: 5700, fov: 62 }}
      gl={createRenderer}
      flat
    >
      <Shaft {...props} cabinImage={cabinImage} garage={garage} room={room} portraits={portraits} />
      {props.mode === 'play' && !props.hidden && !props.picker && props.treeInspection === 'outside' &&
        <ScannerFeed node={props.scanFrame} player={props.player} quest={props.quest} gear={props.gear} reduced={props.reduced} inputMode={props.inputMode}/>}
    </Canvas>
  );
}
