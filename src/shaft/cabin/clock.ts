import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three'
import { shelfClock } from '../home.ts'

export function clockDigits(now:Date) {
  return [now.getHours(),now.getMinutes()]
    .map(n=>String(n).padStart(2,'0')).join(':')
}

// Сегменты по часовой стрелке, средняя перемычка последняя.
const strokes=[
  [5,0,35,0],[40,5,40,35],[40,45,40,75],[35,80,5,80],
  [0,75,0,45],[0,35,0,5],[5,40,35,40],
]
const digits=[0x3f,0x06,0x5b,0x4f,0x66,0x6d,0x7d,0x07,0x7f,0x6f]

export function cabinClock() {
  const panel=document.createElement('canvas')
  panel.width=384
  panel.height=128
  const ctx=panel.getContext('2d')!
  const map=new CanvasTexture(panel)
  map.colorSpace=SRGBColorSpace
  const mesh=new Mesh(new PlaneGeometry(.233,.087),new MeshBasicMaterial({map,toneMapped:false}))
  const {x,y,z,offset,yaw}=shelfClock
  mesh.position.set(x-offset*Math.sin(yaw),y,z-offset*Math.cos(yaw))
  mesh.rotation.y=Math.PI+yaw

  let displayed=''
  function update(time=0,reduced=false,now=new Date()) {
    // Короткое проседание подсветки и лёгкая дрожь старого блока питания.
    // Яркость меняется без загрузки текстуры, цифры обновляются раз в минуту.
    const blink=Math.max(0,Math.cos(time*4.1))**8
    mesh.material.color.setScalar(reduced ? 1 :
      .965+.023*Math.sin(time*8.2)+.011*Math.sin(time*13.7+.3)-.28*blink)
    const value=clockDigits(now)
    if(value===displayed)return
    displayed=value
    ctx.fillStyle='#07160f'
    ctx.fillRect(0,0,panel.width,panel.height)

    const digitCell=64, colonCell=28
    let x=(panel.width-4*digitCell-colonCell)/2
    for(const char of value){
      if(char===':'){
        ctx.save()
        ctx.shadowColor='#44ff83'
        ctx.shadowBlur=12
        ctx.fillStyle='#79ff99'
        for(const y of [44,77])ctx.fillRect(x+(colonCell-7)/2,y,7,7)
        ctx.restore()
        x+=colonCell
        continue
      }
      ctx.save()
      ctx.translate(x+(digitCell-50)/2,24)
      ctx.scale(1.25,1)
      ctx.shadowColor='#36ff73'
      ctx.shadowBlur=20
      ctx.beginPath()
      for(const [i,[a,b,c,d]] of strokes.entries()) {
        if(!(digits[Number(char)] & (1<<i)))continue
        ctx.moveTo(a,b)
        ctx.lineTo(c,d)
      }
      ctx.lineWidth=9
      ctx.strokeStyle='#36c55d'
      ctx.stroke()
      ctx.shadowBlur=7
      ctx.lineWidth=6
      ctx.strokeStyle='#a5ffbe'
      ctx.stroke()
      ctx.restore()
      x+=digitCell
    }
    map.needsUpdate=true
  }
  update()
  return {mesh,update}
}
