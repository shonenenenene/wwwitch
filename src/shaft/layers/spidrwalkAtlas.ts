import { randomSequence } from '../random.ts'

// A single 512 px sheet shared by both shoes. Batch UVs use 1024 units.
export const panels={
  knit:[8,8,504,504], film:[520,8,1016,504], tread:[8,520,504,824],
  strap:[522,524,752,824], rubber:[790,538,986,807], name:[160,851,683,1007],
}

export function spidrwalkAtlas(c:CanvasRenderingContext2D){
  const rand=randomSequence(501)
  c.fillStyle='#dedede';c.fillRect(0,0,512,512)
  // Stagger the longer openings of the mesh between the knitted ribs.
  for(let j=0;j<38;j++)for(let i=0;i<44;i++){
    const x=i*6+(j%2)*3,y=j*7
    c.fillStyle='#666';c.beginPath();c.ellipse(x,y,1.97,3.21,.17,0,Math.PI*2);c.fill()
    c.fillStyle='#fafafa';c.fillRect(x+2,y,1,3)
  }
  // Heat-bonded toe reinforcement with drainage holes.
  for(let j=0;j<6;j++)for(let i=0;i<7;i++){
    const x=263+i*42+(j%2)*21,y=22+j*42
    c.fillStyle='#fff';c.beginPath();c.ellipse(x,y-1,4,3.8,0,0,Math.PI*2);c.fill()
    c.fillStyle='#474747';c.beginPath();c.ellipse(x,y,3.9,3.7,0,0,Math.PI*2);c.fill()
  }
  c.fillStyle='#626262';c.fillRect(0,256,256,160)
  c.lineJoin='round'
  for(let y=268;y<=420;y+=26)for(let x=0;x<=256;x+=16){
    const d=(x/16)%2 ? 1 : -1
    c.beginPath();c.moveTo(x,y-11*d);c.lineTo(x+13,y+10*d);c.lineTo(x-13,y+10*d);c.closePath()
    c.strokeStyle='#999';c.lineWidth=3;c.stroke()
    c.fillStyle='#e2e2e2';c.fill()
    c.fillStyle='#747474';c.beginPath();c.arc(x,y+3*d,2.4,0,Math.PI*2);c.fill()
  }
  for(let y=256;y<416;y+=4){
    c.fillStyle='#686868';c.fillRect(256,y,128,1)
    c.fillStyle='#fff';c.fillRect(256,y+2,128,1)
  }
  const pixels=c.getImageData(0,0,512,416)
  for(let i=0;i<pixels.data.length;i+=4){
    const grain=(rand()-.5)*(i<256*512*4?64:31)
    pixels.data[i]+=grain;pixels.data[i+1]+=grain;pixels.data[i+2]+=grain
  }
  c.putImageData(pixels,0,0)
  // Rounded lettering is drawn into the map so the mark does not depend
  // on installed fonts or on the number of polygons in a finger pocket.
  c.fillStyle='#202124';c.fillRect(0,416,512,96)
  c.save()
  c.translate(88,431);c.scale(2.8,3.2)
  c.lineWidth=2.5;c.lineCap='round';c.strokeStyle='#ffcf27'
  c.stroke(new Path2D('M1 2 L6 19 12 2 M15 9 V19 M15 4 v.1 M20 2 V19 M20 14 a6 6 0 1 1 12 0 a6 6 0 1 1 -12 0 M36 8 v11 M36 14 Q37 8 42 8 M56 14 a6 6 0 1 1 -12 0 a6 6 0 1 1 12 0 M56 8 v11 M61 8 v11 M61 13 Q65 4 69 11 V19 M69 13 Q76 3 77 13 V19'))
  c.translate(80,-1);c.lineWidth=.9
  c.stroke(new Path2D('M7 4 a3.5 3.5 0 1 1 -7 0 a3.5 3.5 0 1 1 7 0 M2.5 6 V2.2 h1 q2 0 1 1.8 h-2 M3.7 4 l1.2 2'))
  c.restore()
}
