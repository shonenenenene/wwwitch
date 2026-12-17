import type { Texture } from 'three'
import { recordNumber, type VinylRecord } from '../vinyl.ts'
import { randomSequence } from '../random.ts'
import { paintHelpingHand } from './helpingHandPrint.ts'

// Круг в атласе гаража для матов и этикеток проигрывателя, не для подвижных конвертов.
export const recordRegions = { vinyl:[696,136,1016,456] } as const

type Page = CanvasRenderingContext2D
const coal='#192022', ivory='#f3e5bf'
function circle(c:Page,r:number,colour:string) {
  c.beginPath()
  c.arc(0,0,r,0,Math.PI*2)
  c.fillStyle=colour
  c.fill()
}

function photograph(c:Page,photo:HTMLImageElement,d:number) {
  const w=photo.naturalWidth,h=photo.naturalHeight,side=Math.min(w,h)
  c.save()
  // В мастерской тёплая лампа и зелёный туман. Оставляем читаемыми тёмные полутона.
  c.filter='brightness(132%) saturate(115%)'
  c.drawImage(photo,(w-side)/2,(h-side)/2,side,side,-d/2,-d/2,d,d)
  c.restore()
}

function label(c:Page,record:VinylRecord) {
  const {artist,title,colour,wear,id}=record
  const rand=randomSequence(482+Number(id))
  c.save()
  circle(c,54,ivory)
  circle(c,52,colour)
  c.clip()
  c.textAlign='center'
  c.textBaseline='middle'
  if(wear<2){
    c.fillStyle=coal
    c.fillRect(-54,-39,108,25)
    c.fillStyle=ivory
    c.fillRect(-54,13,108,25)
    c.font='bold 11px monospace'
    c.fillText('33⅓',-29,0)
    c.fillText(record.side??'A',32,0)
  }
  for(const [value,y] of [[artist,-25],[title,25]] as const){
    if(value){
      c.font='bold 14px Arial, sans-serif'
      c.fillStyle=y<0 ? ivory : coal
      c.fillText(value,0,y,80)
    }else{
      // Неровный обрыв бумаги вместо названия, которое уже не прочитать.
      c.fillStyle='#c9b797'
      c.beginPath()
      for(const s of [-1,1])for(let n=-13;n<=13;n++)c.lineTo(n*s*4,y+s*(12+rand()*7)-.32*n*s)
      c.closePath()
      c.fill()
      for(let i=0;i<38;i++){
        c.fillStyle=i%2 ? '#f5e7c356' : '#65482e35'
        c.fillRect(rand()*90-48,y+rand()*25-12,rand()*17,rand()*2)
      }
    }
  }
  // Разные частоты потёртостей и выцветания, но одна и та же фактура при повторном выборе.
  for(let i=0;i<135+wear*240;i++){
    c.fillStyle=i%2 ? '#f9e6bb45' : '#4b392f47'
    c.fillRect(rand()*110-55,rand()*110-55,1+rand()*(2+wear*2),rand()*2)
  }
  circle(c,8,'#412f25')
  circle(c,6,ivory)
  c.restore()
}

const helpingHandSide=(record:VinylRecord)=>record.id==='04' && record.side==='B'

export function paintRecord(c:Page,record:VinylRecord|null,picture:HTMLImageElement|null=null) {
  const [l,t,r,b]=recordRegions.vinyl
  const seed=Number(record?.id ?? 0)
  c.save()
  c.translate((l+r)/2,(t+b)/2)
  c.fillStyle='#0f1213'
  c.fillRect(-164,-164,328,328)
  if(!record){
    // После снятия пластинки виден только рельефный резиновый мат.
    for(let i=154;i>22;i-=15){
      circle(c,i,'#333733')
      circle(c,i-3,'#151817')
    }
    c.restore()
    return
  }
  if(helpingHandSide(record)){
    paintHelpingHand(c,314,recordNumber(record))
    c.restore()
    return
  }
  const image=record.picture && picture
  const rand=randomSequence(947+seed*479)
  circle(c,157,['#202428','#242022','#1e2826','#24242a'][seed%4])
  if(image){
    c.clip()
    photograph(c,image,314)
  }
  // Канавки идут поверх рисунка. Кольцевые промежутки между дорожками темнее.
  c.lineWidth=1
  for(let i=155;i>(image?16:56);i-=3){
    c.strokeStyle=(i+seed*3)%24===2 ? '#050808a1' : image ? '#edfdf61d' : '#ccdfdd35'
    c.beginPath()
    c.arc(0,0,i,0,Math.PI*2)
    c.stroke()
  }
  for(let i=0;i<8+record.wear*14;i++){
    const a=rand()*Math.PI*2,r=62+rand()*82
    c.beginPath()
    c.arc(0,0,r,a,a+.18+rand()*.52)
    c.strokeStyle=i%3 ? '#fceccc27' : '#cbe7e745'
    c.stroke()
  }
  if(image){
    circle(c,9,'#171c1e')
    circle(c,6,'#acb8aa')
  }else label(c,record)
  c.restore()
}

// Краска сходит по следу диска и сгибам картона, особенно у неподписанных находок.
function sleeveWear(c:Page,record:VinylRecord) {
  const {wear,id}=record
  const rand=randomSequence(451+Number(id))
  c.fillStyle=['#ecd8aa08','#e5c99824','#e2c59a47'][wear]
  c.fillRect(-46,-46,92,92)
  for(let i=0;i<32+wear*87;i++){
    const a=rand()*Math.PI*2
    c.beginPath()
    c.arc(0,0,43+(rand()-.5)*(1.2+wear),a,a+.015+rand()*.21)
    c.lineWidth=.1+rand()*.23
    c.strokeStyle=i%4 ? '#f5e5bb49' : '#2b211b39'
    c.stroke()
  }
  for(let side=0;side<4;side++){
    c.rotate(Math.PI/2)
    c.fillStyle='#efe3c382'
    c.fillRect(-46,-46,92,.35)
    for(let i=0;i<28+wear*50;i++){
      const x=rand()*92-46
      // На углах бумага рвётся глубже. Рваный край заходит на изображение.
      const depth=.6+rand()**3*(1+wear*1.6)*(1+Math.abs(x/46)**6)
      c.fillStyle=i%3 ? '#f6e5c774' : '#3a281c49'
      c.fillRect(x,-46+rand()*.5,rand()*(1.4+wear),depth)
    }
    if(wear){
      const fold=2+rand()*wear*7
      c.beginPath()
      c.moveTo(-46,-46+fold)
      c.lineTo(-46+fold*.36,-46+fold*.57)
      c.lineTo(-46+fold*1.2,-46)
      c.strokeStyle='#feebc9ae'
      c.lineWidth=.35
      c.stroke()
    }
  }
}

// Обложка подвижного конверта. Кадрируем только фото, предназначенные для печати без полей.
export function paintSleeve(c:Page,record:VinylRecord,photo:HTMLImageElement|null,size:number) {
  c.save()
  c.scale(size/92,size/92)
  c.translate(46,46)
  c.beginPath()
  c.rect(-46,-46,92,92)
  c.clip()
  c.fillStyle=record.colour
  c.fillRect(-46,-46,92,92)
  if(photo){
    const w=photo.naturalWidth,h=photo.naturalHeight
    if(record.sleeveCropY!==undefined){
      const edge=Math.min(w,h)
      c.save()
      c.filter='saturate('+(100-27*record.wear)+'%)'
      c.drawImage(photo,(w-edge)/2,(h-edge)*record.sleeveCropY,edge,edge,-46,-46,92,92)
      c.restore()
    }else{
      const scale=92/Math.max(w,h)
      const dw=w*scale,dh=h*scale
      // Печатная полоса на широком поле не перекрывает лица и надписи на фото.
      c.fillStyle='#1f2221aa'
      if(dw<92)c.fillRect(-43,-46,1,92)
      if(dh<92)c.fillRect(-46,42,92,1)
      c.save()
      c.filter='saturate('+(100-27*record.wear)+'%)'
      c.drawImage(photo,0,0,w,h,-46+(92-dw)*.63,-46+(92-dh)*.37,dw,dh)
      c.restore()
    }
  }else{
    // Пока фото грузится, через высечку видна этикетка диска.
    c.fillStyle='#d2c19c'
    c.fillRect(-41,-46,87,92)
    c.fillStyle='#7255374a'
    c.fillRect(-39,-45,1,90)
    circle(c,28,'#b39a75')
    circle(c,26,coal)
    c.save()
    c.scale(.418,.418)
    label(c,record)
    c.restore()
  }
  sleeveWear(c,record)
  c.restore()
}

function request(url?:string) {
  if(!url)return null
  const img=new Image()
  img.src=url
  return img
}

const ready=(img:HTMLImageElement|null)=>img?.complete && img.naturalWidth>0 ? img : null

// Без колбэков: запоздалый рисунок предыдущей пластинки не попадёт на мат проигрывателя.
// Атлас обновляется лишь при смене пластинки или готовности JPEG рисунка диска.
export function recordDisplay(texture:Texture|null) {
  const canvas=texture?.image as HTMLCanvasElement|undefined
  const c=canvas?.getContext('2d')
  let selected:VinylRecord|null|undefined
  let disc:HTMLImageElement|null=null,shown:HTMLImageElement|null=null
  return (record:VinylRecord|null)=>{
    if(!texture || !c)return
    const changed=record!==selected
    if(changed){
      selected=record
      disc=request(record?.picture && !helpingHandSide(record) ? record.discArt : undefined)
    }
    const photo=ready(disc)
    if(!changed && photo===shown)return
    shown=photo
    paintRecord(c,record,photo)
    texture.needsUpdate=true
  }
}
