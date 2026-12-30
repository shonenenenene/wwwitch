import test from 'node:test'
import assert from 'node:assert/strict'
import { ShaderLib, Group, MeshBasicMaterial } from 'three'
import { createGridRelay, createGridCorona, gridTravelSeconds, gridRampSeconds, gridLightSettleSeconds, gridJunctionAges, faultLaunches, faultJoint } from '../src/shaft/layers/gridPower.ts'
import { yardWind } from '../src/shaft/layers/yardWind.ts'
import { Batch } from '../src/shaft/batch.ts'
import { towerFeeds,towerFeedBrackets } from '../src/shaft/layers/transmissionTower.ts'
import { deckHeight,lift } from '../src/shaft/starter.ts'
import { mountLiftCar } from '../src/shaft/layers/lift.ts'
import { weather } from '../src/shaft/journey.ts'
import { restoreTravelSeconds } from '../src/shaft/introQuest.ts'
import { applyMonitorPower } from '../src/shaft/cabin/electronics.ts'
import { createRecordFlight } from '../src/components/Scene/recordFlight.ts'
import { lightingUniforms } from '../src/components/Scene/ps1.ts'
import { hangingLine } from '../src/shaft/yardLife.ts'
import { yardLight } from '../src/shaft/layers/yardLight.ts'
import { cabinTrip } from '../src/shaft/layers/cabinTrip.ts'
import { tripContacts,tripCut,tripSeconds } from '../src/shaft/gridTimeline.ts'

test('the trailer discharges at the same contacts as the sound, then the room stays dark',()=>{
  const flash=lightingUniforms().cabinFlash.value,fx=cabinTrip(flash)
  const {position,timing}=fx.mesh.geometry.attributes
  assert.equal(fx.mesh.visible,false)
  assert.ok(tripContacts.some(c=>c.at===tripCut))
  assert.ok(tripContacts.filter(c=>c.y>2.5).length>=3)
  assert.ok(tripContacts.some(c=>c.z< -1.5) && tripContacts.some(c=>c.z>.7))
  for(const {at,x,y,z} of tripContacts){
    const i=Array.from({length:timing.count},(_,i)=>i).find(i=>timing.getZ(i)===1 && Math.abs(timing.getX(i)-at)<.00001)
    assert.ok(Math.hypot(position.getX(i)-x,position.getY(i)-y,position.getZ(i)-z)<.00001)
    fx.update(at,false,640)
    assert.equal(fx.mesh.visible,true)
    assert.deepEqual(flash.toArray(),[x,y+deckHeight,z,1])
    fx.update(at,true,400)
    assert.equal(flash.w,0)
    assert.equal(fx.mesh.material.uniforms.soft.value,1)
  }
  for(let i=0;i<timing.count;i++)assert.ok(timing.getX(i)+timing.getY(i)<tripSeconds)
  fx.update(null,false,640)
  assert.equal(flash.w,0)
  assert.equal(fx.mesh.visible,false)
})

test('outage is cold; a live reset starts one feed run and the load closes at its far end',()=>{
  assert.equal(restoreTravelSeconds,gridTravelSeconds)
  const r=createGridRelay()
  assert.equal(r.sample(50).voltage,0)
  r.set(true,true);assert.equal(r.sample(50.1).voltage,0)
  r.set(true,false);assert.ok(r.sample(51).travel>0)
  assert.equal(r.sample(51.5).voltage,0)
  assert.ok(gridRampSeconds>=.6&&gridRampSeconds<=.95)
  const arrived=50.1+gridTravelSeconds
  assert.equal(r.sample(arrived-.01).voltage,0,'house stays dark while the current is in the line')
  const halfway=r.sample(arrived+gridRampSeconds*.5)
  assert.equal(halfway.travel,-1)
  assert.ok(Math.abs(halfway.voltage-.5)<.00001)
  assert.deepEqual(r.sample(arrived+gridRampSeconds+.01),{voltage:1,light:1,travel:-1,fault:false})
  let dips=0,last=1
  for(let i=0;i<200;i++){
    const {light,voltage}=r.sample(arrived+gridRampSeconds+i*.005)
    if(light<.99&&last>=.99)dips++
    assert.equal(voltage,1,'local lamp flicker does not drop the supply')
    last=light
  }
  assert.equal(dips,3)
  assert.equal(r.sample(arrived+gridLightSettleSeconds).light,1)
  r.set(false,false);assert.equal(r.sample(56).fault,true)
  r.set(true,false);assert.deepEqual(r.sample(56),{voltage:1,light:1,travel:-1,fault:false})
})

test('repair glints follow actual spans, ending at trailer and cabinet; fault comes from a conductor',()=>{
  const material=new MeshBasicMaterial()
  const wind=yardWind(new Batch(),material,material.clone(),material.clone())
  const fx=createGridCorona(wind.gridSpans)
  const {geometry}=fx.ribbon
  const p=geometry.getAttribute('position'),t=geometry.getAttribute('arrival')
  assert.ok(p.count<1500 && p.count===t.count)
  const vec=i=>[p.getX(i),p.getY(i),p.getZ(i)]
  const close=(a,b)=>Math.hypot(...a.map((x,j)=>x-b[j]))<.04
  assert.ok(close(vec(0),[towerFeeds[0][0],towerFeeds[0][1]-deckHeight,towerFeeds[0][2]]))
  const endpoint=wind.gridSpans[2][1]
  assert.ok(Array.from({length:p.count},(_,i)=>i).some(i=>t.getX(i)>.97&&close(vec(i),endpoint)))
  const shapes=geometry.getAttribute('shape')
  const forkPoints=Array.from({length:p.count},(_,i)=>i).filter(i=>shapes.getX(i)>0)
  assert.ok(forkPoints.length>30 && p.count<1500)
  assert.ok(forkPoints.some(i=>t.getX(i)>.10&&t.getX(i)<.56))
  assert.ok(forkPoints.every(i=>t.getX(i)<.62),'the downstream leads after the gantry only glow')
  assert.ok(Array.from({length:p.count},(_,i)=>i).every(i=>t.getX(i)<=.62001||shapes.getW(i)===0),'the glow follows the downstream wire with no jitter')
  assert.match(fx.ribbon.material.vertexShader,/smoothstep.*fract\(spanTime\)/)
  assert.match(fx.ribbon.material.fragmentShader,/arcEnd/)
  fx.update(0,false,{voltage:0,travel:-1,fault:true})
  assert.equal(fx.ribbon.visible,false);assert.equal(fx.sparks.visible,true)
  for(const [j,id] of [[0,3],[1,4]]){
    const [a,b,sag]=wind.gridSpans[id],joint=faultJoint(wind.gridSpans[id])
    const u=.72/Math.hypot(b[0]-a[0],b[2]-a[2]);assert.ok(close(joint,hangingLine(a,b,sag,u,0)))
    const position=fx.sparks.geometry.getAttribute('position'),index=j*faultLaunches
    assert.ok(close(joint,[position.getX(index),position.getY(index),position.getZ(index)]))
    assert.ok(Math.hypot(...joint.map((v,k)=>v-a[k]))>.68,'release sits past the solid terminal casing')
  }
  const sparkPos=fx.sparks.geometry.getAttribute('position')
  assert.ok(close([sparkPos.getX(3*faultLaunches),sparkPos.getY(3*faultLaunches),sparkPos.getZ(3*faultLaunches)],
    [towerFeedBrackets[0][0],towerFeedBrackets[0][1]-deckHeight,towerFeedBrackets[0][2]]))
  assert.ok(sparkPos.count<=196,'both lower and upper releases plus junctions share one small fixed buffer')
  fx.update(1,true,{voltage:0,travel:-1,fault:true})
  assert.equal(fx.sparks.material.uniforms.soft.value,1)
  fx.setFocus(.88);assert.equal(fx.sparks.material.uniforms.focusAge.value,.88)
  fx.setFocus(null);assert.equal(fx.sparks.material.uniforms.focusAge.value,-1)
  assert.match(fx.sparks.material.vertexShader,/mix\(burst,steady,soft\)/)
  fx.update(1,false,{voltage:0,travel:.5,fault:false})
  assert.equal(fx.ribbon.visible,true)
  fx.update(4,false,{voltage:1,travel:-1,fault:false},640,3.8)
  assert.equal(fx.root.visible,false)
  assert.ok(fx.root instanceof Group)
})

test('the restore sparks are local to the gantry and cabin feed, with one contact cue each',()=>{
  const material=new MeshBasicMaterial()
  const wind=yardWind(new Batch(),material,material.clone(),material.clone())
  const fx=createGridCorona(wind.gridSpans)
  const at=age=>fx.update(age,false,{voltage:0,light:0,travel:age>=0&&age<gridTravelSeconds?age/gridTravelSeconds:-1,fault:age<0},640,age)
  at(0);assert.deepEqual(fx.takeJunctions(),[])
  at(gridJunctionAges.gantry+.020);assert.ok(fx.sparks.visible)
  const [gantry]=fx.takeJunctions();assert.equal(gantry.kind,'gantry')
  const [x,y,z]=wind.gridSpans[3][1]
  assert.ok(Math.hypot(gantry.x-x,gantry.y-y-deckHeight,gantry.z-z)<.33)
  at(gridJunctionAges.gantry+.26);assert.deepEqual(fx.takeJunctions(),[])
  at(gridJunctionAges.cabin+.15);assert.ok(fx.sparks.visible && !fx.ribbon.visible)
  const [cabin]=fx.takeJunctions();assert.equal(cabin.kind,'cabin')
  const [a,b,c]=wind.gridSpans[2][1]
  assert.ok(Math.hypot(cabin.x-a,cabin.y-b-deckHeight,cabin.z-c)<.33)
  at(3.43);assert.deepEqual(fx.takeJunctions(),[]);assert.ok(!fx.sparks.visible)
  at(-1);at(gridJunctionAges.gantry+.020);assert.equal(fx.takeJunctions()[0].kind,'gantry')
})

test('puddles of electric light fade without toggling or changing the static ground shadows',t=>{
  const ctx=new Proxy({createRadialGradient:()=>({addColorStop(){}})}, {get:(x,k)=>x[k]??(()=>{})})
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  t.after(()=>delete globalThis.document)
  const layer=yardLight(),shadow=layer.mesh.getObjectByName('Yard contact shadows'),spill=layer.mesh.getObjectByName('Yard lamp spill')
  assert.ok(shadow.material.map!==spill.material.map)
  layer.setPower(0);assert.equal(spill.visible,false)
  layer.setPower(.32);assert.equal(spill.visible,true);assert.equal(spill.material.opacity,.32)
  layer.setPower(1);assert.equal(spill.material.opacity,1);assert.equal(shadow.material.opacity,1)
})

test('parked upper car goes electrically dark; live main or a lower supply lights the installed fixtures',()=>{
  const station=new Group(),finish=new MeshBasicMaterial()
  const frame=mountLiftCar(station,finish,finish)
  const groups=['Lift powered ceiling glass','Lift electrical instruments'].map(n=>station.getObjectByName(n))
  const lamps=()=>groups.every(o=>o.visible),cold=()=>groups.every(o=>!o.visible)
  const w=p=>weather(lift.center,lift.bottom*p+1.6,0,false,0,p)
  frame(w(0),0);assert.ok(cold())
  frame(w(0),1);assert.ok(lamps())
  frame(w(0),0);assert.ok(cold())
  frame(w(1),0);assert.ok(lamps())
})

test('monitor draws blank glass and shelf paper is shaded by the same live voltage uniform',()=>{
  const lighting=lightingUniforms(),monitor=new MeshBasicMaterial()
  applyMonitorPower(monitor,lighting.yardVoltage)
  const a={...ShaderLib.basic,uniforms:{}};monitor.onBeforeCompile(a)
  assert.equal(a.uniforms.yardVoltage,lighting.yardVoltage)
  assert.match(a.fragmentShader,/diffuseColor\.rgb\s*=\s*mix\(darkGlass,diffuseColor\.rgb,yardVoltage\)/)
  const flight=createRecordFlight(lighting)
  const cover=flight.root.children[0].getObjectByName('sleeve')
  const b={...ShaderLib.basic,uniforms:{}};cover.material.onBeforeCompile(b)
  assert.equal(b.uniforms.yardVoltage,lighting.yardVoltage)
  assert.equal(b.uniforms.homeLight,lighting.homeLight)
  assert.match(b.fragmentShader,/recordDeskFalloff\(localAlbum\)\s*\*\s*homeLight/,'the real shelf sleeves share the clamp lamp and its power circuit')
  assert.match(b.fragmentShader,/\* mix\(vec3\(.30,.34,.36\),vec3\(.89,.82,.71\),yardVoltage\)/)
  assert.match(b.fragmentShader,/albumPrint, uShowcase/,'full-bright inventory art is still preserved')
  flight.dispose();lighting.overcast.value.dispose();monitor.dispose()
})

test('the restoration arc keeps restrained forks close to the feeder',()=>{
  const material=new MeshBasicMaterial()
  const wind=yardWind(new Batch(),material,material.clone(),material.clone())
  const fx=createGridCorona(wind.gridSpans)
  const {position,shape}=fx.ribbon.geometry.attributes
  let root=-1,longest=0
  for(let i=0;i<position.count;i+=2){
    if(!shape.getY(i)){root=-1;continue}
    if(shape.getX(i)===0)root=i
    assert.ok(root>=0)
    longest=Math.max(longest,Math.hypot(
      position.getX(i)-position.getX(root),
      position.getY(i)-position.getY(root),
      position.getZ(i)-position.getZ(root),
    ))
  }
  assert.ok(longest>1.3 && longest<1.78,`fork length ${longest} m`)
})
