import { BufferGeometry, CanvasTexture, Float32BufferAttribute } from 'three'
import { cabin } from '../home.ts'
import { randomSequence } from '../random.ts'
import type { CabinMesh } from './model.ts'

const near = cabin.front + .119, far = cabin.back - .119
export const prints = [
  { title: 'React',   x: 1.01, y: 1.65, z: near, ink: '#376465', caption: 'ИНТЕРФЕЙСЫ' },
  { title: 'Next.js', x:-1.52, y: 1.93, z: far,  ink: '#424e53', caption: 'МАРШРУТЫ' },
  { title: 'NestJS',  x:-2.04, y: 1.93, z: far,  ink: '#955949', caption: 'СЕРВИСЫ' },
] as const

// Малотиражная серия на одной карте. Графика печатается один раз при сборке сцены.
export function printTexture() {
  const page = document.createElement('canvas')
  page.width = 320 * prints.length
  page.height = 448
  const c = page.getContext('2d')!
  const rand = randomSequence(1978)
  for (const [i,{title,ink,caption}] of prints.entries()) {
    c.save()
    c.translate(i * 320,0)
    c.fillStyle = '#d9d4b8'
    c.fillRect(0,0,320,448)
    c.fillStyle = c.strokeStyle = ink
    c.fillRect(20,28,280,4)
    c.font = 'bold 16px monospace'
    c.fillText('ЦЕХ  /  0' + (i+1),22,55)
    c.textAlign = 'right'
    c.fillText(caption,298,55)
    c.textAlign = 'left'
    c.font = 'bold 78px Arial, sans-serif'
    c.fillText(title,17,139,282)
    c.save()
    c.translate(160,270)
    c.lineWidth = 12
    if (i===0) {
      // Орбиты, лестницы маршрутизатора и вложенные серверные модули.
      for (let k=0;k<3;k++) {
        c.beginPath()
        c.ellipse(0,0,110,40,k*Math.PI/3,0,2*Math.PI)
        c.stroke()
      }
      c.beginPath()
      c.arc(0,0,17,0,Math.PI*2)
      c.fill()
    } else if (i===1) {
      for (let k=0;k<6;k++) {
        const d = 18*k
        c.beginPath()
        c.moveTo(-109+d,95)
        c.lineTo(-109+d,18-d)
        c.lineTo(17+d,18-d)
        c.stroke()
      }
      c.beginPath()
      c.arc(81,64,28,0,Math.PI*2)
      c.fill()
    } else {
      for (const r of [106,79,52,25]) {
        c.beginPath()
        for (let k=0;k<6;k++) {
          const a=k*Math.PI/3
          c.lineTo(Math.cos(a)*r,Math.sin(a)*r)
        }
        c.closePath()
        c.stroke()
      }
    }
    c.restore()
    c.fillRect(20,393,280,4)
    c.font = 'bold 15px monospace'
    c.fillText('WWWITCH    /    СХЕМА 0'+(i+1),21,420)
    c.fillStyle = '#e9e3ca'
    for (let k=0;k<1200;k++) c.fillRect(rand()*317,rand()*446,rand()*3,rand()*2)
    c.restore()
  }
  return new CanvasTexture(page)
}

export function printGeometry(m: CabinMesh) {
  const positions: number[] = [], uv: number[] = [], indices: number[] = []
  for (const [i,{x,y,z}] of prints.entries()) {
    const dir = z < 0 ? 1 : -1
    // Узкая рамка и два пистона на верхней кромке. Лицо листа направлено в комнату.
    m.box(x,y,z-dir*.021,.468,.643,.036,0x514d40)
    m.box(x,y,z-dir*.008,.446,.621,.012,0xaaa88d)
    for (const dx of [-.194,.194]) {
      m.rod([x+dx,y+.282,z],[x+dx,y+.282,z+dir*.007],.009,0x65594c,6)
    }
    const l=x-dir*.215, r=x+dir*.215, b=y-.301, t=y+.301
    positions.push(l,b,z, r,b,z, r,t,z, l,t,z)
    const u=(i+.015)/prints.length, v=(i+.985)/prints.length
    uv.push(u,.011, v,.011, v,.989, u,.989)
    const k=4*i
    indices.push(k,k+1,k+2,k,k+2,k+3)
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  return geo
}
