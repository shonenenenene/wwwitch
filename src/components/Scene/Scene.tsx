import { tremor } from '@/shaft/presses';
import { use, useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerspectiveCamera, type BufferGeometry } from 'three';
import { buildShaft } from '@/shaft/architecture';
import { createBonsaiInspection, type TreeInspection } from '@/shaft/bonsaiInspection';
import { loadCabinAtlas, loadCabinModel, type CabinAtlas } from '@/shaft/cabin';
import { loadGarage, type Garage } from '@/shaft/garage';
import { droneView, flightDuration, landingDuration } from '@/intro/flight';
import {
  advanceTour,
  duration,
  tourPressTime,
  tourView,
  usesTourCamera,
  type Mode,
} from '@/shaft/tour';
import { starterHeight } from '@/shaft/starter';
import { checkpoints, drain, end, layerAt, lift, smooth, waterfall } from '@/shaft/route';
import { yardAction } from '@/shaft/yardActions';
import { dollSite, serviceFloorHeight } from '@/shaft/serviceWalk';
import { createPlatformDollEncounter } from '@/shaft/platformDollEncounter';
import { stepInWater, waterTransition, weather, type Weather } from '@/shaft/journey';
import { reset, step, liftPanel, type Input, type Player } from '@/shaft/motion';
import type { Soundscape } from '@/shaft/audio';
import { flareGate, shade, stepDarkGear, type DarkGear } from '@/shaft/darkGear';
import { throwSway } from '@/shaft/svetochMotion';
import { createDarkGearVisual } from '@/shaft/darkGearVisual';
import type { DarkHud, DarkInput } from '@/shaft/DarkPanel';
import type { VinylRecord } from '@/shaft/vinyl';
import { createRecordFlight, type RecordPicker } from './recordFlight';
import styles from './Scene.module.css';

const manualFrames = import.meta.env.DEV && location.search === '?test';

type Props = {
  mode: Mode;
  slider: RefObject<HTMLInputElement | null>;
  tour: { time: number; source: 'play' | 'tour'; seek: boolean };
  onFinish: () => void;
  hidden: boolean;
  input: Input;
  player: Player;
  sound: Soundscape;
  gear: DarkGear;
  darkInput: DarkInput;
  onDarkHud: (hud: DarkHud | null) => void;
  onLiftPanel: (status: ReturnType<typeof liftPanel>) => void;
  record: VinylRecord | null;
  picker?: RecordPicker;
  treeInspection: TreeInspection;
  onTreeReturned: () => void;
  onPickerArrival: (mask: number) => void;
  onPickerFlipSettled: (turn: number) => void;
  onEject: () => void;
  reduced: boolean;
  onLayer: (index: number) => void;
  onNearby: (item: ReturnType<typeof yardAction>) => void;
  onDollGreeting: () => void;
  onReady: () => void;
  found: boolean;
  onFound: () => void;
  onLanded: () => void;
  onError: () => void;
};

function Shaft({
  mode,
  input,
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
  onTreeReturned,
  onPickerArrival,
  onPickerFlipSettled,
  onEject,
  onLayer,
  onNearby,
  onDollGreeting,
  onFinish,
  tour,
  slider,
  hidden,
  onReady,
  onError,
  found,
  onFound,
  onLanded,
  cabinImage,
  garage,
  room,
}: Props & { cabinImage: CabinAtlas; garage: Garage; room: BufferGeometry }) {
  const { scene, gl, size, setDpr, camera, clock, advance } = useThree();
  const shaft = useRef<ReturnType<typeof buildShaft> | null>(null);
  const records = useRef<ReturnType<typeof createRecordFlight> | null>(null);
  const darkVisual = useRef<ReturnType<typeof createDarkGearVisual> | null>(null);
  const lastDarkHud = useRef('');
  const arrived = useRef(0);
  const bonsaiLookRef = useRef<ReturnType<typeof createBonsaiInspection> | null>(null);
  const bonsaiLook = (bonsaiLookRef.current ??= createBonsaiInspection());
  const flight = useRef(0);
  const landing = useRef(0);
  const lastLayer = useRef(-1);
  const lastLift = useRef<ReturnType<typeof liftPanel>>(null);
  const lastItem = useRef<ReturnType<typeof yardAction>>(null);
  const dollEncounter = useRef<ReturnType<typeof createPlatformDollEncounter> | null>(null);
  dollEncounter.current ??= createPlatformDollEncounter();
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
        treeFraming: bonsaiLook.amount,
        fov: (camera as PerspectiveCamera).fov,
        eye: camera.position.toArray(),
        player: tour.source === 'play' ? player : undefined,
        nearby: mode === 'play' ? yardAction(player) : null,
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
          flare: gear.lit,
          refills: gear.refills,
          remaining: gear.remaining,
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
    bonsaiLook,
  ]);

  useLayoutEffect(() => {
    setDpr(Math.min(0.86, 800 / size.height, 1536 / size.width));
  }, [size.height, size.width, setDpr]);

  useLayoutEffect(() => {
    const world = buildShaft(cabinImage, garage, room);
    shaft.current = world;
    const sleeves = createRecordFlight(world.recordLighting);
    records.current = sleeves;
    const tools = createDarkGearVisual(world.recordLighting);
    darkVisual.current = tools;
    scene.add(world.root, sleeves.root, tools.root);
    const canvas = gl.domElement;
    canvas.addEventListener('webglcontextlost', onError);
    return () => {
      canvas.removeEventListener('webglcontextlost', onError);
      scene.remove(world.root, sleeves.root, tools.root);
      records.current = null;
      darkVisual.current = null;
      sleeves.dispose();
      tools.dispose();
      world.dispose();
    };
  }, [scene, gl, onError, cabinImage, garage, room]);

  useFrame(({ camera, size }, delta) => {
    if (!(camera instanceof PerspectiveCamera)) return;
    if (mode !== 'play') bonsaiLook.reset();
    if (mode !== 'play' && records.current?.inFlight)
      records.current.update(camera, 0, undefined, true, record);
    if ((!picker || mode !== 'play') && arrived.current) {
      arrived.current = 0;
      onPickerArrival(0);
    }
    if (hidden || mode === 'pause') return;
    const world = shaft.current;
    if (!world) return;
    const dt = Math.min(delta, 0.1);
    time.current += dt;
    if (mode === 'title' || mode === 'landing') {
      if (mode === 'title') landing.current = 0;
      const scanned = found || reduced || flight.current >= flightDuration;
      if (!scanned) flight.current = Math.min(flightDuration, flight.current + dt);
      else if (mode === 'landing')
        landing.current = Math.min(landingDuration, landing.current + dt);
      const view = droneView(
        flight.current,
        size.width <= size.height,
        reduced || found,
        landing.current
      );
      camera.position.set(view.x, view.y, view.z);
      camera.rotation.set(view.pitch, view.yaw, 0, 'YXZ');
      if (view.fov !== camera.fov) {
        camera.fov = view.fov;
        camera.updateProjectionMatrix();
      }
      const atmosphere = weather(-view.z, view.y, time.current, reduced, view.x, 0);
      world.updateBroom(player.broom, camera, time.current, false, reduced);
      world.setServiceLamp(player.serviceLamp);
      world.update(
        reduced ? 0 : time.current,
        gl.domElement.height,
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
        onReady();
      }
      if (mode === 'landing' && (reduced || landing.current >= landingDuration)) onLanded();
      return;
    }
    let fell = false;
    if (
      mode === 'play' &&
      !gear.engulf &&
      !picker &&
      treeInspection === 'outside' &&
      !records.current?.inFlight
    ) {
      const wasGrounded = player.grounded;
      const travel = player.travel;
      const count = Math.ceil(dt * 120);
      for (let i = 0; i < count; i++) {
        if (
          step(
            player,
            input,
            dt / count,
            gear.equipped || -player.z >= flareGate ? Infinity : flareGate - 0.55
          )
        )
          fell = true;
      }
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
      if (-player.z >= end && player.grounded) onFinish();
      const panel = liftPanel(player);
      if (panel !== lastLift.current) {
        lastLift.current = panel;
        onLiftPanel(panel);
      }
      const item = yardAction(player);
      if (item !== lastItem.current) {
        lastItem.current = item;
        onNearby(item);
      }
    }
    if (mode === 'play') {
      if (
        stepDarkGear(
          gear,
          dt,
          player,
          { ...darkInput, yaw: input.yaw, pitch: input.pitch },
          fell,
          world.flareCollision
        )
      ) {
        reset(player, input, 1);
        darkInput.holding = false;
        fell = true;
      }
      if (gear.engulf) darkInput.holding = false;
      darkInput.take = darkInput.release = darkInput.cancel = false;
    }
    let liftProgress = player.liftProgress;
    if (usesTourCamera(mode, tour.source)) {
      tour.time = advanceTour(tour.time, Math.min(0.5, delta), mode, hidden);
      if (slider.current) slider.current.value = String(tour.time);
      const view = tourView(tour.time, reduced);
      liftProgress = view.liftProgress;
      camera.position.set(view.x, view.y, -view.s);
      camera.rotation.set(view.pitch, view.yaw, 0, 'YXZ');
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
      camera.rotation.set(
        input.pitch - fall * Math.max(0, 0.68 + input.pitch * 0.6),
        input.yaw,
        0,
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
    const fov =
      mode === 'play'
        ? bonsaiLook.frame(camera, dt, treeInspection === 'looking', reduced, player.cart, 74)
        : 74;
    if (mode === 'play' && treeInspection === 'returning' && !bonsaiLook.amount) onTreeReturned();
    if (camera.fov !== fov) {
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
    const machineTime = mode === 'tour' ? tourPressTime(tour.time) : time.current;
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
    const atmosphere = weather(s, y, time.current, reduced, x, liftProgress);
    const inShaft = mode === 'play' && layer === 1 && player.liftProgress === 1 && s < drain;
    const touring = mode === 'tour';
    const showLandingKit =
      layer === 1 && atmosphere.gate > 0 && (touring ? s < 80 : mode === 'play' && s < lift.exit);
    darkVisual.current?.update(
      camera,
      dt,
      inShaft ? gear : null,
      reduced,
      atmosphere.flash,
      showLandingKit,
      touring
    );
    if (mode === 'tour' && layer === 1 && liftProgress === 1) {
      world.recordLighting.flare.value.set(x - 0.55, y - 0.42, z - 0.68, 0.72);
    }
    const show = inShaft && !gear.engulf && !!(gear.prompt || gear.equipped);
    const hud: DarkHud | null = show
      ? {
          prompt: gear.prompt,
          equipped: gear.equipped,
          hasFlare: gear.lit && !gear.swing,
          canTake: gear.prompt.startsWith('E ·'),
          remaining: gear.remaining,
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
    const activeRecord = mode === 'play' && !fell && layer === 0 ? record : null;
    if (record && !activeRecord) onEject();
    sound.update(atmosphere, openingGate, camera, time.current, activeRecord, cart);
    sound.updateDarkZone(
      inShaft || (atmosphere.water > 0.02 && s < waterfall.lip)
        ? {
            time: time.current,
            underwater: atmosphere.water,
            machineTime,
            cut: transition === 'cut',
            inHand: inShaft && gear.lit,
            lights: inShaft ? gear.lights : undefined,
          }
        : null,
      camera
    );
    if (inShaft) {
      if (gear.landed) sound.darkCue('land', gear.landed);
      if (gear.hit) sound.darkCue('burn', shade);
      if (gear.struck) sound.darkCue('strike');
      if (gear.ignited) sound.darkCue('flare');
    }
    previous.current = atmosphere;
    tour.seek = false;
    const yardPlay = mode === 'play' && layer === 0 && !picker && treeInspection === 'outside';
    world.updateBroom(player.broom, camera, time.current, yardPlay, reduced);
    world.setServiceLamp(player.serviceLamp);
    if (yardPlay && dollEncounter.current?.(player, dollSite)) {
      onDollGreeting();
      sound.dollGreeting(camera, dollSite);
    }
    const spark = world.update(
      reduced ? 0 : time.current,
      gl.domElement.height,
      reduced,
      atmosphere,
      transition === 'cut',
      activeRecord,
      cart,
      activeRecord ? sound.recordMotion : undefined,
      machineTime
    );
    if (inShaft && spark) sound.darkCue('arc', spark);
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
  return <TexturedScene {...props} />;
}

let yardAssets: Promise<[CabinAtlas, Garage, BufferGeometry]> | undefined;

function TexturedScene(props: Props) {
  // Load all assets before the first drone frame, in parallel, once per page.
  const [cabinImage, garage, room] = use(
    (yardAssets ??= Promise.all([loadCabinAtlas(), loadGarage(), loadCabinModel()]))
  );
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
      camera={{ near: 0.045, far: 550, fov: 62 }}
      gl={{ antialias: false, alpha: false, powerPreference: 'high-performance' }}
      flat
    >
      <Shaft {...props} cabinImage={cabinImage} garage={garage} room={room} />ё{' '}
    </Canvas>
  );
}
