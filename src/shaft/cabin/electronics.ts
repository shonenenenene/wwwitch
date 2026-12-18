import type { Material } from 'three'
import type { Batch, XYZ } from '../batch.ts'
import { furniture } from '../home.ts'
import type { Sheet } from './prints.ts'

export const computerX=-2.688
export const tvYaw=Math.PI+.72
export function tvPoint(u:number,y:number,d:number):XYZ {
  const [x,z]=furniture.tv, s=Math.sin(tvYaw), c=Math.cos(tvYaw)
  return [x+c*u+s*d,y,z-s*u+c*d]
}

// Профиль МС 7004: два промежутка между группами, серые модификаторы,
// длинные клавиши и отдельные цифровой и курсорный блоки. Размеры в метрах.
const pitch=.022
const legends=['#42434a','#565762','#8c503c']
function keyboard(){
  const keys:{x:number,y:number,z:number,w:number,face:number,name:string,rect:number[]}[]=[]
  function row(r:number,start:number,names:string,defaultFace=0){
    let left=start
    for(const entry of names.split(' ')){
      const [name,span='1',face=String(defaultFace)]=entry.split('/')
      const width=pitch*Number(span)
      const u=Math.round((left+2.96)*1050)+6, v=264+r*31
      keys.push({name,face:Number(face),x:left+width/2,y:.861+(.002*(5-r)),
        z:r ? -1.52+r*.025 : -1.531,w:width-.0028,rect:[u,v,u+Math.round(width*1050)-3,v+27]})
      left+=width
    }
  }
  for(const [i,names] of ['СТОП/1/2 ПОВТ СБР ГРАФ','Ф1 Ф2 Ф3 Ф4 Ф5','Ф6 Ф7 Ф8 Ф9 Ф10','ПОМ УСТ ВЫВ','ПЕЧ УДЛ КОН'].entries())
    row(0,[-2.955,-2.853,-2.73,-2.604,-2.522][i],names,1)
  row(1,-2.955,'; 1 2 3 4 5 6 7 8 9 0 - = ⌫/2/1')
  row(2,-2.955,'ТАБ/2/1 Й Ц У К Е Н Г Ш Щ З Х Ъ :')
  row(3,-2.955,'УПР/1.5/1 Ф Ы В А П Р О Л Д Ж Э ВВОД/2.5/1')
  row(4,-2.955,'⇧/2.5/1 Я Ч С М И Т Ь Б Ю . , ⇧/1.5/1')
  row(5,-2.955,'РУС/1.5 ЛАТ/1.5 _/8 ЗАГЛ/2 РЕГ/2',1)
  row(1,-2.607,'ВСТ НОМ ЛИСТ',1)
  row(2,-2.607,'ВЫБ ВЕРХ НИЗ',1)
  row(4,-2.585,'↑',1)
  row(5,-2.607,'← ↓ →',1)
  row(1,-2.522,'А Б В Г',1)
  row(2,-2.522,'7 8 9 −/1/1')
  row(3,-2.522,'4 5 6 ,/1/1')
  row(4,-2.522,'1 2 3 +/1/1')
  row(5,-2.522,'0/2 . ↵/1/1')
  return keys
}
export const keys=keyboard()

// Экран остаётся привязан к общему рабочему столу, включая имя из профиля.
export function applyMonitorPower(material:Material, voltage:{value:number}){
  const grade=material.onBeforeCompile
  material.customProgramCacheKey=()=> 'ps1-cabin-monitor'
  material.onBeforeCompile=(shader,renderer)=>{
    grade(shader,renderer)
    shader.uniforms.yardVoltage=voltage
    shader.fragmentShader='uniform float yardVoltage;\n'+shader.fragmentShader.replace(
      '#include <map_fragment>',`#include <map_fragment>
      // An unpowered LCD reflects the room; there is no image underneath.
      float sheen=1.-smoothstep(.0,.68,abs(vMapUv.y-.35*vMapUv.x-.63));
      vec3 darkGlass=vec3(.0019,.0026,.0032)+sheen*vec3(.0012,.0014,.0016);
      diffuseColor.rgb = mix(darkGlass,diffuseColor.rgb,yardVoltage);`)
  }
}

export function desktopGlass(screen:Batch){
  const l=computerX-.392, r=computerX+.392, z=-1.75
  screen.quad([l,1.06,z],[r,1.06,z],[r,1.508,z],[l,1.508,z],0xe9e9d8)
}

export function electronicsSheets(sheets:Sheet[]){
  for(const {x,y,z,w,rect} of keys){
    const l=x-w/2+.0017,r=x+w/2-.0017,f=z+.008,b=z-.008
    sheets.push({rect,corners:[[l,y,f],[r,y,f],[r,y,b],[l,y,b]]})
  }
  const tv=(rect:number[],x:number,y:number,d:number,w:number,h:number)=>{
    const l=x-w/2,r=x+w/2,t=y+h/2,b=y-h/2
    sheets.push({rect,corners:[tvPoint(l,b,d),tvPoint(r,b,d),tvPoint(r,t,d),tvPoint(l,t,d)]})
  }
  tv([650,273,954,445],0,1.098,.008,.737,.414)
}

export function drawElectronics(ctx:CanvasRenderingContext2D){
  ctx.save()
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  for(const {name,face,rect:[l,t,r,b]} of keys){
    ctx.fillStyle=legends[face]
    ctx.fillRect(l-1,t-1,r-l+2,b-t+2)
    if(name==='_') continue
    ctx.fillStyle='#e3ded2'
    ctx.font=name.length>1 ? 'bold 12px monospace' : 'bold 17px sans-serif'
    ctx.fillText(name,(l+r)/2,(t+b)/2+1,r-l-3)
  }
  // На выключенной матрице светятся только блики противоположного окна.
  const glass=ctx.createLinearGradient(650,268,868,453)
  glass.addColorStop(0,'#1f272c')
  glass.addColorStop(.48,'#12171c')
  glass.addColorStop(1,'#080c11')
  ctx.fillStyle=glass
  ctx.fillRect(644,266,316,186)
  ctx.transform(1,-.08,-.14,1,680,292)
  ctx.fillStyle='rgba(175,206,214,.052)'
  for(let i=0;i<9;i++)ctx.fillRect(0,i*7,92,4)
  ctx.restore()
}
