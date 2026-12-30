import { Group, LineSegments, Mesh, MeshBasicMaterial, Points, Texture, type BufferGeometry, type Material } from 'three'
import { Batch, type XYZ } from './batch'
import { dust, lights, makeSky } from './air'
import { createShaderWarmup } from './shaderWarmup'
import { prepareRoute } from './routeLoading'
import { makeMaterials, yardMaterials, type Portraits } from './materials'
import { drain, smooth, stairTop, end, lift, waterfall, sections, routeAt, finalLantern } from './route'
import type { Weather } from './journey'
import { waterFeatures } from './water'
import { createGridRelay, createGridCorona } from './layers/gridPower'
import { cabinTrip } from './layers/cabinTrip'
import { makeYardAirflow } from './blowerProps'
import { yardWind } from './layers/yardWind'
import { yardLitter } from './layers/yardLitter'
import { sampleDollBreeze } from './layers/dollBreeze'
import { mountServiceLanding } from './layers/serviceLanding'
import { serviceMaxZ } from './serviceWalk'
import { mountLance } from './layers/orbitalLance'
import { mountTowerLantern } from './layers/serviceLantern'
import { yardLight } from './layers/yardLight'
import { lineInMist } from './layers/lineInMist'
import { courtyard } from './layers/courtyard'
import { archFinish, archVoltage, practicalLens } from './layers/yardPracticals'
import { upperTransfer } from './layers/upperTransfer'
import { sectorSigns } from './sectorSigns'
import { homeX, homeZ, deckHeight } from './starter'
import type { Garage } from './garage'
import { mountCart } from './layers/treeWheels'
import { mountCableReel } from './layers/treeShelter'
import type { TreeCart } from './treeCart'
import { yardBonsai, mountSpecimenBus } from './layers/yardBonsai'
import { diagnosticCart } from './layers/rearYardProps'
import { mountScarf, salvageBench } from './layers/salvageBench'
import { seatedEngineer } from './layers/engineer'
import { playerRobot } from './playerRobot'
import { cartTools, looseTools } from './layers/looseTools'
import { livedInYard, teaBreak } from './layers/yardDetails'
import { cartPivot, repairShedSite, seatPivot, yardTree, pivotPoint, type Pivot } from './repairYard'
import { garageLight } from './layers/garageLight'
import { yardTaskFinish } from './layers/taskLights'
import type { VinylRecord } from './vinyl'
import type { RecordMotion } from './turntable'
import { serviceCourt } from './layers/serviceCourt'
import { garageClock } from './layers/garageClock'
import { cabinClock } from './cabin/clock'
import { trailer, type CabinAtlas } from './cabin'
import { liftShaft, mountLiftCar } from './layers/lift'
import { landingHall } from './layers/liftLanding'
import { landingPoster } from './layers/landingPoster'
import { motherland, type StoneModels } from './layers/colossi'
import { skyline } from './layers/structures'
import { plungePool, poolPortal, poolTileMaterial } from './layers/plungePool'
import { dawnDam } from './layers/dawnDam'
import { createPoolIntake } from './layers/poolIntake'
import { createDisposal } from './layers/disposal'
import { createArc } from './cableArc'
import { createShaftBolt } from './stormBolt'
import { createFlareCollision } from './flareCollision'
import { blackDeck, canyon } from './layers/blackShaft'

export type Kit = {
  stone: Batch
  metal: Batch
  foliage: Batch
  photos: Batch
  posters: Batch
  paper: Batch
  white: XYZ[]
  red: XYZ[]
  amber: XYZ[]
  lampGlass?: Batch
  stencil: Batch
}

function path(kit: Kit, start: number, stop: number) {
  const { stone, metal, white } = kit
  for (const span of sections) {
    if (span.s < start || span.s >= stop || span.border === 'drop') continue
    const count = Math.ceil((span.to - span.s) / 4)
    function point(t: number, side: number, dy = 0, inset = 0): XYZ {
      const s = span.s + (span.to - span.s) * t / count
      const { x, y, width } = routeAt(s)
      return [x + side * (width * .5 - inset), y + dy, -s]
    }
    for (let k = 0; k < count; k++) {
      const a = point(k, -1), b = point(k, 1)
      const c = point(k + 1, 1), d = point(k + 1, -1)
      const wet = span.s >= 305 && span.s < 535
      stone.quad(a, b, c, d, wet ? 0x929da2 : 0xb4b3a5, (b[0]-a[0]) / 5, (a[2]-d[2]) / 5)
      stone.quad(point(k,-1,-1.7),point(k,1,-1.7),b,a,0x535553)
      if (!k || (k % 9 === 0 && span.border !== 'wall')) {
        stone.box((a[0]+b[0])/2,a[1]-61,a[2]-1,(b[0]-a[0])*.68,120,2,0x575958)
      }
      for (const sign of [-1, 1]) {
        const p = point(k, sign), n = point(k + 1, sign)
        const side: [XYZ,XYZ,XYZ,XYZ] = [p,n,point(k+1,sign,-1.7),point(k,sign,-1.7)]
        if (sign > 0) side.reverse()
        stone.quad(...side,0x555754)
        if (span.border !== 'free') {
          metal.beam(point(k,sign,.02,.14),point(k+1,sign,.02,.14),.08,0x596062)
          const line: [XYZ,XYZ,XYZ,XYZ] = [
            point(k,sign,.012,.3), point(k,sign,.012,.18),
            point(k+1,sign,.012,.18), point(k+1,sign,.012,.3),
          ]
          if (sign < 0) line.reverse()
          metal.quad(...line, span.s < 505 ? 0xb0a595 : 0xb0c3c0)
        }
        if (span.border === 'rail') {
          metal.box(p[0],p[1]+.53,p[2],.085,1.08,.085,0x545754)
          for (const y of [.5,1.03]) metal.beam(point(k,sign,y),point(k+1,sign,y),.05,0x878782)
        }
        if (k % 5 === 0 && span.s < 884) {
          const y = p[1]+(span.border === 'rail'?1.1:.7)
          metal.box(p[0],y-.6,p[2],.17,1.19,.17,0x302f2c)
          metal.box(p[0],y,p[2],.2,.12,.19,0xf6f7ff)
          white.push([p[0], y+.06,p[2]])
        }
      }
    }
  }
}

export function buildShaft(atlas: CabinAtlas, model: Garage, room: BufferGeometry, portraits: Portraits) {
  const root = new Group()
  const mats = makeMaterials(portraits)
  const shaders=createShaderWarmup()
  const robot=playerRobot(mats.plain)
  root.add(robot.root)
  const screen = new Batch()
  const paper = new Texture(atlas.paper)
  const cabin = trailer(screen, mats.lighting, atlas.surfaces, room, paper)
  const yard = yardMaterials(mats.lighting,cabin.material.map!,paper,model.clockPortrait,model.bookPortrait)
  const red: XYZ[] = [], white: XYZ[] = [], amber: XYZ[] = []
  const zones: { group: Group, near: number, far: number }[] = []
  function zone(near: number, far: number, stencil: number, build: (kit: Kit) => void, masonry = mats.stone, finish = mats.plain) {
    const group = new Group()
    group.visible=false
    const kit = { stone: new Batch(), metal: new Batch(), foliage: new Batch(),
      photos: new Batch(), posters: new Batch(), paper: new Batch(), stencil: new Batch(), red, white, amber }
    build(kit)
    kit.stone.attach(group, masonry)
    kit.metal.attach(group, finish)
    kit.foliage.attach(group, mats.leaves)
    kit.photos.attach(group,yard.photos)
    kit.posters.attach(group,yard.posters)
    kit.paper.attach(group,yard.paper)
    kit.stencil.attach(group, mats.numbers[stencil])
    root.add(group)
    zones.push({ group, near, far })
    return group
  }
  const line=lineInMist()
  // Keep the island and pylon visible from the full-width service level.
  const starterNear=Math.min(-30, -serviceMaxZ - 3)
  const archBus={value:0}, archGlass=new Batch(), benchGlass=new Batch()
  const courtyardZone=zone(starterNear, 76, 0, kit=>courtyard(kit,line),archFinish(mats.stone,archBus),archFinish(mats.plain,archBus))
  courtyardZone.add(line.mesh(mats.lighting))
  const serviceLanding=mountServiceLanding(courtyardZone,mats.plain,mats.porcelain,mats.lanternMetal)
  let serviceLamp=false
  // Общая высота для строений, мелких предметов и пятен света во дворе.
  const island=new Group()
  island.position.y=deckHeight
  root.add(island)
  const floorShading=yardLight();island.add(floorShading.mesh)
  const grid=createGridRelay()
  const transfer = zone(starterNear, lift.exit + 1, 0, kit=>upperTransfer({...kit,lampGlass:archGlass}),mats.castConcrete)
  const archFinishGlass=mats.plain.clone()
  archFinishGlass.vertexColors=false
  archFinishGlass.onBeforeCompile=mats.plain.onBeforeCompile
  archFinishGlass.customProgramCacheKey=mats.plain.customProgramCacheKey.bind(mats.plain)
  archGlass.attach(transfer,archFinishGlass)
  transfer.add(...sectorSigns(mats.lighting))
  // Собираем мастерскую, лавку и тележку в собственных осях. Тот же поворот у коллизий.
  function place(pivot: Pivot, build: (kit: Kit) => void) {
    const group = zone(starterNear, lift.exit + 1, 0, build)
    const [x,z] = pivotPoint(pivot,0,0)
    group.position.set(x,0,z)
    island.add(group)
    group.rotation.y = pivot.yaw
    return group
  }
  // The GLB is centred on the shed pivot. Keep runtime effects in those same axes.
  const garage=new Group()
  garage.name='Garage04'
  garage.position.set(repairShedSite.x,0,repairShedSite.z)
  garage.rotation.y=repairShedSite.yaw
  const {stone,metal,photos,posters}=model.geometry
  garage.add(new Mesh(stone,mats.stone),new Mesh(metal,mats.plain),
    new Mesh(photos,yard.photos),new Mesh(posters,yard.posters))
  island.add(garage)
  zones.push({group:garage,near:starterNear,far:lift.exit+1})
  const updateGarage=garageLight(garage,model.bulbs,model.dial,yard.posters,mats.plain)
  place(cartPivot, kit => {
    diagnosticCart(kit)
    cartTools(kit)
  })
  const cloth=new Batch()
  const tree=place(yardTree,kit=>yardBonsai(kit,cloth))
  cloth.attach(tree,mats.canvas)
  const specimenPower=mountSpecimenBus(tree,mats.plain)
  const moveTree=mountCart(tree,mats.plain)
  const turnReel=mountCableReel(tree,mats.plain)
  const tail=new Batch()
  const bench=place(seatPivot, kit => {
    salvageBench({...kit,lampGlass:benchGlass},tail)
    teaBreak(kit)
  })
  const updateScarf=mountScarf(bench,tail,mats.plain)
  const engineer=seatedEngineer(mats.plain,mats.engineerFace,mats.engineerShoes)
  engineer.root.position.set(seatPivot.x,0,seatPivot.z)
  bench.add(engineer.root)
  const fittings=new Batch()
  const wind=yardWind(fittings,mats.plain,mats.leaves,mats.canvas)
  const localLenses=new Batch(),lensFinish=mats.plain.clone()
  const taskFinish=yardTaskFinish(mats.plain)
  lensFinish.onBeforeCompile=mats.plain.onBeforeCompile
  lensFinish.customProgramCacheKey=mats.plain.customProgramCacheKey.bind(mats.plain)
  const court=zone(starterNear, lift.exit + 1, 0, kit => {
    kit.lampGlass=localLenses
    livedInYard(kit)
    looseTools(kit)
    serviceCourt(kit)
  },mats.stone,taskFinish)
  fittings.attach(court,mats.plain)
  localLenses.attach(court,lensFinish)
  benchGlass.attach(bench,lensFinish)
  const litter=yardLitter(mats.plain,mats.lighting.homeLight,mats.lighting),yardAir=makeYardAirflow()
  let yardTool:Parameters<typeof litter.broomFrame>[0]|undefined
  const shaftToolScope=new Group();shaftToolScope.name='Shaft | carried maintenance tool'
  shaftToolScope.position.y=deckHeight;root.add(shaftToolScope)
  const corona=createGridCorona(wind.gridSpans)
  court.add(wind.wires,litter.mesh,corona.root)
  island.add(court)
  const home = zone(starterNear, 76, 0, () => {})
  island.add(home)
  home.position.set(homeX,0,homeZ)
  const trip=cabinTrip(mats.lighting.cabinFlash.value)
  home.add(cabin,trip.mesh)
  screen.attach(home,mats.terminal)
  const clock=cabinClock()
  const wallClock=garageClock(yard.posters.map,model.clockPortrait)
  home.add(clock.mesh)
  const station = zone(starterNear, 250, 0, liftShaft)
  const chargeGlass = new MeshBasicMaterial({vertexColors:true, color:0xb8a290, toneMapped:false})
  const updateCar = mountLiftCar(station,mats.plain,chargeGlass)
  // Each batch consumes its own lights. Later zones must not replace the
  // beacons already mounted in the yard, or leave stale geometry on a seek.
  const beacons:ReturnType<typeof lights>[]=[]
  function attachLights(){
    const add=(points:ReturnType<typeof lights>)=>{
      root.add(points)
      beacons.push(points)
    }
    if(red.length || amber.length)add(lights(red,true,amber))
    if(white.length)add(lights(white,false))
    red.length=white.length=amber.length=0
  }
  attachLights()

  let flareCollision:ReturnType<typeof createFlareCollision>|undefined
  function buildMine(){
    const landing=zone(lift.entry,69,0,landingHall,mats.shaftConcrete)
    const canyonFloor=zone(lift.entry,620,0,kit=>{
      blackDeck(kit)
      canyon(kit)
    },mats.shaftConcrete)
    flareCollision=createFlareCollision(
      [...canyonFloor.children,...landing.children].flatMap(o=>o instanceof Mesh ? [o.geometry] : [])
    )
    mountLance(canyonFloor,mats.lance,mats.plain)
    landing.add(landingPoster(mats.lighting))
    shaders.add(landing,canyonFloor,stormSpan.mesh,water.root)
    attachLights()
  }

  let intake:ReturnType<typeof createPoolIntake>|undefined
  let disposal:ReturnType<typeof createDisposal>|undefined
  let sunrise:Group|undefined
  let returnLight:ReturnType<typeof mountTowerLantern>|undefined
  let sculptures:StoneModels|undefined
  function installSculptures(models:StoneModels){
    if(sculptures)return
    sculptures=models
    if(disposal){
      disposal.mountHead(models.head)
      shaders.add(disposal.root)
    }
    if(sunrise){
      const memorial=motherland(models.memorial,mats.lighting.seconds)
      sunrise.add(memorial)
      shaders.add(memorial)
    }
  }
  function buildOutlet(){
    const tiles=new Batch()
    plungePool(tiles)
    const monuments=new Batch()
    sunrise=zone(795,end+50,2,kit=>{
      path(kit,stairTop,end+8)
      skyline(kit,monuments,tiles)
      poolPortal(kit)
    })
    monuments.attach(sunrise,mats.towers)
    if(sculptures)sunrise.add(motherland(sculptures.memorial,mats.lighting.seconds))
    returnLight=mountTowerLantern(sunrise,finalLantern,mats.lanternMetal)
    const dam=zone(779,end+50,2,dawnDam,mats.damConcrete,mats.damSteel)
    dam.name='DawnDam'
    tiles.attach(dam,poolTileMaterial(mats.lighting.seconds))
    shaders.add(sunrise,dam)
    attachLights()
  }

  const route=prepareRoute([
    {from:lift.entry,to:620,build:buildMine},
    {from:454,to:625,build(){
      intake=createPoolIntake(true)
      root.add(intake.root)
      shaders.add(intake.root)
    }},
    {from:520,to:957,build(){
      disposal=createDisposal(sculptures?.head)
      disposal.root.visible=false
      root.add(disposal.root)
      shaders.add(disposal.root)
    }},
    {from:779,to:end+50,build:buildOutlet},
  ])

  const sky = makeSky(mats.lighting), motes = dust(mats.lighting)
  const water = waterFeatures(mats.plain, mats.lighting)
  const arc=createArc(mats.lighting.arc.value)
  const stormSpan=createShaftBolt()
  root.add(sky, motes, water.root,arc.mesh,stormSpan.mesh)
  return {
    root,
    shaders,
    updateRobot: robot.update,
    updateBroom(state:Parameters<typeof litter.broomFrame>[0],camera:Parameters<typeof litter.broomFrame>[1],
      time:number,active:boolean,reduced:boolean,player?:Parameters<typeof litter.broomFrame>[5],
      input?:Parameters<typeof litter.broomFrame>[6],shaftCarry=false){
      yardTool=active?state:undefined
      const toolParent=(shaftCarry && state.rack===1) || state.inShaft ? shaftToolScope : litter.mesh
      const handParent=shaftCarry || (state.inShaft && state.rack===1) ? shaftToolScope : litter.mesh
      const brushParent=shaftCarry && state.rack===0 ? shaftToolScope : litter.mesh
      if(litter.brush.parent!==brushParent)brushParent.add(litter.brush)
      if(litter.blower.parent!==toolParent)toolParent.add(litter.blower,litter.blowerJet)
      if(litter.broomHands.parent!==handParent)handParent.add(litter.broomHands)
      litter.broomFrame(state,camera,time,active,reduced,player,input,shaftCarry,flareCollision)
    },
    takeSweepSound: litter.takeSweepSound,
    broomHands: litter.broomHands,
    setServiceLamp(on:boolean) { serviceLamp=on },
    setGridPower: grid.set,
    updateTrip: trip.update,
    setFeederFocus: corona.setFocus,
    takeGridJunctions: corona.takeJunctions,
    ripple: water.ripple,
    recordLighting: mats.lighting,
    route,
    installSculptures,
    get flareCollision(){return flareCollision},
    update(time: number, height: number, reduced: boolean, w: Weather, cut: boolean, record:VinylRecord|null=null, cart?:TreeCart, motion?: RecordMotion, machineTime=time) {
      const { s } = w
      route.ensure(s)
      const shaftUnlit = w.descent===1 && s>=lift.exit && s<drain
      const supply=grid.sample(machineTime),voltage=supply.voltage
      mats.lighting.yardVoltage.value=voltage
      const houseLight=reduced?voltage:supply.light
      mats.lighting.homeLight.value=houseLight
      mats.lighting.apronPower.value=serviceLamp?houseLight:0
      updateCar(w,voltage)
      for (const z of zones) z.group.visible = z.near <= s && s <= z.far
      island.visible=home.visible || court.visible
      if(courtyardZone.visible){
        sampleDollBreeze(mats.porcelainBreeze.value,time,reduced)
        serviceLanding.update(time,reduced,serviceLamp,yardTool?.airJet,houseLight)
      }
      if(sunrise?.visible) returnLight?.update(time,reduced,true)
      if(home.visible || garage.visible){
        const now=new Date()
        if(home.visible)clock.update(time,reduced,now)
        if(garage.visible)wallClock(now)
      }
      if(court.visible) {
        corona.update(machineTime,reduced,supply,height,grid.age)
        archBus.value=archVoltage(grid.age,voltage)
        const al=archBus.value
        archFinishGlass.color.setRGB(.026+1.1*al,.032+.75*al,.026+.36*al)
        floorShading.setPower(houseLight)
        lensFinish.color.setScalar(practicalLens(houseLight))
        specimenPower(voltage)
        clock.mesh.visible=voltage>.5
        moveTree(cart)
        yardAir.update(time,reduced,yardTool,cart)
        updateScarf(time,reduced,yardAir.scarf)
        engineer.update(time,reduced,yardAir.engineer)
        const payout=wind.update(time,reduced,cart,yardAir)
        turnReel(payout)
        litter.update(time,reduced)
        updateGarage(time,reduced,record,motion,voltage,houseLight)
      }
      const { lighting } = mats
      lighting.seconds.value = time
      chargeGlass.color.setRGB(.63 + .12*w.gate, .45 + .22*w.gate, .29 + .14*w.gate)
      // See daylight through the pipe mouth while the camera is still submerged.
      const through=smooth(791,waterfall.lip,s)*(1-smooth(waterfall.lip,waterfall.impact,s))*w.water
      lighting.climate.value.set(w.garden,w.water-through,w.dawn+through,w.flash)
      sky.material.uniforms.stormBolt.value.set(w.bolt, w.storm?.bearing ?? 0)
      stormSpan.update(w,height)
      water.update(time, height, reduced, w, cut)
      intake?.update(time,1,s,reduced)
      disposal?.update(machineTime,s,height,reduced)
      motes.visible = !reduced && w.rain < .25 && !shaftUnlit
      motes.material.uniforms.time.value = time
      for (const beacon of beacons) {
        beacon.visible = !shaftUnlit
        beacon.material.uniforms.height.value = height
        beacon.material.uniforms.clock.value = reduced ? 0 : time
        beacon.material.uniforms.garden.value = w.garden
        beacon.material.uniforms.yardVoltage.value = voltage
      }
      return arc.update(s,time,height,shaftUnlit && !reduced)
    },
    dispose() {
      shaders.dispose()
      water.dispose()
      if(intake){root.remove(intake.root);intake.dispose()}
      const materials = new Set<Material>([mats.stone,mats.plain,mats.leaves,...mats.numbers])
      root.traverse(obj => {
        if (obj instanceof Mesh || obj instanceof Points || obj instanceof LineSegments) {
          obj.geometry.dispose()
          materials.add(obj.material)
        }
      })
      const textures = new Set<Texture>()
      for (const m of materials) {
        if ('map' in m && (m as typeof mats.stone).map) textures.add((m as typeof mats.stone).map!)
        m.dispose()
      }
      for (const texture of textures) texture.dispose()
    },
  }
}
