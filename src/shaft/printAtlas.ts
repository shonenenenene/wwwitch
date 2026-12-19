import type { Material } from 'three'
import { randomSequence } from './random.ts'

// Координаты в сетке Batch 1024 × 1024. Один атлас используют дом и двор.
// Поля между листами оставлены под фильтрацию на дальних расстояниях.
export const paper = {
  skates: [8,8,440,402],
  free: [456,8,1016,400],
  portrait: [8,416,304,712],
  forgiveness: [320,416,714,712],
  stop: [728,416,1016,704],
  synth: [8,728,288,1014],
  tekken: [304,728,534,1016],
  embrace: [552,728,840,1016],
} as const

// Два пережатых JPEG только для уличной доски. Атлас, UV и резкость остальной печати прежние.
export function crushedPaperAtlas(image:HTMLImageElement,portrait:HTMLImageElement|null,forgiveness:HTMLImageElement|null){
  if(!portrait && !forgiveness)return image
  const page=document.createElement('canvas')
  page.width=image.naturalWidth
  page.height=image.naturalHeight
  const c=page.getContext('2d')
  if(!c)return image
  c.drawImage(image,0,0)
  c.imageSmoothingQuality='high'
  const sx=page.width/1024,sy=page.height/1024
  for(const [patch,[l,t,r,b]] of [[portrait,paper.portrait],[forgiveness,paper.forgiveness]] as const){
    if(patch)c.drawImage(patch,l*sx,t*sy,(r-l)*sx,(b-t)*sy)
  }
  const rand=randomSequence(778)
  for(const [i,[l,t,r,b]] of [paper.skates,paper.portrait,paper.forgiveness].entries()){
    c.save()
    c.translate(l*sx,t*sy)
    c.scale((r-l)*sx/400,(b-t)*sy/300)
    c.beginPath();c.rect(0,0,400,300);c.clip()
    const sun=c.createLinearGradient(0,i===1?300:0,400,120)
    sun.addColorStop(0,'#e4d3a643');sun.addColorStop(1,'#b89b670b')
    c.fillStyle=sun;c.fillRect(0,0,400,300)
    for(let n=0;n<630;n++){
      const x=rand()*400,y=rand()*300
      c.fillStyle=n%5?'#fee9b639':'#40231142'
      c.fillRect(x,y,rand()*(n%19?3:14),.6+rand()*1.8)
      if(n%7===0)c.fillRect(rand()*400,300-12*rand(),rand()*10,11)
    }
    const crease=[119,273,184][i]
    c.fillStyle='#4e352924';c.fillRect(crease,0,2,300)
    c.fillStyle='#fff4cc48';c.fillRect(crease+2,0,1,300)
    c.restore()
  }
  return page
}

// Одна сетка растра на весь лист. В вагончике и во дворе одинаковая степень сжатия.
// Входные UV в координатах атласа, поэтому крупные блоки не плывут за камерой.
export function fadedCopy(material:Material){
  const grade=material.onBeforeCompile
  const key=material.customProgramCacheKey()
  material.customProgramCacheKey=()=>key+'-photocopy'
  material.onBeforeCompile=(shader,renderer)=>{
    grade(shader,renderer)
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 sheet=vMapUv;
      vec4 ink=texture2D(map,sheet,.65);
      vec2 low=(floor(sheet*456.)+.5)/456.;
      vec3 copyInk=textureGrad(map,low,dFdx(sheet)*2.1,dFdy(sheet)*2.1).rgb;
      float spots=fract(sin(dot(floor(sheet*114.),vec2(23.167,94.83)))*5371.1)-.5;
      ink.rgb=mix(ink.rgb,copyInk,.57)*(1.+.075*spots);
      diffuseColor*=ink;`)
  }
}
