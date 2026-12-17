import { randomSequence } from '../random.ts'
import { garageClockRegion, localMinute, paintGarageClock } from './garageClock.ts'
import { recordRegions } from './recordPrint.ts'
import { station04 } from '../station04.ts'

// Один лист для двора и гаража. Поля оставлены под соседние уровни mipmap.
export const print = {
  board:[619,6,1016,51], glue:[8,186,132,320], jung:[144,202,330,464], dawn:[340,132,678,508],
  wrench14:[620,68,682,114], wrench17:[697,68,759,114],
  wrench19:[774,68,836,114], wrench22:[851,68,913,114],
  ...recordRegions, edifier:[696,467,814,502], deck:[824,467,1016,502],
  clock:garageClockRegion, carhartt:[261,517,379,635],
  spectro:[262,645,506,760], genesys:[391,520,505,554],
  order:[391,563,505,633], found:[772,516,1020,764],
  specimen:[8,8,603,120], number:[515,563,607,652],
  gauge:[613,563,765,652], serial:[515,658,765,764],
  ammeter:[618,772,762,916],
  peg:[4,772,508,1020], enamel:[516,926,764,1020], carton:[774,774,1018,909],
  handling:[776,921,1016,1016],
  metalBin:[8,332,132,388], wasteBin:[8,400,132,456],
} as const

export function garagePrints(clockPortrait:HTMLImageElement|null=null) {
  const page=document.createElement('canvas')
  page.width=page.height=1024
  const c=page.getContext('2d')!
  const rand=randomSequence(410)
  const ink='#242f2c', pale='#ead9ad', red='#b44327'
  function rect(x:number,y:number,w:number,h:number,col:string) {
    c.fillStyle=col
    c.fillRect(x,y,w,h)
  }
  function text(t:string,x:number,y:number,h:number,col=ink,w=960) {
    c.fillStyle=col
    c.font='900 '+h+'px Arial, sans-serif'
    c.fillText(t,x,y,w)
  }
  function disc(x:number,y:number,r:number,col:string) {
    c.fillStyle=col
    c.beginPath()
    c.arc(x,y,r,0,Math.PI*2)
    c.fill()
  }
  function shape(color:string,...points:number[]) {
    c.fillStyle=color
    c.beginPath()
    for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
    c.fill()
  }
  rect(0,0,1024,1024,pale)
  // Верх доски оставлен пустым, кроме старого номера участка у края.
  rect(611,0,413,58,'#314d45')
  rect(625,43,376,1,'#afa98b')
  text('УЧАСТОК   '+station04,923,33,18,pale,79)
  for(const [i,n] of [14,17,19,22].entries()){
    const x=620+i*77
    rect(x-5,63,73,56,'#afb4aa')
    text(String(n),x+6,108,43,'#3f4b47',49)
  }

  // Шильдик лотка. Поля совпадают с пропорцией металлической пластины.
  rect(0,0,611,128,'#cec6a4')
  rect(15,15,581,98,ink)
  rect(21,21,569,86,'#e3d8b8')
  rect(24,24,222,80,'#364b40')
  text('ФЛОРА-11',32,81,49,'#f1e6bf',205)
  text('ПИТАТЕЛЬНЫЙ',264,59,32,'#802c21',306)
  text('СИНТЕТИЧЕСКИЙ СУБСТРАТ',264,94,29,ink,307)

  // Этикетка флакона рядом с письменными принадлежностями.
  rect(4,182,132,142,'#e9dcb9')
  rect(9,188,121,39,'#3f5b69')
  text('КЛЕЙ',19,218,30,pale,101)
  text('ПВА',13,282,56,'#9b3c23',112)
  for(let i=0;i<3;i++)rect(18,291+i*6,99-11*i,3,ink)

  // На баках у мастерской — гайка для металлолома и завязанный мешок для прочего.
  for(const [i,[x,y]] of [print.metalBin,print.wasteBin].entries()){
    c.save()
    c.translate(x,y)
    const enamel=i ? '#395349' : '#914427', ground='#e6d9b6'
    rect(-4,-4,132,64,ground)
    rect(2,2,120,52,ink)
    rect(4,4,116,48,ground)
    rect(4,4,28,48,enamel)
    if(i){
      shape(ground,13,16,23,16,20,22,25,29,27,38,9,38,11,29,16,22)
      rect(13,22,10,2,enamel)
    }else{
      shape(ground,18,16,28,22,28,34,18,40,8,34,8,22)
      disc(18,28,5,enamel)
    }
    text(i ? 'ОТХОДЫ' : 'МЕТАЛЛ',36,38,28,ink,80)
    for(const dy of [8,48])disc(116,dy,2,'#645f52')
    shape('#817355aa',0,48,14,56,0,56)
    shape('#887c65aa',94,0,117,0,105,4)
    c.restore()
  }

  // Старая трафаретная печать: рассвет в просвете между секциями.
  c.save()
  c.translate(340,132)
  const coal='#202c2c', paper='#e5cb9a'
  rect(-4,-4,346,384,paper)
  rect(8,9,322,358,coal)
  text('РАССВЕТ НАСТУПИТ',17,57,43,paper,305)
  c.beginPath()
  c.rect(15,70,308,289)
  c.clip()
  const sky=c.createLinearGradient(0,70,0,320)
  sky.addColorStop(0,'#9f3322')
  sky.addColorStop(.63,'#ef9542')
  sky.addColorStop(1,'#ffe294')
  c.fillStyle=sky
  c.fillRect(15,70,308,289)
  const sunX=180,sunY=201
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12
    shape('#ffda794f',sunX,sunY,sunX+225*Math.cos(a),sunY+225*Math.sin(a),
      sunX+225*Math.cos(a+.134),sunY+225*Math.sin(a+.134))
  }
  for(let r=98;r>49;r-=6)disc(sunX,sunY,r,'#ffd47225')
  disc(sunX,sunY,50,'#fff0ad')
  disc(sunX,sunY,47,'#fff6ca')
  for(let i=0;i<14;i++){
    const x=18+22*i,y=231+Math.sin(i*3.1)*61
    rect(x,y,21,360-y,'#b86738')
    rect(x+13,y-12,4,14,'#b86738')
  }
  for(const [x,y,width,col] of [
    [103,172,33,'#895339'],[223,151,35,'#895339'],[61,116,48,'#473f33'],
    [249,106,43,'#473f33'],[13,67,61,coal],[286,59,48,coal],
  ] as const){
    rect(x,y,width,360-y,col)
    rect(x-3,y,width+6,5,col)
    const edge=x<sunX ? x+width-3 : x
    rect(edge,y+5,3,355-y,'#cf7135')
    for(let row=0;y+row*16<348;row++){
      for(let j=6;j<width-7;j+=11){
        rect(x+j,y+10+row*16,6,8,(row*7+j+x)%19===0 ? '#ffc863' : '#f6c17336')
      }
    }
  }
  // Над провалом только пустой ригель и провисший кабель.
  shape(coal,15,277,323,277,323,360,264,360,230,298,124,298,81,360,15,360)
  rect(62,280,216,3,'#b26b39')
  c.strokeStyle=coal
  c.lineWidth=3
  c.beginPath()
  c.moveTo(34,102)
  c.quadraticCurveTo(104,185,281,93)
  c.stroke()
  c.restore()

  // Этикетку проигрывателя меняет recordDisplay при выборе пластинки.
  rect(690,463,129,46,'#343432')
  text('EDIFIER',702,495,28,'#fff3d4',106)
  rect(821,463,200,46,'#bdbba9')
  text('Technics',829,492,26,'#252629',103)
  text('SL-1200G',940,491,15,'#343635',72)

  paintGarageClock(c,clockPortrait,localMinute(new Date()))

  // Тканая бирка и четыре строчки на краю. Контур волны заполняется цветом ткани.
  rect(256,512,128,128,'#eadfbf')
  for(let i=263;i<=377;i+=7)for(const e of [264,375]){
    rect(i,e+256,4,2,'#ac956e')
    rect(e,256+i,2,4,'#ac956e')
  }
  const ochre='#d88516'
  disc(319,561,35,ochre)
  disc(330,551,20,'#eadfbf')
  shape('#eadfbf',328,537,354,528,356,555,330,568)
  shape(ochre,318,562,354,554,347,574,328,579)
  text('carhartt',271,620,26,'#281f16',98)

  // GENESYS 20: две строки ЖКИ, клавиши режима, коррекции длины волны и нуля.
  rect(256,640,256,128,'#454e52')
  rect(265,649,152,45,'#161f21')
  rect(268,652,146,39,'#9baf80')
  text('λ    540 nm',275,669,15,ink,128)
  text('A    0.000',275,687,16,ink,128)
  for(const [i,label] of ['MODE','0 ABS','PRINT','UTIL','▲','▼','A/T/C','YES','NO','ENTER'].entries()){
    const x=266+i%5*47,y=701+Math.floor(i/5)*28
    rect(x,y,42,24,'#1c272c')
    rect(x+1,y+1,40,20,i===1 || i===9 ? '#77aeae' : '#c1c6b8')
    text(label,x+3,y+16,12,ink,36)
  }
  rect(386,514,124,44,'#e1ddc5')
  text('GENESYS',394,545,23,'#2d4d60',83)
  text('20',480,545,22,red,23)
  rect(386,558,124,80,'#e3d6b3')
  text('НАРЯД    04',395,579,13,ink,97)
  for(let i=0;i<7;i++)rect(395,585+i*6,84+(i%3)*8,1,ink)
  text('ОТК',469,629,12,red,29)

  rect(768,512,256,256,'#eee7cc')
  text('НАЙДЕНЫ',786,565,40,ink,218)
  rect(787,577,215,3,ink)
  text('Ключи на кольце',787,612,22,ink,217)
  text('Забрать у мастера',787,641,20,ink,217)
  for(let j=0;j<5;j++)rect(787,656+j*9,108+rand()*96,3,'#736d58')
  for(let k=0;k<8;k++){
    rect(789+k*27,716,1,50,ink)
    rect(797+k*27,720,4,32,'#6f685c')
  }

  // Enamel signs, analogue meter and motor rating plate use a spare atlas cell.
  rect(512,512,256,256,ink)
  rect(514,561,95,93,'#862f21')
  text(station04,519,637,74,pale,83)
  rect(611,561,157,94,'#f8e6ba')
  for(let i=0;i<25;i++){
    const a=(i-12)*.063
    c.save()
    c.translate(689,649)
    c.rotate(a)
    rect(-1,-79,2,i%4 ? 6 : 12,i>=20 ? red : ink)
    c.restore()
  }
  text('A',680,626,23)
  rect(514,656,254,110,'#c79854')
  rect(520,662,242,98,ink)
  text('ДВИГАТЕЛЬ',530,692,30,pale,220)
  text('ГОСТ-093',530,729,40,pale,220)
  rect(530,733,220,2,pale)
  text('2,2 кВт    50 Гц    380 В',530,754,18,pale,220)
  rect(0,768,512,256,'#926942')
  for(let x=14;x<512;x+=22)for(let y=781;y<1024;y+=22){
    disc(x,y+2,4,'#c39663')
    disc(x,y,4,'#2f2418')
  }
  rect(512,768,256,256,'#943d2c')
  for(let i=0;i<110;i++)rect(517+rand()*232,770+rand()*248,rand()*17,rand()*4,'#613a2d')
  // Секторный щитовой прибор переменного тока. У начала шкалы деления
  // сжаты; единственная стрелка направлена на начальную риску.
  c.save()
  c.translate(print.ammeter[0],print.ammeter[1])
  rect(-3,-3,150,150,'#fff2cd')
  c.textAlign='center'
  for(let i=0;i<=20;i++){
    const t=i/20, a=Math.PI*.5*(t<.2 ? t*.65 : .13+(t-.2)*.87/.8)
    const dx=Math.cos(a),dy=Math.sin(a)
    c.save()
    c.translate(118,118)
    c.rotate(a)
    rect(-92,-1,i%4===0 ? 13 : i%2===0 ? 9 : 5,2,ink)
    c.restore()
    if(i%4===0)text(String(i/2),118-103*dx,123-103*dy,16)
  }
  text('A',75,83,32)
  text('~',75,99,22)
  text('1.5',36,139,11)
  rect(26,116,92,4,'#161c1d')
  disc(118,118,10,ink)
  disc(118,118,5,'#968c70')
  rect(115,117,6,2,ink)
  c.restore()


  // Бумажная наклейка: профиль шарикоподшипника, типоразмер, номер партии.
  rect(768,768,256,256,'#c39762')
  rect(775,775,242,133,'#ecdbb1')
  rect(775,775,242,33,'#2d4545')
  text('ПОДШИПНИКИ',785,801,25,pale,220)
  for(const [r,color] of [[38,ink],[33,pale],[21,ink],[15,pale]] as const)disc(821,858,r,color)
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4
    disc(821+27*Math.sin(a),858+27*Math.cos(a),5,ink)
  }
  text('6204-2RS',869,842,24,ink,137)
  text('20 × 47 × 14 мм',870,863,15,ink,132)
  rect(869,869,137,2,ink)
  text('ПАРТИЯ 093',869,892,15,ink,90)
  text('24 шт.',963,892,14,red,44)
  // Транспортный штамп на крафте: беречь от влаги и хрупкий груз.
  c.save()
  c.translate(793,931)
  for(const x of [0,80]){
    c.strokeStyle=ink
    c.lineWidth=4
    c.strokeRect(x,0,70,70)
  }
  c.beginPath()
  c.arc(35,36,23,Math.PI,2*Math.PI)
  c.fillStyle=ink
  c.fill()
  rect(33,34,4,21,ink)
  c.beginPath()
  c.arc(28,55,7,0,Math.PI)
  c.stroke()
  shape(ink,99,13,131,13,128,33,117,43,113,43,102,33)
  rect(113,41,4,16,ink)
  rect(104,56,22,4,ink)
  text('ОТК',163,29,18,ink,43)
  text('04',167,56,24,ink,36)
  c.restore()
  for(let i=0;i<37000;i++)rect(rand()*1024,rand()*1024,rand()*3,rand()*4,
    i%2 ? '#f8eab124' : '#28170827')
  // Лишь тонкие потёки на верхнем фальце — не заслонять маркировку лотка.
  for(let i=0;i<76;i++){
    const x=rand()*1024,h=rand()**3*29
    const stain=c.createLinearGradient(0,0,0,h+2)
    stain.addColorStop(0,'#742e16b3')
    stain.addColorStop(1,'#56322100')
    c.fillStyle=stain
    c.fillRect(x,0,2+rand()*9,h+2)
  }
  return c
}
