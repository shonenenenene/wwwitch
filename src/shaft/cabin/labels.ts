import { sheetGeometry, type Sheet } from './prints.ts'
import { electronicsSheets, drawElectronics } from './electronics.ts'
import { pantrySheets, drawPantry } from './pantry.ts'
import { furniture } from '../home.ts'
import type { XYZ } from '../batch.ts'

// В метрах от центра обеденного стола. Геометрия GLB и этикетки используют один расклад.
const [x,z]=furniture.dining
export const tableY=.847
export const tea={x:x+.068,z:z-.199,w:.154,d:.071,h:.089,yaw:-.17}
export const coffee={x:x+.238,z:z-.151,r:.051,h:.125,yaw:-.32}
export const sachet={x:x-.084,z:z+.013,w:.066,d:.079,h:.004,yaw:.34}

const width=1024, height=512

// Все надписи на предметах сделаны без отдельных материалов и загрузок.
export function labelGeometry(){
  const sheets:Sheet[]=[]
  const carton=[5,53,252,195]
  for(const p of [tea,sachet]){
    const c=Math.cos(p.yaw), s=Math.sin(p.yaw)
    const at=(u:number,v:number,h:number):XYZ=>[p.x+u*c+v*s,tableY+h,p.z-u*s+v*c]
    const b=p.w/2-.002, d=p.d/2-.002
    if(p===tea){
      const f=p.d/2+.0016
      sheets.push({rect:carton,corners:[at(-b,f,.002),at(b,f,.002),at(b,f,p.h-.002),at(-b,f,p.h-.002)]})
    }
    const h=p.h+.0012
    sheets.push({rect:p===tea ? [5,61,252,172] : [43,53,214,195],
      corners:[at(-b,d,h),at(b,d,h),at(b,-d,h),at(-b,-d,h)]})
  }
  // Передняя половина цилиндра: буквы огибают банку, а не висят на касательной плоскости.
  const point=(i:number,h:number):XYZ=>{
    const angle=coffee.yaw+(i-6)*Math.PI/12
    return [coffee.x+(coffee.r+.001)*Math.sin(angle),tableY+h,coffee.z+(coffee.r+.001)*Math.cos(angle)]
  }
  for(let i=0;i<12;i++){
    const u=266+20*i
    sheets.push({rect:[u,57,u+20,215],corners:[point(i,.006),point(i+1,.006),point(i+1,.11),point(i,.11)]})
  }
  electronicsSheets(sheets)
  pantrySheets(sheets,tableY)
  return sheetGeometry(sheets,width,height)
}

// Нарисованные для игры упаковки: Greenfield Earl Grey Fantasy 25 × 2 г и
// Nescafé Classic в жестяной банке 100 г. Рисуем только при создании комнаты.
export function labelCanvas(){
  const canvas=document.createElement('canvas')
  canvas.width=width
  canvas.height=height
  const ctx=canvas.getContext('2d')!
  ctx.textAlign='center'
  const oval=(x:number,y:number,rx:number,ry:number,color:string,angle=0)=>{
    ctx.fillStyle=color
    ctx.beginPath()
    ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2)
    ctx.fill()
  }
  const gold='#e6c46c', ivory='#fff4d4'
  const green=ctx.createLinearGradient(0,0,256,0)
  green.addColorStop(0,'#083328')
  green.addColorStop(.55,'#126046')
  green.addColorStop(1,'#0c382f')
  ctx.fillStyle=green
  ctx.fillRect(0,48,258,154)
  ctx.strokeStyle=gold
  ctx.lineWidth=1.5
  ctx.strokeRect(10,58,237,132)
  // Овал на пачке: силуэт и отражение кроны над водой.
  oval(128,91,59,27,gold)
  oval(128,91,57,25,'#b3c5a6')
  ctx.save()
  ctx.clip()
  ctx.fillStyle='#688880'
  ctx.fillRect(68,96,120,23)
  for(const [x,y,r] of [[85,88,16],[162,85,12],[176,87,15],[112,77,13],[104,82,12]]){
    oval(x,y,r,r*.75,'#344e37')
    oval(x,101,r,r*.28,'#485c41')
  }
  ctx.fillStyle='#323c2c'
  ctx.fillRect(109,79,4,19)
  ctx.fillRect(70,95,120,3)
  ctx.fillStyle=ivory
  for(let i=0;i<5;i++)ctx.fillRect(123+i%2*4,100+i*3,26-i*4,1)
  ctx.restore()
  ctx.fillStyle=ivory
  ctx.font='bold 32px Georgia, serif'
  ctx.fillText('Greenfield',128,143,168)
  ctx.fillStyle=gold
  ctx.font='bold 15px Georgia, serif'
  ctx.fillText('EARL GREY FANTASY',128,164,162)
  ctx.font='bold 10px sans-serif'
  ctx.fillText('ЧЁРНЫЙ ЧАЙ    •    25 × 2 г',128,181)

  const red=ctx.createLinearGradient(264,0,511,0)
  red.addColorStop(0,'#801711')
  red.addColorStop(.43,'#e13021')
  red.addColorStop(1,'#711210')
  ctx.fillStyle=red
  ctx.fillRect(262,51,250,169)
  ctx.fillStyle='#361a16'
  ctx.fillRect(262,116,250,23)
  ctx.fillStyle='#fff9ed'
  ctx.font='900 33px Arial, sans-serif'
  ctx.fillText('NESCAFÉ',386,109,153)
  ctx.font='bold 18px Arial, sans-serif'
  ctx.fillText('C L A S S I C',386,134)
  // Красная чашка, светлый ободок и бобы у дна.
  oval(433,174,19,15,'#ff8360')
  oval(433,174,13,10,'#7c1d16')
  oval(386,178,42,29,'#9b130c')
  ctx.fillStyle='#ed3921'
  ctx.fillRect(344,164,84,17)
  oval(386,164,43,13,ivory)
  oval(386,164,40,11,'#bd7736')
  oval(387,166,35,8,'#301913')
  ctx.fillStyle=ivory
  ctx.font='bold 12px Arial, sans-serif'
  ctx.fillText('NESCAFÉ',386,193)
  for(const [x,y,t] of [[328,193,.8],[344,201,-.32],[434,202,.3],[447,192,-.65]]){
    oval(x,y,11,6,'#442014',t)
    oval(x,y,8,1,'#b6703a',t)
  }
  ctx.fillStyle=ivory
  ctx.font='bold 11px sans-serif'
  ctx.fillText('100 г',475,205)
  drawPantry(ctx)
  drawElectronics(ctx)
  return canvas
}
