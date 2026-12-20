import {
  BufferGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute, SRGBColorSpace,
  type Material, type MeshBasicMaterial,
} from 'three'

// One print sheet and one instanced draw for the flattened tubes.
export const tubeLabels=['LA ROCHE-POSAY','МЯТА','КЛЕЙ 88'] as const
function tubePrint(){
  const sheet=document.createElement('canvas')
  sheet.width=3*192;sheet.height=512
  const ink=sheet.getContext('2d')!
  tubeLabels.forEach((name,i)=>{
    const accent=['#009bdf','#167f72','#bd3923'][i]
    ink.save()
    ink.translate(i*192,0)
    ink.fillStyle=['#f5f4ee','#dddcbc','#edb951'][i];ink.fillRect(0,0,192,512)
    ink.textAlign='center'
    ink.fillStyle=accent
    ink.fillRect(66,72,60,58)
    ink.fillRect(0,221,192,44)
    ink.fillRect(0,355,192,6)
    ink.fillStyle='#18202a'
    ink.font='bold 19px Arial';ink.fillText(name,96,151,161)
    ink.font='10px Arial'
    ink.fillText(['LABORATOIRE DERMATOLOGIQUE','ЗУБНАЯ ПАСТА','УНИВЕРСАЛЬНЫЙ'][i],96,166,156)
    ink.font='bold 24px Arial'
    ink.fillText(['CICAPLAST','МЯТНАЯ','КОНТАКТНЫЙ'][i],96,208,156)
    ink.fillStyle='#fff'
    ink.fillText(['BAUME B5+','СВЕЖЕСТЬ','ЭКСТРА'][i],96,252,151)
    ink.fillStyle='#343635'
    for(let n=0;n<6;n++)ink.fillRect(29,286+n*8,130-n%3*13,3)
    ink.font='bold 15px Arial';ink.fillText(['100 ml','75 мл','50 мл'][i],96,391)
    for(let x=0;x<192;x+=6)ink.fillRect(x,6,2,18)
    ink.fillStyle=['#e6e5de','#14726c','#342e27'][i];ink.fillRect(0,423,192,89)
    ink.fillStyle='#342d2436'
    for(let x=0;x<192;x+=6)ink.fillRect(x,442,2,61)
    for(let n=1;n<165;n++)ink.fillRect(96+91*Math.sin(n*51),250+239*Math.cos(n*16),n%7,2)
    ink.restore()
  })
  const map=new CanvasTexture(sheet)
  map.colorSpace=SRGBColorSpace
  map.anisotropy=4
  return map
}

export function tubeFinish(base:Material){
  const mat=base.clone() as MeshBasicMaterial
  mat.vertexColors=true;mat.side=DoubleSide
  mat.customProgramCacheKey=()=>base.customProgramCacheKey()+'-tube'
  mat.onBeforeCompile=(shader,renderer)=>{
    base.onBeforeCompile(shader,renderer)
    shader.vertexShader='attribute float tubePrint;\n'+shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
      #ifdef USE_MAP
        vMapUv.x=(uv.x+tubePrint)/3.;
      #endif`)
  }
  if(typeof document!=='undefined')mat.map=tubePrint()
  return mat
}

export function tubeGeometry(){
  // Longitudinal stations: crimp, pinched body, shoulder, collar and ribbed cap.
  // Axes are millimetres. The print runs from the crimp toward the cap.
  const sections=[
    [-94,36,1,6,0],[-86,36,2,6,27],[-69,33,8,11,65],[-39,31,11,13,137],
    [-24,30,7,9,180],[-15,33,14,16,207],[16,29,18,19,278],[48,25,22,22,378],
    [54,23,21,22,401],[60,13,12,22,419],[62,19,19,22,432],[86,19,19,22,494],[88,16,16,22,502],
  ]
  const pos:number[]=[],uv:number[]=[],rgb:number[]=[],index:number[]=[]
  const sides=10
  sections.forEach(([z,w,h,y,v],j)=>{
    for(let n=0;n<sides;n++){
      const a=n*2*Math.PI/sides,c=Math.cos(a),s=Math.sin(a)
      const dent=j===4||j===2?3*s:0
      pos.push((w*s+dent)*.001,(y+h*c+dent)*.001,(z+dent)*.001)
      uv.push(.5+.47*s,1-v/512)
      const shade=(.69+.29*c)*(j===4||j===9?.63:j===1?.83:1)
      rgb.push(shade,shade,shade)
      if(j){
        const l=j*sides+n,r=j*sides+(n+1)%sides
        index.push(l-sides,l,r,r,r-sides,l-sides)
      }
    }
  })
  for(const start of [0,(sections.length-1)*sides]){
    for(let i=1;i<sides-1;i++)index.push(start,start+i,start+i+1)
  }
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new Float32BufferAttribute(rgb,3))
  geo.setIndex(index)
  return geo
}
