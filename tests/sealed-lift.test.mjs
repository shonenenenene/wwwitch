import assert from 'node:assert/strict'
import test from 'node:test'
import { Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { lift, liftPose } from '../src/shaft/route.ts'
import { createIntroQuest } from '../src/shaft/introQuest.ts'
import { neutral, spawn, step, liftPanel, requestDescent } from '../src/shaft/motion.ts'
import { weather } from '../src/shaft/journey.ts'
import { mountLiftCar } from '../src/shaft/layers/lift.ts'
import { landingHall, posterCenter } from '../src/shaft/layers/liftLanding.ts'
import { kitTable } from '../src/shaft/liftLanding.ts'

const solid=new MeshBasicMaterial()
function hit(group,origin,direction,length) {
  const ray=new Raycaster(new Vector3(...origin),new Vector3(...direction).normalize(),.001,length)
  const hits=ray.intersectObject(group)
  return hits.find(h=>h.object.visible && h.object.parent.visible)
}

test('Вход закрывается до движения. Во время спуска кабина закрыта и сверху, и с обеих сторон',()=>{
  const shell=new Group()
  const update=mountLiftCar(shell,solid,solid)
  for(const progress of [0,.14,.29,.51,.73,.85,1,.48,0]){
    const {y,entryOpen,gate,descent}=liftPose(progress)
    const w=weather(lift.center,y+1.7,0,false,0,progress)
    assert.equal(w.liftProgress,progress)
    assert.equal(w.entryOpen,entryOpen)
    if(descent>0)assert.equal(entryOpen,0)
    if(descent<1)assert.equal(gate,0)
    update(w)
    shell.updateMatrixWorld(true)
    const eye=[0,y+1.7,-lift.center]
    const open=progress===0?1:progress===1?-1:0
    for(const d of [-1,1]){
      const ray=hit(shell,eye,[0,0,d],3.05)
      assert.equal(!!ray,d!==open,'Ось проёма: '+[progress,d])
    }
    if(!open){
      for(const x of [-2,0,2])for(const offset of [0,2.31]){
        const spectator=[x,y+1.7,-lift.center-offset]
        for(let i=0;i<32;i++)for(const dy of [-1,-.33,0,.32,1]){
          const a=Math.PI*i/16
          assert.ok(hit(shell,spectator,[Math.cos(a),dy,Math.sin(a)],9),'Утечка: '+[progress,x,offset,i,dy])
        }
        assert.ok(hit(shell,spectator,[0,1,0],2.35))
      }
    }
  }
})

test('У тамбура есть боковые стены, крыша, опора под сумкой, и свободная ось прохода',()=>{
  const stone=new Batch(), metal=new Batch(), group=new Group()
  landingHall({stone,metal})
  stone.attach(group,solid)
  metal.attach(group,solid)
  const {x,s,height}=kitTable
  for(const offset of [-.38,0,.38]){
    const top=hit(group,[x+offset,lift.bottom+height+.14,-s],[0,-1,0],.18)
    assert.ok(top && Math.abs(top.point.y-lift.bottom-height)<.01)
  }
  for(const station of [35.5,37,39,41.5,42.7]){
    const eye=[0,lift.bottom+1.7,-station]
    for(const dir of [[-1,0,0],[1,0,0],[0,1,0]])assert.ok(hit(group,eye,dir,2.8))
  }
  for(const x of [-1.6,0])for(const h of [.3,1.7,3.15]){
    assert.equal(hit(group,[x,lift.bottom+h,-lift.exit],[0,0,-1],10),undefined)
  }
})

test('Щит вдоль правой стены, перед ним свободны путь и место у длинной кромки',()=>{
  const {left,right,depth,s,height}=kitTable
  assert.ok(left>1.1 && right<=lift.width/2 && depth>1.5)
  assert.ok(posterCenter[0]>right-.15 && Math.abs(posterCenter[2]+s)<.02)
  const stone=new Batch(), metal=new Batch(), group=new Group()
  landingHall({stone,metal})
  metal.attach(group,solid)
  for(const delta of [-.65,0,.65]){
    const face=hit(group,[0,lift.bottom+height-.06,-s+delta],[1,0,0],right)
    assert.ok(face && Math.abs(face.point.x-left)<.03)
  }
  const board=hit(group,[0,posterCenter[1],-s],[1,0,0],right)
  assert.ok(board && board.point.x>posterCenter[0] && board.point.x<posterCenter[0]+.02)
})

test('Стол не проходим насквозь; из-за него можно без прыжка вернуться в кабину',()=>{
  const p={...spawn(1),x:kitTable.x}
  const keys={...neutral(),forward:1,run:true}
  for(let i=0;i<120;i++)step(p,keys,1/30)
  assert.ok(Math.abs(-p.z-(kitTable.s-kitTable.depth/2-.22))<.001)
  keys.forward=0
  keys.side=-1
  for(let i=0;i<6;i++)step(p,keys,1/30)
  keys.side=0
  keys.forward=1
  for(let i=0;i<16;i++)step(p,keys,1/30)
  assert.ok(-p.z>43 && p.grounded)
  keys.forward=-1
  for(let i=0;i<75;i++)step(p,keys,1/30)
  assert.ok(-p.z<lift.center && -p.z>lift.entry+.42)
})

test('Прыжок у решёток тамбура не выпускает игрока сквозь стену',()=>{
  for(const sign of [-1,1]){
    const p={...spawn(1),x:sign*1.94,z:-39.25}
    const keys={...neutral(),side:sign,run:true,jump:true}
    for(let i=0;i<120;i++){
      step(p,keys,1/120)
      assert.ok(Math.abs(p.x)<2.13 && !p.falling)
    }
    assert.ok(p.grounded && p.y===lift.bottom)
  }
})

test('The actual lift leaves and player collision both wait for power and desk inspection',()=>{
  const shell=new Group(),update=mountLiftCar(shell,solid,solid)
  for(const liftPanelMode of [true,false]){
    const q=createIntroQuest(),p={...spawn(),x:0,y:0,z:-lift.entry+1.6}
    const input={...neutral(),liftPanel:liftPanelMode,forward:1,run:true}
    for(const phase of ['life','search','computer','fault','relay','powered','read']){
      if(phase==='read')assert.ok(q.readComputer())
      else q.reset(phase)
      Object.assign(input,{jump:!q.liftUnlocked,gridPowered:q.powered,liftUnlocked:q.liftUnlocked})
      update(weather(-p.z,1.7,0,false,0,0,q.liftUnlocked),Number(q.gridLive))
      shell.updateMatrixWorld(true)
      for(const x of [-1.6,0,1.6]){
        const door=hit(shell,[x,1.7,-lift.center],[0,0,1],3.05)
        assert.equal(!!door,phase!=='read')
      }
      for(let i=0;i<180;i++)step(p,input,1/120)
      if(phase!=='read'){
        assert.ok(-p.z<lift.entry)
        assert.equal(liftPanel(p,q.powered,q.liftUnlocked),['fault','relay'].includes(phase)?'offline':'computer')
        requestDescent(p,q.powered,q.liftUnlocked)
        assert.ok(!p.liftRequested && !p.liftProgress)
      }
    }
    requestDescent(p,q.powered,q.liftUnlocked)
    step(p,input,1/120)
    assert.ok(p.liftProgress>0)
  }
})
