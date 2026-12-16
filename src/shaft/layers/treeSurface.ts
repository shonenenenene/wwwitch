import { randomSequence } from '../random.ts'

// Верх атласа развёрнут по кольцам ствола. Внизу два разных веера хвои.
// Рисуем один раз при сборке сцены, зерно остаётся на древесине при движении.
export function treeSurface(ctx:CanvasRenderingContext2D){
  const rand=randomSequence(3731)
  ctx.scale(ctx.canvas.width/1024,ctx.canvas.height/1024)
  ctx.fillStyle='#eee4d8'
  ctx.fillRect(0,0,1024,648)
  ctx.save()
  ctx.beginPath()
  ctx.rect(0,0,1024,648)
  ctx.clip()
  // Перекрывающиеся чешуйки. По одному краю тёмный разлом, по другому блик.
  const grain=(u:number,v:number)=>u+9*Math.sin(v*.034+u*.026)
    +17*Math.sin(v*.013-u*.009)+3*Math.cos(v*.064+u*.24)
  for(let i=0;i<1950;i++){
    const u=rand()*1080-28,y=rand()*800-120
    const width=2+rand()**3*25, length=17+rand()*138
    const value=Math.floor(110+rand()*145)
    ctx.fillStyle='rgba('+value+','+value+','+value+',.46)'
    ctx.beginPath()
    for(const dir of [-1,1])for(let k=0;k<=9;k++){
      const t=dir<0 ? k/9 : 1-k/9, v=y+t*length
      ctx.lineTo(grain(u,v)+dir*width*t*(1-t)*2+rand()*3,v)
    }
    ctx.fill()
    if(width<6)continue
    for(const edge of [0,1]){
      ctx.beginPath()
      for(let k=0;k<=13;k++){
        const v=y+length*k/13
        ctx.lineTo(grain(u,v)+rand()*3+edge*3,v)
      }
      ctx.strokeStyle=edge ? '#fff7de99' : '#382513ac'
      ctx.lineWidth=edge ? 1.65 : 2+rand()*3
      ctx.stroke()
    }
  }
  for(const [u,v,w] of [[884,473,25],[128,268,16],[385,470,18],[639,195,26],[77,97,11]]){
    ctx.save()
    ctx.translate(u,v)
    ctx.rotate(.17)
    for(let i=6;i>0;i--){
      ctx.beginPath()
      ctx.ellipse(Math.sin(i)*2,Math.cos(i)*5,w*i/6,w*i/2.5,0,0,2*Math.PI)
      ctx.fillStyle=i%2 ? '#6d5640' : '#e5cbaa'
      ctx.fill()
    }
    ctx.restore()
  }
  for(let i=0;i<9100;i++){
    ctx.fillStyle=i%3 ? '#ffffff60' : '#32241c65'
    ctx.fillRect(rand()*1024,rand()*650,rand()*4+1,rand()*7+1)
  }
  ctx.restore()
  ctx.fillStyle='#fff'
  ctx.fillRect(864,736,160,288)
  // Основание плотное, на просвет читаются отдельные пучки с тёплыми кончиками.
  for(const x of [186,594]){
    const line=(u:number,v:number,a:number,b:number,w:number,color:string)=>{
      ctx.beginPath()
      ctx.moveTo(x+u,v)
      ctx.lineTo(x+a,b)
      ctx.strokeStyle=color
      ctx.lineWidth=w
      ctx.stroke()
    }
    ctx.fillStyle='#89998e'
    ctx.beginPath()
    ctx.moveTo(x-160,1016)
    ctx.lineTo(x,747)
    ctx.lineTo(x+160,1016)
    ctx.fill()
    line(0,1016,0,675,11,'#e7e5bb')
    for(let i=0;i<19;i++){
      const v=1014-i*16
      for(const s of [-1,1]){
        const spread=(v-655)*.55
        const reach=spread*(.64+.31*rand())
        const tip=v-52-rand()*54
        line(0,v,s*reach,tip,8,'#92a382')
        for(let j=0;j<12;j++){
          const t=rand(),u=s*reach*t,y=v+(tip-v)*t
          const a=u+s*(rand()-.16)*56,b=y-26-rand()*65
          const light=rand()
          line(u,y,a,b,4+rand()*6,light<.32 ? '#668374' : light<.69 ? '#bdcaac' : '#f0f3db')
          if(light>.78)line(a*.83+u*.17,b*.83+y*.17,a,b,4,'#ffffcd')
        }
      }
    }
  }
  return ctx
}
