import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace } from 'three'

// A single, locally drawn print sheet for the enamel plates, wiring diagram and dials.
export function pumpStationPrint() {
  if(typeof document==='undefined')return null
  const sheet=document.createElement('canvas')
  sheet.width=1024; sheet.height=512
  const c=sheet.getContext('2d')
  if(!c)return null
  const text=(t:string,x:number,y:number,size:number,color:string,max=465)=>{
    c.fillStyle=color;c.font='bold '+size+'px monospace';c.textAlign='left';c.fillText(t,x,y,max)
  }
  c.fillStyle='#242e31'; c.fillRect(0,0,1024,512)
  c.fillStyle='#bdcab6'; c.fillRect(3,3,506,118)
  c.strokeStyle='#364c4e';c.lineWidth=3;c.strokeRect(7,7,498,110)
  text('НАСОСНАЯ',20,73,60,'#253f41')
  text('БАЙПАС  /  ШЛЮЗ',24,103,23,'#465653')
  text('03',414,83,60,'#994f38',77)
  c.fillStyle='#70817c'; c.fillRect(3,131,506,121)
  text('ШЛЮЗ',15,183,45,'#f1deb1')
  text('ЦИКЛ: СЛИВ / НАПОЛНЕНИЕ',17,227,23,'#d7e3d1')
  c.fillStyle='#a5afa0';c.fillRect(3,260,506,247)
  text('ПОДАЧА  /  КОНТУР №3',18,291,23,'#374f4b')
  c.strokeStyle='#425f60';c.lineWidth=4
  for(let i=0;i<3;i++){
    const y=328+i*65
    c.beginPath();c.moveTo(20,y);c.lineTo(110,y);c.lineTo(126,y-13);c.lineTo(204,y-13);c.stroke()
    c.strokeRect(203,y-26,65,27)
    c.beginPath();c.moveTo(269,y-13);c.lineTo(310,y-13);c.lineTo(327,y);c.lineTo(490,y);c.stroke()
    c.strokeStyle=i===1?'#884d3f':'#425f60';c.beginPath();c.arc(402,y,10,0,Math.PI*2);c.stroke()
    text('РК–'+(17+i),205,y+18,11,'#443e35');c.strokeStyle='#425f60'
  }
  c.fillStyle='#b8bca7'; c.fillRect(513,2,507,94)
  c.strokeStyle='#404f47';c.lineWidth=3;c.strokeRect(520,8,493,80)
  text('РУЧНОЙ БАЙПАС',530,45,38,'#283f39')
  text('ЗАСЛОНКА СБРОСА / ПРЯМОЙ ХОД',533,75,22,'#815e48')
  c.fillStyle='#5e7066'; c.fillRect(515,141,507,68)
  text('ПРИВОД',523,168,24,'#e3d6af')
  text('ОТКРЫТЬ СБРОС',524,197,22,'#f1deb1')
  text('ПОЛОЖЕНИЕ',776,169,24,'#efe3c1')
  text('ЗАТВОРА',777,196,23,'#dcd5ad')
  c.fillStyle='#d2caac';c.fillRect(518,214,224,45)
  text('ЗАТВОР',544,246,29,'#4a4935')
  c.fillStyle='#ae8856';c.fillRect(831,329,190,181)
  c.fillStyle='#674e37';c.fillRect(841,341,168,7);c.fillRect(841,480,168,7)
  text('НАСОС',846,388,36,'#553e2d')
  text('Н-01',846,426,35,'#553e2d')
  text('ИЗОЛИРОВАН',846,461,18,'#553e2d')
  // Real enamel edge chips; deterministic so the workshop print survives reloads.
  let seed=1873
  for(let i=0;i<1180;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const x=seed&1023,y=seed>>>10&511
    c.fillStyle=i%4?'#6c685728':'#e0cba732'
    c.fillRect(x,y,1+(i%5),1)
  }
  const map=new CanvasTexture(sheet)
  map.colorSpace=SRGBColorSpace;map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter
  return map
}

