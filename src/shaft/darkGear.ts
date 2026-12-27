import { canLook, lookPrompt, lookSeconds } from './lanceCue.ts'
import { selectEquipment } from './equipment.ts'
import type { BroomState } from './yardSweeping.ts'
import { broomGround } from './broomCollision.ts'
import { clamp, streamStart, lift, routeAt, smooth } from './route.ts'
import { kitTable, landingEnd } from './liftLanding.ts'
import type { FlareCollision } from './flareCollision.ts'
import type { BlowerJet } from './blowerAir.ts'
import { freshShade, makeShades, shadeBase, shadeCoreScale, stepShade, type ShadeBurn, type ShadeState } from './shadeEncounters.ts'
import { facesInteractionPoint, type InteractionAim } from './interactionAim.ts'

export const flareBag=kitTable
export const bagHintEnd=50
export const maxLights=20
export const flareLifetime=600
export const strikeAt=.29, igniteAt=.41, swingTime=.18, drawTime=.31
// Опорная поза в системе камеры: конец взмаха и начало свободного полёта совпадают.
export const releasePose={x:-.177,y:.047,z:-.636,turn:-.62,phase:-.8}
const holdSeconds=1.15
// В полностью чёрном кадре переносим игрока в нижнюю кабину, затем проявляем её.
export const engulfAt=.92, recoverAt=1.46
/** Original anchor retained for route/debug consumers. */
export const shade=makeShades()[0]
type Traveller={grounded?:boolean,broom?:BroomState,x:number,y:number,z:number,liftProgress:number}
type Action={take?:boolean,ignite?:boolean,holding?:boolean,release?:boolean,cancel?:boolean,yaw?:number,pitch?:number}
type Light={yard?:boolean;x:number,y:number,z:number,vx:number,vy:number,vz:number,age:number,rest:boolean,roll:number,yaw:number,spin:number}
type Burn=ShadeBurn

export function createDarkGear(){
  return {
    lookAge:-1,lookYaw:0,lookPitch:0,active:false,stowed:false,nearBag:false,showBagHint:false,equipped:false,hasFlare:false,
    remaining:0,charge:0,sincePickup:0,sinceLight:0,heldAge:0,drawDelay:0,
    swing:0,power:0,releaseYaw:0,releasePitch:0,lit:false,igniting:false,struck:false,recovered:false,
    lights:[] as Light[],burn:null as Burn|null,engulf:0,hasBlower:false,
    shades:makeShades(),hitShade:null as ShadeState|null,dispersedShade:null as ShadeState|null,engulfShade:null as ShadeState|null,
    ignited:false,hit:false,landed:null as Light|null,prompt:'',
  }
}
export type DarkGear=ReturnType<typeof createDarkGear>
export function resetDarkGear(g:DarkGear,keepEquipment=false){
  const next=createDarkGear()
  if(keepEquipment && g.equipped){
    next.equipped=true
    next.remaining=g.remaining
    next.stowed=g.stowed
    next.hasFlare=true
    next.lit=next.recovered=g.lit
  }
  Object.assign(g,next)
}

function cast(p:Traveller,input:Action,power:number,collision?:FlareCollision):Light{
  const yaw=input.yaw ?? 0, pitch=input.pitch ?? 0
  const side=Math.sin(yaw), forward=Math.cos(yaw)
  const k=smooth(.12,1,power)
  const angle=.29+pitch*.85, speed=.09+17.9*k
  const run=speed*Math.cos(angle)
  // Даже короткое нажатие отпускает светоч из руки, но почти без
  // горизонтальной скорости: он по-прежнему оказывается рядом с ногами.
  const {y,z,phase}=releasePose
  const x=-releasePose.x,turn=-releasePose.turn
  const depth=y*Math.sin(pitch)+z*Math.cos(pitch)
  const light={yard:p.liftProgress===0,x:p.x+x*forward+depth*side,y:p.y+1.7+y*Math.cos(pitch)-z*Math.sin(pitch),
    z:p.z-x*side+depth*forward,vx:-side*run,vy:speed*Math.sin(angle),vz:-forward*run,
    age:0,rest:false,yaw:yaw+turn,roll:pitch+phase,spin:smooth(.61,.84,power)}
  if(!light.yard && -p.z<=landingEnd && -light.z<=landingEnd)deflectInHall(light)
  if(collision && -p.z>=landingEnd){
    // Рука выходит перед камерой; у самой стены начало полёта
    // должно быть перед поверхностью, а не с её обратной стороны.
    const eye={x:p.x,y:p.y+1.7,z:p.z}
    const dx=light.x-eye.x,dy=light.y-eye.y,dz=light.z-eye.z
    const hit=collision(eye,dx,dy,dz)
    if(hit){
      const {t,nx,ny,nz,push}=hit
      light.x=eye.x+dx*t+nx*push
      light.y=eye.y+dy*t+ny*push
      light.z=eye.z+dz*t+nz*push
      const impulse=Math.min(0,light.vx*nx+light.vy*ny+light.vz*nz)*1.34
      light.vx-=impulse*nx
      light.vy-=impulse*ny
      light.vz-=impulse*nz
    }
  }
  return light
}

// За створками нет невидимых стен. Внутри оставляем место для вращения
// светоча и учитываем, что кисть у самой обшивки может выйти за её край.
function deflectInHall(l:Light){
  const half=lift.width/2-.32, rear=-lift.entry-.43, ceiling=lift.bottom+3.26
  if(Math.abs(l.x)>half){
    const sign=Math.sign(l.x)
    l.x=sign*half
    if(l.vx*sign>0)l.vx*=-.19
  }
  if(l.z>rear){
    l.z=rear
    if(l.vz>0)l.vz*=-.19
  }
  if(l.y>ceiling){
    l.y=ceiling
    if(l.vy>0)l.vy*=-.19
  }
}

function ignite(g:DarkGear,shadow:ShadeState,x:number,y:number,z:number){
  shadow.burn=g.burn={x,y,z,age:0}
  shadow.activation=1
  shadow.air=shadow.impulse=0
  g.hitShade=shadow
  g.hit=true
}

// Светоч на настиле под облаком поджигает его снизу. Огонь, падающий
// в бездну за краем или под настилом, не считается попаданием.
function igniteFromDeck(g:DarkGear,light:Light){
  if(!g.shades.some(a=>freshShade(a)&&Math.abs(light.z-a.z)<a.radius))return
  const road=routeAt(-light.z,1)
  if(Math.abs(light.x-road.x)>road.width*.5 || Math.abs(light.y-road.y-.035)>.075)return
  for(const a of g.shades)if(freshShade(a)&&Math.hypot(light.x-a.x,light.z-a.z)<a.radius)
    ignite(g,a,light.x-a.x,light.y-a.y,light.z-a.z)
}

// Проверяем весь отрезок, чтобы быстрый бросок не проскочил облако на слабом ПК.
function pierce(g:DarkGear,l:Light,dx:number,dy:number,dz:number){
  const d2=Math.max(1e-8,dx*dx+dy*dy+dz*dz)
  for(const a of g.shades){
    if(!freshShade(a)||Math.abs(l.z-a.z)>a.radius+Math.abs(dz))continue
    const x=l.x-a.x,y=l.y-a.y,z=l.z-a.z
    const u=clamp(-(x*dx+y*dy+z*dz)/d2)
    if(Math.hypot(x+dx*u,y+dy*u,z+dz*u)<a.radius)ignite(g,a,x+dx*u,y+dy*u,z+dz*u)
  }
}

function travelInShaft(g:DarkGear,l:Light,h:number,collision:FlareCollision){
  // Не теряем остаток шага после касания: возможны стена и ступень за один кадр.
  for(let i=0;i<3 && h>1e-6 && !l.rest;i++){
    const dx=l.vx*h,dy=h*(l.vy-4.9*h),dz=l.vz*h
    const hit=collision(l,dx,dy,dz)
    const t=hit?.t ?? 1
    pierce(g,l,dx*t,dy*t,dz*t)
    l.x+=dx*t
    l.y+=dy*t
    l.z+=dz*t
    l.vy-=9.8*h*t
    if(l.spin)l.roll-=h*t*l.spin*(15.9+Math.hypot(l.vx,l.vz)*.24)
    if(!hit)return
    const {nx,ny,nz,push}=hit
    l.x+=nx*push
    l.y+=ny*push
    l.z+=nz*push
    const normalSpeed=l.vx*nx+l.vy*ny+l.vz*nz
    const tx=l.vx-normalSpeed*nx,ty=l.vy-normalSpeed*ny,tz=l.vz-normalSpeed*nz
    const support=ny>.62
    const tangent=support ? .57 : .88
    const rebound=normalSpeed<0 && (!support || normalSpeed<-2.7)
      ? -normalSpeed*(support ? .24 : .34) : 0
    if(normalSpeed<-1.35)g.landed=l
    if(support){
      igniteFromDeck(g,l)
      if(rebound===0 && Math.hypot(tx,ty,tz)<1.07){
        l.rest=true
        l.vx=l.vy=l.vz=0
        l.roll=-Math.PI*.5
        return
      }
    }
    l.vx=tx*tangent+rebound*nx
    l.vy=ty*tangent+rebound*ny
    l.vz=tz*tangent+rebound*nz
    h*=1-t
  }
}

function fly(g:DarkGear,l:Light,dt:number,collision?:FlareCollision){
  l.age+=dt
  const n=Math.max(1,Math.ceil(dt*90)), h=dt/n
  for(let i=0;i<n && !l.rest;i++){
    if(!l.yard && collision && -l.z>=landingEnd && -l.z<streamStart){
      travelInShaft(g,l,h,collision)
      continue
    }
    const dx=l.vx*h,dy=h*(l.vy-4.9*h),dz=l.vz*h
    pierce(g,l,dx,dy,dz)
    const previous=l.y
    const inside=!l.yard && -l.z<=landingEnd && -l.z>=lift.entry && Math.abs(l.x)<=lift.width/2
      && previous>=lift.bottom-.02 && previous<lift.bottom+3.62
    l.x+=dx
    l.y+=dy
    l.z+=dz
    l.vy-=9.8*h
    if(inside && -l.z<=landingEnd)deflectInHall(l)
    // Слабый бросок сохраняет позу кисти до касания, кувырок — только с размаха.
    if(l.spin)l.roll-=h*l.spin*(15.9+Math.hypot(l.vx,l.vz)*.24)
    const floor=routeAt(-l.z,1)
    if(!l.yard && (-l.z<lift.entry || Math.abs(l.x-floor.x)>floor.width*.5))continue
    const overTable=Math.abs(-l.z-kitTable.s)<kitTable.depth*.5 && l.x>kitTable.left && l.x<kitTable.right
    const surface=l.yard ? broomGround(l.x,l.z) : overTable && previous>=lift.bottom+kitTable.height ? lift.bottom+kitTable.height : floor.y
    if(surface===null)continue
    if(previous>=surface-.02 && l.y<surface+.035){
      l.y=surface+.035
      if(!l.spin)l.roll=-Math.PI*.5
      if(l.vy < -4.3){
        l.vy*=-.19
        l.vx*=.29
        l.vz*=.29
      }else{
        l.rest=true
        l.roll=-Math.PI*.5
        l.yaw+=l.spin*.34*Math.sin(l.age*12)
      }
      g.landed=l
      igniteFromDeck(g,l)
    }
  }
}

function nearby(g:DarkGear,p:Traveller,aim?:InteractionAim,collision?:FlareCollision){
  return g.lights.findIndex(l=>{
    if(!l.rest || Math.hypot(p.x-l.x,p.z-l.z,p.y-l.y)>=1.9)return false
    if(!aim)return true
    if(!facesInteractionPoint(p,aim,l.x,l.y+.08,l.z,.43))return false
    if(!collision || -p.z<landingEnd)return true
    const eye={x:p.x,y:p.y+1.7,z:p.z}
    const hit=collision(eye,l.x-eye.x,l.y+.08-eye.y,l.z-eye.z)
    return !hit || hit.t>=.95
  })
}

function hint(g:DarkGear,p:Traveller,inBagRange:boolean,pickup:boolean){
  if(g.showBagHint || (!g.equipped && g.nearBag)){
    if(g.nearBag)return 'E · Взять светочи'
    if(inBagRange)return ''
    return -p.z>flareBag.s ? 'Сумка со светочами позади' : 'Справа на столе · сумка со светочами'
  }
  if(!g.equipped || g.stowed || g.charge || g.swing || g.drawDelay || g.igniting)return ''
  if(pickup)return 'E · Подобрать светоч'
  if(!g.lit)return ''
  if(!g.hasBlower && g.shades.some(a=>freshShade(a)&&p.z-a.z>3&&p.z-a.z<20))return 'ПКМ · Бросьте светоч сквозь тень'
  return ''
}

function hand(g:DarkGear,dt:number,p:Traveller,input:Action,fell:boolean,collision?:FlareCollision){
  if(fell || input.cancel){
    g.charge=g.swing=0
    if(g.igniting)return
  }
  if(g.swing){
    g.swing=Math.max(0,g.swing-dt)
    if(!g.swing){
      if(g.lights.length>=maxLights)g.lights.shift()
      g.lights.push(cast(p,{yaw:g.releaseYaw,pitch:g.releasePitch},g.power,collision))
      g.hasFlare=g.lit=g.igniting=false
      g.drawDelay=drawTime
      g.charge=0
    }
    return
  }
  g.drawDelay=Math.max(0,g.drawDelay-dt)
  if(!g.hasFlare && g.remaining && !g.drawDelay){
    g.hasFlare=true
    g.recovered=g.lit=g.igniting=false
    g.sinceLight=g.heldAge=0
  }
  if(!g.hasFlare)return
  g.heldAge=Math.min(1,g.heldAge+dt)
  if(!g.lit && !g.igniting && input.ignite && !fell && !input.cancel){
    g.igniting=true
    g.sinceLight=0
  }
  if(g.igniting){
    const prev=g.sinceLight
    g.sinceLight+=dt
    g.struck=prev<strikeAt && g.sinceLight>=strikeAt
    if(g.sinceLight>=igniteAt){
      g.lit=g.ignited=true
      g.igniting=false
    }
    // Consume this frame as ignition even if another input edge just arrived.
    return
  }
  if(!g.lit || fell || input.cancel)return
  g.sinceLight+=dt
  if(input.release){
    g.swing=swingTime
    g.power=g.charge
    g.releaseYaw=input.yaw ?? 0
    g.releasePitch=input.pitch ?? 0
  }else if(input.holding)g.charge=clamp(g.charge+dt/holdSeconds)
}

function advanceFlares(g:DarkGear,dt:number,collision?:FlareCollision){
  for(let i=g.lights.length-1;i>=0;i--){
    const light=g.lights[i]
    if(light.rest){light.age+=dt;igniteFromDeck(g,light)}
    else fly(g,light,dt,collision)
    if(light.age>=flareLifetime || light.y<(-light.z>=streamStart ? -86 : lift.bottom-26))g.lights.splice(i,1)
  }
}

// Возвращает true ровно один раз за захват: пора сбросить игрока вместе со снаряжением.
export function stepDarkGear(g:DarkGear,dt:number,p:Traveller,input:Action,fell=false,collision?:FlareCollision,reachBonus=0,air?:BlowerJet|null,hasBlower=false){
  const s=-p.z
  if(fell && p.liftProgress===1 && s<streamStart)resetDarkGear(g)
  g.hit=g.struck=g.ignited=false
  g.hitShade=g.dispersedShade=null
  g.hasBlower=hasBlower
  g.landed=null
  g.active=p.liftProgress===1 && s>=lift.entry && s<streamStart
  if(!canLook(s) || !g.active)g.lookAge=-1
  if(g.lookAge>=0){
    g.lookAge+=dt
    if(g.lookAge<lookSeconds)return false
    g.lookAge=-1
  }
  if(!g.active){
    g.engulf=0
    g.showBagHint=g.nearBag=false
    advanceFlares(g,dt,collision)
    if(g.equipped && !g.stowed)hand(g,dt,p,input,fell)
    g.engulfShade=null
    g.prompt=''
    return false
  }
  if(!g.engulf || g.engulf<engulfAt){
    for(const a of g.shades)if(stepShade(a,p,dt,air,collision))g.dispersedShade=a
    advanceFlares(g,dt,collision)
  }
  if(g.engulf && (g.engulfShade ? !freshShade(g.engulfShade) : g.hit)){g.engulf=0;g.engulfShade=null}
  if(g.engulf){
    const t=g.engulf+dt
    const restart=g.engulf<engulfAt && t>=engulfAt
    if(restart){
      resetDarkGear(g)
      g.active=true;g.hasBlower=hasBlower
    }
    g.engulf=t>=recoverAt ? 0 : t
    if(!g.engulf)g.engulfShade=null
    return restart
  }
  const aim=input.yaw===undefined?undefined:{yaw:input.yaw,pitch:input.pitch??0}
  const inBagRange=Math.abs(p.x)<lift.width*.47 && Math.hypot(s-flareBag.s,p.x-flareBag.x)<3.42+reachBonus && Math.abs(p.y-lift.bottom)<1.9
  g.nearBag=inBagRange && (!aim || facesInteractionPoint(p,aim,flareBag.x,lift.bottom+flareBag.height+.15,-flareBag.s))
  g.showBagHint=!g.equipped && !hasBlower && s>=lift.exit && s<bagHintEnd

  // Брошенный огонь проверяется первым: попадание в последний кадр спасает.
  const contact=g.shades.find(a=>{
    if(!freshShade(a)||Math.abs(p.z-a.z)>=a.radius)return false
    const scale=shadeCoreScale(a.air),center=a.y+shadeBase*(1-scale)
    return Math.hypot(p.x-a.x,p.y+1.7-center,p.z-a.z)<a.radius*scale
  })
  if(contact){
    g.engulfShade=contact
    g.engulf=Math.max(dt,Number.EPSILON)
    g.charge=g.swing=0
    g.prompt=''
    return false
  }
  const canTake=!g.swing && !g.charge && !g.drawDelay && !g.igniting
  const inspect=canLook(s) && canTake && p.grounded!==false && !fell && !p.broom?.charge
  if(inspect && input.take){
    g.lookAge=0;g.lookYaw=input.yaw??0;g.lookPitch=input.pitch??0
    g.prompt=''
    return false
  }
  let pickup=canTake && !g.stowed ? nearby(g,p,aim,collision) : -1
  if(input.take && !fell && canTake){
    if(pickup>=0){
      g.lights.splice(pickup,1)
      pickup=-1
      if(!g.lit){
        // Поднятый с пола светоч уже горит.
        g.hasFlare=g.lit=g.recovered=true
        g.igniting=false
        g.sinceLight=g.heldAge=0
      }
    }else if(g.nearBag && !g.equipped){
      g.remaining=Infinity
      g.equipped=true
      if(p.broom)selectEquipment(p.broom,g,'flare')
      g.showBagHint=false
    }
  }
  if(g.equipped){
    g.sincePickup+=dt
    if(!g.stowed)hand(g,dt,p,input,fell,collision)
  }
  g.prompt=inspect ? lookPrompt : hint(g,p,inBagRange,pickup>=0)
  return false
}
