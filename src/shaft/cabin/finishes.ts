import { station04 } from '../station04.ts'
import { randomSequence } from '../random.ts'

// Не зависит от набора шрифтов в браузере: «Willkommen!» написано одной нитью.
// Ячейка старого зеркала развёрнута на 90° относительно входящего.
function welcome(ctx:CanvasRenderingContext2D){
  ctx.save()
  ctx.translate(768,768)
  ctx.rotate(Math.PI/2)
  ctx.fillStyle='#252421'
  ctx.fillRect(0,0,256,128)
  ctx.fillStyle='#674a34'
  ctx.fillRect(10,10,236,108)
  for(let i=11;i<118;i+=3){
    ctx.fillStyle='#382e2677'
    ctx.fillRect(10,i,236,1)
  }
  ctx.strokeStyle='#c19b66'
  ctx.lineWidth=2
  ctx.strokeRect(15,15,226,98)
  ctx.strokeRect(19,19,218,90)
  ctx.translate(7,0)
  ctx.scale(.86,1)
  const word=new Path2D(
    'M24 55 C20 47 30 33 37 37 Q40 40 33 81 Q39 80 50 48 Q43 106 64 57 Q72 34 63 39 Q55 44 66 64 '+
    'L73 59 Q60 95 81 72 Q102 43 94 37 C88 35 73 85 86 79 '+
    'C99 73 119 26 107 38 C97 48 86 105 112 67 L126 38 L110 81 '+
    'C118 55 139 53 123 67 L117 69 Q122 88 135 70 '+
    'C143 47 154 66 140 78 Q127 86 134 67 Q136 57 143 63 Q150 71 158 58 '+
    'L151 80 Q170 41 161 76 Q179 41 171 74 Q169 87 185 58 '+
    'L178 80 Q197 41 188 76 Q206 41 198 74 Q198 84 207 72 '+
    'C229 57 211 54 206 71 Q204 91 227 59 L220 80 Q238 43 233 72 Q231 83 240 72 '+
    'M77 47 l-1 2 M261 39 L252 68 M249 78 l-1 2 M61 95 Q145 81 199 92')
  ctx.strokeStyle='#ffe6ac'
  ctx.lineCap='round'
  ctx.lineJoin='round'
  ctx.lineWidth=3.6
  ctx.stroke(word)
  ctx.restore()
}

// Печать в исходных пикселях схемы: берём подложку со строкой сетки ниже.
// Никакой второй плоскости, цветокоррекция и мипы совпадают с остальным щитом.
function planTitle(ctx:CanvasRenderingContext2D,image:HTMLImageElement){
  ctx.save()
  ctx.drawImage(image,324,24,120,10,324,15,120,10)
  ctx.font='bold 8px monospace'
  ctx.textAlign='center'
  ctx.letterSpacing='1px'
  ctx.fillStyle='#354237e0'
  ctx.fillText('УЧАСТОК '+station04+' «ЧИСТЫЙ»',384,23,114)
  ctx.restore()
}

// На исходном фото аппарат снят под углом; здесь только ровная панель.
// Сама трубка, рамка и корпус остаются объёмными.
function keypad(ctx:CanvasRenderingContext2D){
  ctx.save()
  ctx.translate(640,640)
  ctx.fillStyle='#cccabe'
  ctx.fillRect(0,0,128,128)
  ctx.textAlign='center'
  ctx.font='bold 15px sans-serif'
  const digits='123456789*0#'
  for(let i=0;i<12;i++){
    const x=22+31*(i%3),y=13+27*Math.floor(i/3)
    ctx.fillStyle='#777773'
    ctx.fillRect(x-2,y,25,23)
    ctx.fillStyle='#424644'
    ctx.fillRect(x-2,y,25,21)
    ctx.fillStyle='#eeecde'
    ctx.fillText(digits[i],x+10,y+16)
  }
  ctx.restore()
}

// Отделка рисуется один раз в освободившихся ячейках исходного WebP.
// При этом сохраняются размер атласа, его мипы и один материал вагончика.
export function cabinSurfaces(image:HTMLImageElement){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1024
  const ctx=canvas.getContext('2d')!
  ctx.drawImage(image,0,0)
  planTitle(ctx,image)
  keypad(ctx)
  const rand=randomSequence(1460)
  welcome(ctx)
  for(let i=0;i<3300;i++){
    ctx.fillStyle=i%2 ? '#0c121539' : '#f3dbc324'
    ctx.fillRect(651+rand()*105,779+rand()*231,2,1)
  }
  // Нержавейка. Широкое отражение светильника и мелкие следы шлифовки.
  const brushed=ctx.createLinearGradient(128,937,256,925)
  for(const [t,col] of [[0,'#616d71'],[.11,'#ebf3f5'],[.25,'#b3bfc4'],[.55,'#e1e9e9'],
    [.75,'#acb8bd'],[.92,'#eef2ed'],[1,'#667275']] as const)brushed.addColorStop(t,col)
  ctx.fillStyle=brushed
  ctx.fillRect(128,896,128,83)
  for(let i=0;i<300;i++){
    ctx.fillStyle=i%3 ? '#283c4918' : '#ffffff43'
    ctx.fillRect(129+rand()*77,897+rand()*80,rand()*47,1)
  }
  // Заломы и полированные бока чёрной кожи.
  const leather=ctx.createLinearGradient(134,998,251,1004)
  for(const [t,col] of [[0,'#171517'],[.21,'#534f4a'],[.33,'#292729'],[.69,'#1b1a1b'],
    [.85,'#57504b'],[1,'#191a1c']] as const)leather.addColorStop(t,col)
  ctx.fillStyle=leather
  ctx.fillRect(128,979,128,45)
  for(let i=0;i<130;i++){
    ctx.fillStyle=i%2 ? '#00000028' : '#d6d4c319'
    ctx.fillRect(137+rand()*94,986+rand()*31,2+rand()*13,1)
  }
  // Штамповка двух снятых с люков листов.
  ctx.fillStyle='#7d8886'
  ctx.fillRect(512,896,128,128)
  for(let i=0;i<680;i++){
    ctx.fillStyle=i%2 ? '#2b343046' : '#973f1f45'
    ctx.fillRect(513+rand()*123,897+rand()*123,1+rand()*3,1+rand()*3)
  }
  for(let i=0;i<11;i++)for(let j=0;j<11;j++){
    ctx.save()
    ctx.translate(518+i*11.5,902+j*11.5)
    ctx.rotate((i+j)%2 ? .78 : -.78)
    ctx.fillStyle='#45524d'
    ctx.fillRect(-1,-5,3,10)
    ctx.fillStyle='#aab4af'
    ctx.fillRect(-2,-5,2,9)
    ctx.restore()
  }
  return canvas
}
