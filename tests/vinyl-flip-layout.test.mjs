import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { recordFlipControl, recordSize, recordSlot } from '../src/shaft/vinylPickerLayout.ts'

const gardenGatesSlot=6 // Garden Gates в нижней левой ячейке, под dj uber eat
const sizes=[[1440,900],[1280,720],[1280,625],[1920,1080],[1280,400],[840,1050],[768,1024],[390,844],[320,568],[320,400]]
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n))

test('Жест 44×44 рядом с углом Garden Gates и не перехватывает конверт или выдвинутый диск B',()=>{
  for(const [w,h] of sizes){
    const aspect=w/h,side=recordSize(aspect)*h
    const [cx,cy]=recordSlot(gardenGatesSlot,aspect)
    const control=recordFlipControl(w,h,gardenGatesSlot)
    const cornerX=cx*w-.5*side, cornerY=cy*h-.5*side
    assert.equal(control.size,44,[w,h])
    assert.ok(control.left>=4 && control.left+control.size<=w-4,[w,h])
    assert.ok(control.top>=4 && control.top+control.size<=h-4,[w,h])
    // Диск и его прозрачная цель ниже: поворот имеет отдельную область ввода.
    assert.ok(control.top+control.size<=cy*h-side*.53-2,[w,h])
    assert.ok(control.iconX>=0 && control.iconX+control.iconSize<=control.size,[w,h])
    // Нижние 4 px пустого поля SVG могут выступать за прозрачную кнопку.
    assert.ok(control.iconY>=0 && control.iconY+control.iconSize<=control.size+4,[w,h])
    const iconX=control.left+control.iconX+control.iconSize/2
    const iconY=control.top+control.iconY+control.iconSize/2
    assert.ok(Math.hypot(iconX-cornerX,iconY-cornerY)<=38,[w,h])
    assert.ok(iconY<cornerY,[w,h])
  }
})

test('Верхний левый угол остаётся рядом, но значок не накрывает подпись над Garden Gates даже в узком или низком окне',()=>{
  for(const [w,h] of sizes){
    const aspect=w/h,side=recordSize(aspect)*h
    const [cx,cy]=recordSlot(gardenGatesSlot-3,aspect)
    const labelLeft=cx*w-.55*side
    const labelTop=cy*h+.52*side+3
    const artist=1.12*clamp(h*.0135,8,10)
    const title=1.1*clamp(h*.018,11,14)
    const labelBottom=labelTop+artist+title*(side<116 ? 2 : 1)+(h<=520 ? 1 : 8)
    const control=recordFlipControl(w,h,gardenGatesSlot)
    const iconLeft=control.left+control.iconX, iconTop=control.top+control.iconY
    // Буквы центрированы; достаточно не заступить на них штрихами,
    // даже если пустые пиксели вокруг круговой стрелки заходят на контейнер подписи.
    const likelyTextWidth=Math.max(8.5*clamp(h*.018,11,14),10.2*clamp(h*.0135,8,10))
    const textLeft=labelLeft+clamp((side*1.10-likelyTextWidth)/2,4,10)
    assert.ok(iconLeft+control.iconSize*.89<=textLeft-1 || iconTop>=labelBottom+1,[w,h])
  }
})

test('Стрелка 30 px сдвинута чуть левее, высота относительно конверта не меняется',()=>{
  for(const [w,h,oldX,oldY] of [[1280,625,310.44375,197.08125],[1280,720,260.716,229.0136],[390,844,37.3,305.29]]){
    const control=recordFlipControl(w,h,gardenGatesSlot)
    const x=control.left+control.iconX+control.iconSize/2
    const y=control.top+control.iconY+control.iconSize/2
    assert.equal(control.iconSize,30,[w,h])
    assert.ok(oldX-x>=3 && oldX-x<=5,[w,h])
    assert.ok(Math.abs(y-(oldY+.257*h))<1,[w,h])
  }
})

test('the flip click spin suspends the hover rocking without changing its direction',()=>{
  const css = readFileSync(new URL('../src/RecordPicker.module.css', import.meta.url),'utf8')
  const component = readFileSync(new URL('../src/RecordPicker.tsx', import.meta.url),'utf8')
  assert.match(css,/\.flipSide\[data-spinning=true\][^\{]*\.flipGlyph\s*\{[^}]*animation-play-state:\s*paused/)
  assert.match(component,/setFlipTurns\(turns\s*=>\s*turns\s*\+\s*1\)/)
  assert.match(component,/onTransitionRun=/)
  assert.match(component,/onTransitionEnd=/)
})
