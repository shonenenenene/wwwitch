import type { Sheet } from './prints.ts'
import type { XYZ } from '../batch.ts'
import { furniture } from '../home.ts'

const [x,z]=furniture.dining
export const snacks=[
  {x:x-.105,z:z+.178,yaw:-.31,w:.183,d:.074,h:.034,open:true,tint:0xe6a328,rect:[521,10,779,124]},
  {x:x+.136,z:z+.225,yaw:.13,w:.132,d:.04,h:.028,open:false,tint:0x552d22,rect:[521,147,779,223]},
]
export const soap={x:1.02,z:1.247,y:.943}

export function pantrySheets(sheets:Sheet[],tableY:number){
  for(const p of snacks){
    const c=Math.cos(p.yaw), s=Math.sin(p.yaw), w=p.w/2-.006,d=p.d/2-.006
    const at=(u:number,v:number,h:number):XYZ=>[p.x+u*c+v*s,tableY+h,p.z-u*s+v*c]
    const t=p.h+.0012
    sheets.push({rect:p.rect,corners:[at(-w,d,t),at(w,d,t),at(w,-d,t),at(-w,-d,t)]})
    const f=p.d/2+.0013
    sheets.push({rect:p.rect,corners:[at(-w,f,.006),at(w,f,.006),at(w,f,t-.007),at(-w,f,t-.007)]})
  }
  const {x,y,z}=soap
  const p=z-.0355
  sheets.push({rect:[804,13,967,208],corners:[
    [x+.032,y+.012,p],[x-.032,y+.012,p],[x-.032,y+.09,p],[x+.032,y+.09,p],
  ]})
}

export function drawPantry(ctx:CanvasRenderingContext2D){
  ctx.save()
  const oval=(x:number,y:number,rx:number,ry:number,shade:string,angle=0)=>{
    ctx.fillStyle=shade
    ctx.beginPath()
    ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2)
    ctx.fill()
  }
  const box=(x:number,y:number,w:number,h:number,colour:string,r=0)=>{
    ctx.fillStyle=colour
    ctx.beginPath()
    ctx.roundRect(x,y,w,h,r)
    ctx.fill()
  }
  const text=(s:string,x:number,y:number,size:number,width:number,colour:string,face='Arial')=>{
    ctx.font='900 '+size+'px '+face
    ctx.fillStyle=colour
    ctx.fillText(s,x,y,width)
  }
  ctx.textAlign='center'
  // TUC Original: синяя плашка и солёный крекер на жёлтой плёнке.
  box(516,4,270,126,'#ffc626')
  ctx.save()
  ctx.translate(618,57)
  ctx.rotate(-.08)
  box(-82,-39,164,81,'#efe6bc',16)
  box(-78,-35,156,73,'#193d85',13)
  text('TUC',0,25,70,139,'#fff8df')
  ctx.restore()
  text('ORIGINAL',618,115,16,130,'#233c73')
  ctx.save()
  ctx.translate(736,65)
  ctx.rotate(.35)
  box(-32,-42,66,88,'#a85b1f',13)
  box(-33,-45,64,86,'#e99b2b',12)
  box(-29,-41,56,78,'#f9c963',10)
  for(let i=0;i<4;i++)for(let j=0;j<5;j++)oval(-20+i*13,-31+j*14,2.4,2.7,'#a35b22')
  ctx.restore()
  // Складки металлизированной плёнки у открытого края.
  for(let j=0;j<6;j++){
    ctx.fillStyle=j%2?'#fffbd14f':'#9e620941'
    ctx.beginPath()
    ctx.moveTo(779,13+j*18)
    ctx.lineTo(734-(j%3)*21,62+j*5)
    ctx.lineTo(779,20+j*18)
    ctx.fill()
  }
  // Белая этикетка в красной рамке обёрнута вокруг шоколадного батончика.
  box(516,140,270,90,'#4a241b')
  ctx.save()
  ctx.translate(650,185)
  ctx.transform(1,-.025,-.13,1,0,0)
  box(-110,-31,220,62,'#ce2b21',4)
  box(-105,-26,210,52,'#fff4d8',2)
  text('SNICKERS',0,18,48,202,'#202e65')
  ctx.restore()

  // Российский флакон «Бархатные ручки. Интенсивное питание», розовая волна и масло ши.
  box(797,7,177,208,'#f0d7c6')
  box(802,11,166,200,'#fff4e3')
  oval(886,59,76,45,'#bd8e56')
  oval(886,59,72,41,'#fff9e8')
  text('Бархатные',886,55,26,132,'#7e492c','Georgia')
  text('ручки',886,79,28,107,'#7e492c','Georgia')
  box(803,107,165,44,'#cf5270')
  text('ИНТЕНСИВНОЕ',886,125,16,141,'#fff5de')
  text('ПИТАНИЕ',886,143,17,116,'#fff5de')
  oval(844,172,26,9,'#929455',-.45)
  oval(863,179,15,12,'#8a5432')
  oval(867,177,11,9,'#ebc48b')
  text('КРЕМ-МЫЛО',920,171,13,76,'#96544a')
  text('МАСЛО ШИ',920,186,12,76,'#a46b43')
  ctx.restore()
}
