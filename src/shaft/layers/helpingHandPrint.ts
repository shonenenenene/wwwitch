import { randomSequence } from '../random.ts'

const tau=Math.PI*2
function ring(c:CanvasRenderingContext2D,r:number) {
  c.beginPath()
  c.arc(0,0,r,0,tau)
}

// Самостоятельная печать стороны B Garden Gates. Начало координат в центре диска.
// Один рисунок для поверхности проигрывателя и обратной стороны 3D-диска.
export function paintHelpingHand(c:CanvasRenderingContext2D,diameter:number,number:string) {
  const scale=diameter/314
  c.save()
  c.scale(scale,scale)
  ring(c,157)
  c.clip()

  const ink=c.createLinearGradient(-137,116,132,-111)
  ink.addColorStop(0,'#2d293f')
  ink.addColorStop(.24,'#514774')
  ink.addColorStop(.47,'#777cab')
  ink.addColorStop(.68,'#b17f9a')
  ink.addColorStop(.85,'#575181')
  ink.addColorStop(1,'#38324f')
  c.fillStyle=ink
  c.fillRect(-157,-157,314,314)

  // Два пучка контурных линий тянутся навстречу друг другу под центральной этикеткой.
  for(const s of [-1,1])for(let i=0;i<11;i++){
    const width=7.6*i
    c.beginPath()
    c.moveTo(s*(-182+width*.18),s*(22+width))
    c.bezierCurveTo(s*(-72-width*.46),s*(56+width*.63),s*(-96+width),s*(-99+width*.2),s*(22+width*.39),s*(-163+width*.12))
    c.strokeStyle=s<0 ? '#dcc1dc5e' : '#cdd5ff6b'
    c.lineWidth=i%5===0 ? 2.8 : 1.15
    c.stroke()
  }
  const rnd=randomSequence(41023)
  for(let i=0;i<260;i++){
    const theta=rnd()*tau,r=59+98*rnd()
    c.fillStyle=i%3 ? '#f5e1f326' : '#241b3d38'
    c.fillRect(Math.cos(theta)*r,Math.sin(theta)*r,.45+rnd()*2,.45+rnd())
  }
  for(let r=154;r>=57;r-=3){
    ring(c,r)
    c.lineWidth=r%24===10 ? 1.7 : .75
    c.strokeStyle=r%24===10 ? '#241b3d91' : '#eff0ff4d'
    c.stroke()
  }
  ring(c,155.5)
  c.lineWidth=2
  c.strokeStyle='#28223c'
  c.stroke()

  ring(c,54)
  c.fillStyle='#484262'
  c.fill()
  ring(c,51)
  c.fillStyle='#e7d8e7'
  c.fill()
  c.strokeStyle='#514563'
  c.lineWidth=.8
  ring(c,47)
  c.stroke()

  c.textAlign='center'
  c.textBaseline='middle'
  c.fillStyle='#332c49'
  c.font='bold 22px Georgia, serif'
  c.fillText('B',0,-23)
  c.font='bold 13px Arial, sans-serif'
  c.fillText('Helping Hand',0,24,92)
  c.font='9px monospace'
  c.fillText('garden gates',0,36,80)
  c.fillText('33⅓',-29,0)
  c.fillText(number,29,0)
  ring(c,8)
  c.fillStyle='#746582'
  c.fill()
  ring(c,5)
  c.fillStyle='#28223c'
  c.fill()
  c.restore()
}
