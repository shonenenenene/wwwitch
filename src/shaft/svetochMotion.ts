import type { Object3D } from 'three'
import { drawTime, igniteAt, releasePose, strikeAt, swingTime, type DarkGear } from './darkGear.ts'
import { smooth } from './route.ts'

const mix=(from:number,to:number,t:number)=>from+(to-from)*t

// Координаты камеры. Положительный Z уводит кисть за плечо.
// Поза выпуска общая с баллистикой, в том числе при коротком клике.
export function animateThrow(left:Object3D,cap:Object3D,g:DarkGear,aspect:number,t:number,reduced:boolean){
  const a=Math.min(1,aspect/.91)
  const life=g.sinceLight
  const sway=reduced ? 0 : Math.sin(t*2.7)*.004
  const idleUnlit=g.hasFlare&&!g.lit&&!g.igniting
  const restX=-.254*Math.min(1.7,aspect), restY=.069+.073*(1-a)-sway
  const loose=g.drawDelay>0
  const phase=loose ? 1 : g.swing ? 1-g.swing/swingTime : 0
  const pull=reduced ? 0 : smooth(0,1,g.charge)
  const power=reduced ? 0 : g.power
  const reach=smooth(0,1,phase)
  const arc=reduced ? 0 : Math.sin(Math.PI*phase)
  const elapsed=loose ? drawTime-g.drawDelay : 0
  const through=smooth(0,.15,elapsed)
  const retract=smooth(.08,drawTime,elapsed)

  // Сводим головку и тёрку, на мгновение задерживаем, затем резко
  // разводим кисти. Подобранный горящий светоч пропускает этот жест.
  const align=smooth(0,strikeAt-.055,life)
  const scrape=smooth(strikeAt+.012,igniteAt,life)
  const rise=reduced ? 1 : g.recovered ? smooth(0,.39,life) : smooth(igniteAt+.04,igniteAt+.42,life)
  // A fresh light is visibly held but stays dark. The scrape moves down
  // to the side from that pose instead of starting from off-screen.
  const unlitLift=reduced?1:smooth(0,.29,g.heldAge)
  const unlitX=restX-.048*a,unlitY=mix(-.69,restY-.153,unlitLift)
  const scrapeIn=smooth(0,.14,life)
  const startX=g.recovered ? -.29*a : mix(unlitX,a*(-.37+.08*align-.142*scrape),scrapeIn)
  const startY=g.recovered ? -.72 : mix(unlitY,-.68+(.398-.088*a)*align+.027*scrape,scrapeIn)
  const startTwist=g.recovered ? -1.02 : mix(-.87,-1.33+.31*align-.13*scrape,scrapeIn)
  cap.visible=!reduced && !idleUnlit && !g.recovered && g.hasFlare && life<igniteAt+.16 && !g.swing
  if(cap.visible){
    const approach=1-smooth(.015,strikeAt-.016,life)
    const away=smooth(strikeAt+.012,igniteAt+.16,life)
    cap.scale.setScalar(a)
    cap.position.set(a*(-.145+.38*approach+.42*away),-.282-.35*(approach+away),-.55+.08*away)
    cap.rotation.z=.55-.47*approach-.83*away
  }

  // Сначала локоть отводится в сторону, потом кисть поднимается к уху.
  const dip=Math.sin(Math.PI*pull)
  const x=(idleUnlit ? unlitX : mix(startX,restX,rise))-a*(.113*dip+.063*pull)
  const y=(idleUnlit ? unlitY : mix(startY,restY,rise))-.103*dip+.046*pull
  const z=-.55+.682*pull
  const pitch=mix(-.08,-.19,rise)+.78*pull
  const turn=mix(0,.09,rise)+.53*pull
  const twist=mix(startTwist,-.735,rise)+.59*pull+sway*1.6
  // Дуга проходит над плечом. Пустая кисть уходит вниз по диагонали,
  // и лишь затем тянется за следующим светочем.
  const r=releasePose
  left.scale.setScalar(a)
  left.position.set(
    mix(x,r.x,reach)+a*(-.052*arc*power+(.06+.16*power)*through-.26*retract),
    mix(y,r.y,reach)+(.065+.146*power)*arc-(.12+.12*power)*through-.64*retract,
    mix(z,r.z,reach)-.104*arc*power-.038*through+.24*retract)
  left.rotation.set(
    mix(pitch,r.phase,reach)+.18*arc*power-.42*through+.63*retract,
    mix(turn,r.turn,reach)+.26*retract,
    twist*(1-reach)+.19*arc-.47*through,'YXZ')
  if(g.hasBlower && !reduced && !idleUnlit && !g.recovered && !g.swing && g.hasFlare){
    const swipe=smooth(.03,strikeAt,life)*(1-smooth(igniteAt,igniteAt+.41,life))
    left.position.x-=swipe*(.42+.4*aspect)
    left.position.y-=.36*swipe
    left.position.z+=.13*swipe
    left.rotation.z+=1.07*swipe
  }
}

// При выпуске смещения проходят через ноль. Наклон применяется после
// ввода и не накапливается в прицеле при повторных бросках.
export function throwSway(g:DarkGear){
  const pull=smooth(0,1,g.charge)
  const swing=g.swing ? 1-g.swing/swingTime : 0
  const follow=g.drawDelay ? 1-g.drawDelay/drawTime : 0
  const nod=Math.sin(Math.PI*follow)*(1-follow)*1.6
  const weight=.22+.78*g.power
  return {
    pitch:.012*Math.sin(Math.PI*swing)*weight-.018*nod*weight,
    roll:.016*pull*(1-smooth(0,1,swing))-.011*nod*weight,
  }
}
