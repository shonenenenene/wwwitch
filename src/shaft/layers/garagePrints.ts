import { randomSequence } from '../random.ts'

// Один лист для двора и гаража. Поля оставлены под соседние уровни mipmap.
export const print = {
  board:[4,4,1020,124], rally:[4,132,330,508], motor:[340,132,678,508], safety:[688,132,1020,508],
  lift:[4,516,252,764], sale:[260,516,508,764], found:[772,516,1020,764],
  specimen:[521,521,759,551], number:[515,563,607,652],
  gauge:[613,563,765,652], serial:[515,658,765,764],
  peg:[4,772,508,1020], enamel:[516,772,764,1020], carton:[772,772,1020,1020],
} as const

export function garagePrints() {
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
  rect(0,0,1024,128,'#234941')
  rect(20,105,980,3,pale)
  text('ОБЪЯВЛЕНИЯ',32,88,84,'#fff0c8',716)
  text('УЧАСТОК   04',786,82,45,pale,197)
  // Афиша пробега со старой техничкой на перевале.
  rect(14,142,306,354,'#bd6743')
  disc(216,238,75,'#f3c271')
  shape('#657a72',14,286,124,186,197,271,289,221,320,245,320,414,14,414)
  shape(ink,14,327,76,281,213,330,320,279,320,431,14,431)
  for(let i=0;i<14;i++){
    const x=34+i*20
    shape(ink,x-14,324,x,236+rand()*77,x+14,324)
  }
  rect(62,325,198,54,pale)
  shape(pale,64,325,86,286,208,286,243,326)
  rect(82,295,119,24,ink)
  shape(ink,207,296,216,296,235,319,207,319)
  for(const x of [115,157])rect(x,295,4,24,pale)
  rect(64,342,196,10,red)
  for(const x of [105,222]) {
    disc(x,377,24,ink)
    disc(x,377,13,pale)
    disc(x,377,8,ink)
  }
  text('04',152,369,18)
  text('ПЕРЕВАЛ',28,196,50,pale,276)
  text('АВТОПРОБЕГ    /    1987',26,475,29,pale,278)

  rect(336,128,346,384,'#254354')
  for(let i=0;i<18;i++){
    rect(344+i*19,138,1,357,'#375c6d')
    rect(344,143+i*20,328,1,'#375c6d')
  }
  text('ЭЛЕКТРОДВИГАТЕЛЬ',352,177,30,pale,301)
  for(let i=0;i<4;i++){
    const u=409+i*64, y=344-i*23, r=i===1 ? 80 : 56
    c.save()
    c.translate(u,y)
    c.scale(.64,1)
    for(let k=0;k<4;k++){
      disc(0,0,r-k*12,'#bed1c9')
      disc(0,0,r-k*12-3,'#254354')
    }
    c.restore()
    rect(u,y-r-23,2,27,pale)
    text('0'+(i+1),u-9,y-r-26,15,pale)
  }
  rect(354,447,304,2,pale)
  text('УЗЕЛ   4.12      |      М  1:5',365,480,19,pale)

  rect(698,142,314,356,red)
  shape(pale,735,386,856,174,976,386)
  shape(ink,866,221,808,316,849,309,828,370,912,271,856,288)
  text('БЕРЕГИСЬ',716,442,44,pale,276)
  text('НАПРЯЖЕНИЯ',719,480,34,pale,270)

  const notes=[
    ['ЛИФТ  01','Осмотр привода','с 8 до 10 часов'],
    ['ОТДАМ','Пару зимних шин','Спросить в гараже'],
    [],
    ['НАЙДЕНЫ','Ключи на кольце','Забрать у мастера'],
  ]
  notes.forEach(([head,a,b],i)=>{
    if(!head)return
    const x=i*256
    rect(x,512,256,256,['#efdda9','#d9be89','#bac8bc','#eee7cc'][i])
    text(head,x+18,565,40,i%2 ? ink : red,218)
    rect(x+19,577,215,3,ink)
    text(a,x+19,612,22,ink,217)
    text(b,x+19,641,20,ink,217)
    for(let j=0;j<5;j++)rect(x+19,656+j*9,108+rand()*96,3,'#736d58')
    if(i%2)for(let k=0;k<8;k++){
      rect(x+21+k*27,716,1,50,ink)
      rect(x+29+k*27,720,4,32,'#6f685c')
    }
    else text('УЧАСТОК № 4',x+85,743,17,red)
  })
  // Enamel signs, analogue meter and motor rating plate use a spare atlas cell.
  rect(512,512,256,256,ink)
  rect(515,516,250,40,'#ccb997')
  rect(523,522,6,28,red)
  text('ФЛОРА / 01',536,545,20,'#392c22',91)
  c.font='italic 15px serif'
  c.fillStyle='#283839'
  c.fillText('Нижняя насосная',635,544,120)
  rect(514,561,95,93,'#862f21')
  text('04',519,637,74,pale,83)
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
  text('АИР    90 L4',535,695,29,pale)
  rect(534,704,209,2,pale)
  text('2.2 кВт    50 Гц    380 В',535,739,21,pale,209)
  rect(0,768,512,256,'#926942')
  for(let x=14;x<512;x+=22)for(let y=781;y<1024;y+=22){
    disc(x,y+2,4,'#c39663')
    disc(x,y,4,'#2f2418')
  }
  rect(512,768,256,256,'#943d2c')
  for(let i=0;i<110;i++)rect(517+rand()*232,770+rand()*248,rand()*17,rand()*4,'#613a2d')
  rect(778,800,244,17,ink)
  text('↑ ↑',801,906,72)
  text('ПОДШИПНИКИ',794,954,28,ink,202)
  rect(780,979,240,8,ink)
  for(let i=0;i<37000;i++)rect(rand()*1024,rand()*1024,rand()*3,rand()*4,
    i%2 ? '#f8eab124' : '#28170827')
  // На эмали вывески выгорела краска и потекла ржавчина у верхнего фальца.
  for(let i=0;i<64;i++){
    const x=rand()*1024,h=rand()**3*105
    const stain=c.createLinearGradient(0,0,0,h+2)
    stain.addColorStop(0,'#742e16b3')
    stain.addColorStop(1,'#56322100')
    c.fillStyle=stain
    c.fillRect(x,0,2+rand()*12,h+2)
  }
  for(let i=0;i<340;i++){
    const x=rand()*1024,y=rand()*124
    const w=2+rand()**3*17
    rect(x,y,w,rand()*3,'#937054')
    rect(x+1,y+1,w*.72,rand()*3,'#533728')
  }
  return c
}
