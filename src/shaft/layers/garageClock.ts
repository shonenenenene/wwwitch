import type { Texture } from 'three'

const tau=Math.PI*2
export const garageClockRegion=[5,517,251,763] as const
const pale='#ead9ad'

function disc(c:CanvasRenderingContext2D,r:number,colour:string) {
  c.beginPath()
  c.arc(0,0,r,0,tau)
  c.fillStyle=colour
  c.fill()
}

function hand(c:CanvasRenderingContext2D,angle:number,length:number,width:number) {
  c.save()
  c.rotate(angle)
  c.beginPath()
  c.moveTo(-width*.8,13)
  c.lineTo(-width*.55,-length+12)
  c.lineTo(0,-length)
  c.lineTo(width*.55,-length+12)
  c.lineTo(width*.8,13)
  c.closePath()
  c.lineJoin='round'
  c.lineWidth=2.2
  c.strokeStyle='#352820'
  c.stroke()
  c.fillStyle='#ddbc77'
  c.fill()
  // На латунном ребре виден блик, даже поверх светлой части портрета.
  c.beginPath()
  c.moveTo(0,-length+11)
  c.lineTo(0,-8)
  c.strokeStyle='#fff0b7'
  c.lineWidth=1.6
  c.stroke()
  c.restore()
}

// Арки Людвигскирхе остаются за латунными стрелками.
export function paintGarageClock(c:CanvasRenderingContext2D,portrait:HTMLImageElement|null,minute:number) {
  c.save()
  c.beginPath()
  c.rect(0,512,256,256)
  c.clip()
  c.translate(128,640)
  c.fillStyle='#252621'
  c.fillRect(-128,-128,256,256)
  disc(c,120,'#ae8249')
  disc(c,117,'#221f1c')
  disc(c,92,pale)
  c.save()
  c.beginPath()
  c.arc(0,0,88,0,tau)
  c.clip()
  if(portrait){
    c.filter='saturate(.76) contrast(.9)'
    c.drawImage(portrait,106,0,535,535,-88,-88,176,176)
    c.fillStyle='#95653828'
    c.fillRect(-88,-88,176,176)
  }
  c.restore()
  c.textAlign='center'
  c.textBaseline='alphabetic'
  c.font='900 17px Arial, sans-serif'
  for(let i=0;i<60;i++){
    const a=i*tau/60
    c.save()
    c.rotate(a)
    c.fillStyle=pale
    c.fillRect(-1,-115,2,i%5 ? 3 : 6)
    c.restore()
    if(i%5===0){
      c.fillStyle='#fff6dc'
      c.fillText(String(i/5||12),102*Math.sin(a),6-102*Math.cos(a),22)
    }
  }
  hand(c,minute%720*tau/720,65,6)
  hand(c,minute%60*tau/60,102,4.2)
  c.restore()
}

export const localMinute=(date:Date)=>date.getHours()*60+date.getMinutes()

export function garageClock(texture:Texture|null,portrait:HTMLImageElement|null) {
  const page=texture?.image as HTMLCanvasElement|undefined
  const c=page?.getContext('2d')
  let shown=-1
  return (now:Date)=>{
    const minute=localMinute(now)
    if(!texture || !c || minute===shown)return
    shown=minute
    paintGarageClock(c,portrait,minute)
    texture.needsUpdate=true
  }
}
