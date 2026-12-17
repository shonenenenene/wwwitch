import { Group, type MeshBasicMaterial } from 'three'
import { Batch } from '../batch.ts'

type Finish = {metal:MeshBasicMaterial, light:MeshBasicMaterial, print:MeshBasicMaterial}

export function buildOutletBypass(station:Group,mat:Finish,hasPrint:boolean){
  const panel=new Group(), casework=new Batch(), labels=new Batch()
  panel.name='Outlet bypass control';panel.position.set(9,1.82,7.6);station.add(panel)
  const plate=0x789183, bezel=0x283838, zinc=0xb3ada0, ivory=0xcfcaab, risk=0x9b8064
  // The cantilever is supported at the bulkhead, not by the nearby free-standing bench.
  casework.box(0,.15,.78,1.49,1.04,.64,bezel)
  casework.box(0,.16,.438,1.48,.99,.065,plate)
  casework.box(0,.73,.68,1.63,.092,.68,0x596c63)
  for(const x of [-.61,.61]){
    casework.beam([x,-.29,.88],[x,.63,2.38],.067,zinc)
    casework.beam([x,-.27,.91],[x,-.11,2.37],.051,bezel)
    casework.box(x,.45,2.33,.19,.59,.19,bezel)
    casework.box(x,.58,.395,.094,.084,.043,zinc)
    casework.box(x,-.25,.395,.094,.084,.043,zinc)
  }
  labels.patch([0,.52,.397],[-1.27,0,0],[0,.21,0],[516,4,1020,93])
  labels.patch([.39,-.23,.397],[-.56,0,0],[0,.14,0],[516,142,760,207])
  labels.patch([-.39,-.23,.397],[-.56,0,0],[0,.14,0],[767,142,1019,207])
  // Separate brass lockout for the broken primary drive, hung off its isolated line.
  casework.box(.05,.024,.386,.30,.335,.04,0x6a5942)
  labels.patch([.05,.00,.362],[-.26,0,0],[0,.24,0],[832,333,1020,506])
  casework.box(.05,.13,.348,.09,.07,.07,0xa48c5e)

  const attach=(b:Batch,m:MeshBasicMaterial,g:Group,name:string)=>{
    b.attach(g,m);g.children.at(-1)!.name=name
  }
  const rotor=new Group(), rotorMesh=new Batch()
  rotor.name='Bypass manual actuator';rotor.position.set(.447,.12,.348);panel.add(rotor)
  const r=.233,tau=Math.PI*2
  for(let j=0;j<20;j++){
    const a=tau*j/20,k=tau*(j+1)/20
    const here=(v:number)=>[r*Math.cos(v),r*Math.sin(v),-.09] as [number,number,number]
    rotorMesh.beam(here(a),here(k),.035,j%3===0?0xb75436:0x9e4b38)
    if(j%5===0)rotorMesh.beam([0,0,-.076],here(a),.024,0x583f37)
  }
  rotorMesh.box(0,0,-.065,.104,.104,.066,zinc)
  rotorMesh.box(r,0,-.09,.092,.08,.105,0xbd845b)
  casework.box(.447,.12,.337,.104,.104,.121,bezel)
  const pointer=new Group(), pin=new Batch()
  pointer.name='Floodgate position needle';pointer.position.set(-.35,.105,.305);panel.add(pointer)
  pin.box(0,.091,0,.011,.185,.021,0xb34733)
  pin.box(0,0,-.005,.047,.05,.024,0x5e4937)
  const cx=-.35,cy=.105
  for(let j=0;j<32;j++){
    const a=tau*j/32,k=tau*(j+1)/32
    const f=(t:number,d:number,z:number)=>[cx+d*Math.cos(t),cy+d*Math.sin(t),z] as [number,number,number]
    casework.quad(f(a,.219,.324),f(k,.219,.324),f(k,.242,.337),f(a,.242,.337),zinc)
    casework.quad(f(a,0,.344),f(k,0,.344),f(k,.224,.344),f(a,.224,.344),ivory)
  }
  // Instrument subdivisions, a real white dial and an actual moving red needle.
  for(let j=0;j<=10;j++){
    const a=Math.PI*.5-1.96+3.92*j/10
    const xy=(r:number)=>[cx+r*Math.cos(a),cy+r*Math.sin(a),.335] as [number,number,number]
    casework.beam(xy(j%5===0?.139:.162),xy(.196),j%5===0?.006:.003,bezel)
  }
  labels.patch([-.35,.012,.332],[-.182,0,0],[0,.054,0],[521,215,741,258])
  const ready=new Group(),warn=new Group(),ok=new Batch(),notice=new Batch()
  ready.name='Outlet open lamp';warn.name='Outlet isolated lamp'
  ready.position.set(-.627,-.143,.347);warn.position.set(.675,-.143,.347)
  panel.add(ready,warn)
  for(const x of [-.627,.675])casework.box(x,-.143,.375,.104,.114,.068,bezel)
  ok.box(0,0,-.016,.051,.056,.037,0x8cddaa)
  notice.box(0,0,-.016,.051,.056,.037,0xd18d59)
  // Follow the physical conduit back to the wall / outside actuator circuit.
  casework.beam([-.56,-.27,.68],[-.56,-.52,1.82],.036,risk)
  casework.beam([-.56,-.52,1.82],[-.56,-.58,2.23],.038,bezel)
  casework.beam([-.56,-.58,2.23],[-.56,1.23,2.23],.037,risk)
  attach(casework,mat.metal,panel,'Bulkhead bypass housing')
  if(hasPrint)attach(labels,mat.print,panel,'Bypass instruction plates')
  attach(rotorMesh,mat.metal,rotor,'Manual valve handwheel')
  attach(pin,mat.light,pointer,'Moving position indicator')
  attach(ok,mat.light,ready,'Green shutter signal')
  attach(notice,mat.light,warn,'Amber lockout signal')
  let previous=-1
  const pose=(outlet:number)=>{
    const x=Math.min(1,Math.max(0,outlet))
    if(x===previous)return
    previous=x
    rotor.rotation.z=x*Math.PI*5.75
    pointer.rotation.z=1.96-3.92*x
    ready.visible=x>=.98;warn.visible=!ready.visible
  }
  pose(0)
  return pose
}
