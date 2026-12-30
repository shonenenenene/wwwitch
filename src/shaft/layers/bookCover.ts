import { print } from './garagePrints.ts'
import { randomSequence } from '../random.ts'

// Карточка занимает свободную часть старой афиши на общем листе двора.
export function bookCover(c:CanvasRenderingContext2D,portrait:HTMLImageElement|null) {
  const [left,top,right,bottom]=print.jung
  const w=right-left,h=bottom-top
  const rand=randomSequence(1953)
  c.save()
  c.translate(left,top)
  c.beginPath()
  c.rect(0,0,w,h)
  c.clip()
  c.fillStyle='#653a32'
  c.fillRect(0,0,w,h)
  c.fillStyle='#3d2927'
  c.fillRect(0,0,8,h)
  c.strokeStyle='#c2a069'
  c.lineWidth=2
  c.strokeRect(12,7,w-19,h-14)
  c.strokeRect(20,15,151,177)
  c.fillStyle='#342d27'
  c.fillRect(23,18,145,171)
  if(portrait){
    // Кюснахт, 1955. Из кадра интервью 500 × 755 берём седую голову, очки и воротник.
    const stamp=c.canvas?.ownerDocument?.createElement('canvas')
    if(stamp){
      stamp.width=14;stamp.height=17
      const ink=stamp.getContext('2d')!
      ink.imageSmoothingQuality='high'
      ink.drawImage(portrait,205,127,198,234,0,0,stamp.width,stamp.height)
      // Пять тонов старой печати. Рамка и тиснение остаются в разрешении атласа.
      const pixels=ink.getImageData(0,0,stamp.width,stamp.height)
      for(let i=0;i<pixels.data.length;i+=4){
        const tone=Math.round(pixels.data[i+1]/64)*43+32
        pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=tone
      }
      ink.putImageData(pixels,0,0)
      c.imageSmoothingEnabled=false
      c.drawImage(stamp,23,18,145,171)
    }else c.drawImage(portrait,205,127,198,234,23,18,145,171)
    c.fillStyle='#d9b8662b'
    c.fillRect(23,18,145,171)
  }
  // Две строки стёртого тиснения. Даже без поддержки filter букв не разобрать.
  c.save()
  c.filter='blur(2.4px)'
  c.fillStyle='#ebd69e'
  for(const [x,y,n] of [[37,205,15],[61,226,9]]){
    for(let i=0;i<n;i++){
      const u=x+i*8
      c.fillRect(u,y+rand()*2,3+rand()*4,9+rand()*5)
      c.fillRect(u-2,y+rand()*10,8+rand()*5,2)
    }
  }
  c.restore()
  for(let i=0;i<720;i++){
    c.fillStyle=i%2 ? '#f6e2ae2a' : '#2c1e1c2b'
    c.fillRect(rand()*w,rand()*h,rand()*3,rand()*2)
  }
  c.restore()
}
