import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, type Group } from 'three'
import type { Batch } from '../batch.ts'
import { lift } from '../route.ts'

const z=-lift.exit+.396, y=2.912
const steel=0x505c57, rubber=0x171f20, edge=0x948f79

export function meterReading(descent:number){
  return Math.round(lift.bottom*descent) || 0
}

// Не на створке: шкала остаётся перед глазами и после открытия двери.
// Рама и подвесы попадают в общий буфер кабины.
export function consoleFrame(deck:Batch){
  deck.box(0,y,z-.066,1.75,.79,.157,rubber)
  deck.box(0,y,z+.016,1.712,.741,.024,steel)
  deck.box(0,y,z+.036,1.60,.635,.027,rubber)
  deck.box(0,y+.376,z+.03,1.805,.038,.168,edge)
  for(const d of [-1,1]){
    deck.box(d*.70,3.396,z-.052,.107,.345,.115,steel)
    deck.box(d*.70,3.339,z,.168,.117,.05,edge)
    for(const dy of [-.31,.31]){
      deck.box(d*.828,y+dy,z+.037,.036,.036,.021,edge)
      deck.box(d*.828,y+dy,z+.049,.024,.009,.005,rubber)
    }
  }
}

export function mountLiftConsole(car:Group){
  if (typeof document==='undefined') return
  const screen=document.createElement('canvas')
  screen.width=448
  screen.height=168
  const p=screen.getContext('2d')!
  const map=new CanvasTexture(screen)
  map.colorSpace=SRGBColorSpace
  const panel=new Mesh(new PlaneGeometry(1.558,.595),new MeshBasicMaterial({map,toneMapped:false}))
  panel.name='LiftDepth'
  panel.position.set(0,y,z+.054)
  car.add(panel)

  let previous=NaN
  // Только 32 обновления текстуры за весь спуск. Цифры не зависят
  // от FPS, тряски камеры и перемотки экскурсии.
  return (descent:number,s:number)=>{
    panel.visible=s>=lift.portal-4 && s<lift.exit
    if(!panel.visible)return
    const meters=meterReading(descent)
    if(previous===meters)return
    previous=meters
    const amber='#ffbe54', dim='#b68952', dark='#141812'
    p.fillStyle=dark
    p.fillRect(0,0,448,168)
    p.fillStyle=dim
    p.fillRect(207,16,2,134)
    p.font='bold 20px sans-serif'
    p.textAlign='center'
    p.fillText('ОТМЕТКА',102,33)
    p.fillStyle=amber
    p.shadowColor='#f79621'
    p.shadowBlur=7
    p.font='bold 84px monospace'
    p.fillText(meters ? '−'+Math.abs(meters) : '0',87,117,143)
    p.font='bold 34px sans-serif'
    p.fillText('м',177,117)
    p.shadowBlur=0
    const filled=Math.round(15*meters/lift.bottom)
    for(let i=0;i<16;i++){
      p.fillStyle=i<=filled?amber:'#4e4431'
      p.fillRect(17+i*11,136,7,9)
    }
    for(const i of [0,1]){
      const selected=i===Number(meters<0), top=15+i*74
      p.fillStyle=selected?amber:'#392f21'
      p.fillRect(222,top,211,62)
      p.fillStyle=selected?dark:dim
      p.font='bold 29px monospace'
      p.fillText(i?'−01':'00',259,top+41)
      p.font='bold 23px sans-serif'
      p.fillText(i?'ШАХТА':'ПЛАТФОРМА',359,top+40,133)
    }
    p.fillStyle='rgba(0,0,0,.13)'
    for(let i=0;i<168;i+=4)p.fillRect(0,i,448,1)
    map.needsUpdate=true
  }
}
