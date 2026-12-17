// Общая сетка 3D-конвертов и их DOM-кнопок. Центры — доли экрана от левого
// верхнего угла, сторона — доля высоты. Справа остаётся место под винил.
export function recordSlot(index:number,aspect:number):readonly [number,number] {
  const pitch=Math.min(.32,.425/aspect)
  return [.5+(index%3-1)*pitch,.174+Math.floor(index/3)*.257]
}

export function recordSize(aspect:number) {
  return Math.min(.179,.22*aspect)
}

const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(value,max))

// Полное поле клика 44 px выше диска. Сам рисунок ближе к кромке,
// а в низком окне заходит сбоку, чтобы не закрывать подпись верхнего ряда.
export function recordFlipControl(width:number,height:number,index:number) {
  const aspect=width/height
  const side=recordSize(aspect)*height
  const [x,y]=recordSlot(index,aspect)
  const size=44,inset=4,glyph=30
  const top=Math.max(inset,y*height-.53*side-2-size)
  const bottom=top+size
  const labelLeft=x*width-.55*side
  const [,yAbove]=recordSlot(Math.max(0,index-3),aspect)
  const artistFont=clamp(height*.0135,8,10),titleFont=clamp(height*.018,11,14)
  const labelBottom=yAbove*height+.52*side+3 + 1.12*artistFont +
    1.1*titleFont*(side<116 ? 2 : 1) + (height<=520 ? 1 : 8)
  const beside=index>=3 && bottom-glyph/2-11<labelBottom+1
  // Строки центрированы. Оставляем запас до букв, но не до всей ширины подписи.
  const textWidth=Math.max(8.5*titleFont,10.2*artistFont)
  const textLeft=labelLeft+clamp((side*1.10-textWidth)/2,4,10)
  const iconSize=beside ? clamp((textLeft-inset-2)/.90,12,glyph) : glyph
  const corner=x*width-.5*side
  const preferred=corner-iconSize/2+6
  // Сам штрих не доходит до края SVG, в том числе при лёгком покачивании.
  const glyphLeft=beside ? Math.min(preferred,textLeft-.90*iconSize-4.4) : preferred
  const left=clamp(beside ? glyphLeft+iconSize-size : glyphLeft+(iconSize-size)/2,inset,width-size-inset)
  const iconCenterY=size+2-Math.min(iconSize/2,13)
  return {left,top,size,iconSize,iconX:clamp(glyphLeft-left,0,size-iconSize),iconY:iconCenterY-iconSize/2}
}
