import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three'
import { shelfClock } from '../home.ts'

export function clockDigits(now:Date) {
  return [now.getHours(),now.getMinutes(),now.getSeconds()]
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

  let last=-1
  function update() {
    const now=Date.now(), second=Math.floor(now/1000)
    if(second===last)return
    last=second
    ctx.fillStyle='#07160f'
    ctx.fillRect(0,0,panel.width,panel.height)
    ctx.save()
    ctx.translate(23,24)
    ctx.shadowColor='#36ff73'
    ctx.shadowBlur=8
    for(const char of clockDigits(new Date(now))){
      if(char===':'){
        ctx.fillStyle='#79ff99'
        for(const y of [20,53])ctx.fillRect(-1,y,7,7)
        ctx.translate(23,0)
        continue
      }
      ctx.beginPath()
      for(const [i,[a,b,c,d]] of strokes.entries()) {
        if(!(digits[Number(char)] & (1<<i)))continue
        ctx.moveTo(a,b)
        ctx.lineTo(c,d)
      }
      ctx.lineWidth=6
      ctx.strokeStyle='#7dff9f'
      ctx.stroke()
      ctx.translate(51,0)
    }
    ctx.restore()
    map.needsUpdate=true
  }
  update()
  return {mesh,update}
}
