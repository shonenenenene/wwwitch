import test from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Vector3 } from 'three'
import { pickerVinyl, vinyl, vinylSide } from '../src/shaft/vinyl.ts'
import { paintRecord, paintSleeve, recordDisplay } from '../src/shaft/layers/recordPrint.ts'
import { recordShelfSlot } from '../src/shaft/recordShelf.ts'
import { garage } from './garage-fixture.mjs'
import { receiver } from '../src/shaft/repairYard.ts'

function observe(){
  const ink=[],text=[],pictures=[],arcs=[],stops=[]
  const ctx=new Proxy({
    fillText:value=>text.push(value),
    arc:(...args)=>arcs.push(args),
    createLinearGradient:()=>({addColorStop:(_offset,colour)=>stops.push(colour)}),
    fill:()=>ink.push(ctx.fillStyle),
    fillRect:()=>ink.push(ctx.fillStyle),
    drawImage:(image,...coords)=>pictures.push({image,coords}),
  },{get:(target,key)=>target[key]??(()=>{})})
  return {ctx,ink,text,pictures,arcs,stops}
}

test('Девять конвертов стоят на сохранившейся полке; в GLB нет неподвижных копий',()=>{
  const front=new Vector3(1,0,0),down=new Vector3(0,-1,0)
  const {x,z}=receiver
  const lip=new Raycaster(new Vector3(x-.62,1.204,z),front).intersectObject(garage)[0]
  assert.equal(lip.object.name,'metal')
  assert.ok(Math.abs(lip.point.x-x-.096)<.005)
  for(const [i] of vinyl.entries()){
    const [u,y,v]=recordShelfSlot(i)
    const top=new Raycaster(new Vector3(u,y+.19,v),down).intersectObject(garage)[0]
    assert.equal(top.object.name,'metal')
    assert.ok(Math.abs(top.point.y-(y-.155))<.002,'Слот '+(i+1)+' должен опираться на полку')
  }
})

test('Остались только сохранившиеся строки в исходном регистре. Бумага с каждым пропуском ветше',()=>{
  const wear=[]
  for(const rec of vinyl){
    const {ctx,ink,text}=observe()
    paintRecord(ctx,rec)
    assert.ok(ink.includes(rec.colour))
    for(const s of [rec.artist,rec.title].filter(Boolean))assert.ok(text.includes(s),s)
    assert.ok(!text.some(t=>/unknown|без подписи|неизвестен|неизвестно/i.test(t)))
    if(rec.wear===2)assert.deepEqual(text,[])
    wear[rec.wear]??=ink.length
  }
  assert.ok(wear[0]<wear[1] && wear[1]<wear[2])
})

test('Только picture disc получает рисунок на всю поверхность. Пустой диск не подписан',()=>{
  const photo={naturalWidth:480,naturalHeight:320}
  for(const rec of [null,...vinyl]){
    const {ctx,text,pictures}=observe()
    paintRecord(ctx,rec,photo)
    if(!rec)assert.deepEqual(text,[])
    if(rec?.id!=='04')assert.deepEqual(pictures,[])
    else{
      assert.equal(pictures[0].image,photo)
      assert.deepEqual(pictures[0].coords.slice(0,4),[80,0,320,320])
      assert.ok(pictures[0].coords.at(-1)>290)
    }
  }
})

test('Атлас не загружает обложки, а запоздалый рисунок диска не подменит другую пластинку',t=>{
  const {ctx,text,pictures}=observe()
  const images=[]
  const texture={image:{getContext:()=>ctx},version:0,set needsUpdate(dirty){if(dirty)this.version++}}
  globalThis.Image=class{
    constructor(){images.push(this)}
    complete=false
    naturalWidth=0
    naturalHeight=0
  }
  t.after(()=>delete globalThis.Image)
  const tick=recordDisplay(texture)
  const special={...vinyl[3],sleeveArt:'/sleeve.webp',discArt:'/disc.webp'}
  tick(special)
  assert.ok(text.includes(special.artist))
  assert.deepEqual(images.map(img=>img.src),['/disc.webp'])
  const initial=texture.version
  tick(special)
  assert.equal(texture.version,initial)
  tick(vinyl[1])
  const changed=texture.version
  assert.ok(changed>initial)
  const load=img=>Object.assign(img,{complete:true,naturalHeight:500,naturalWidth:500})
  load(images[0])
  tick(vinyl[1])
  assert.equal(texture.version,changed)
  assert.equal(pictures.length,0)
  assert.equal(images.length,1)
  tick(special)
  load(images[1])
  tick(special)
  assert.deepEqual(pictures.map(p=>p.image.src),['/disc.webp'])
  const stable=texture.version
  for(let i=0;i<60;i++)tick(special)
  assert.equal(texture.version,stable)
  tick(null)
  assert.ok(texture.version>stable)
  assert.equal(images.length,2)
})

test('Фото не растягивается, потёртости повторяются и растут с утратой подписей',()=>{
  const photo={naturalWidth:512,naturalHeight:288}
  const marks=[]
  for(const rec of [vinyl[0],vinyl[7],vinyl[8]]){
    const {ctx,ink,text,pictures}=observe()
    paintSleeve(ctx,rec,photo,384)
    assert.equal(pictures.length,1)
    assert.equal(pictures[0].image,photo)
    const [x,y,w,h,,,dw,dh]=pictures[0].coords
    assert.deepEqual([x,y,w,h],rec.id==='09' ? [112,0,288,288] : [0,0,512,288])
    assert.equal(dw/dh,w/h)
    assert.ok(!text.some(t=>/unknown|без подписи|неизвестен|неизвестно/i.test(t)))
    const repeat=observe()
    paintSleeve(repeat.ctx,rec,photo,384)
    assert.deepEqual(ink,repeat.ink)
    marks.push(ink.length)
  }
  assert.ok(marks[0]<marks[1] && marks[1]<marks[2])
})

const helpingHand=vinylSide(vinyl[3],'B')

test('Сторона B имеет самостоятельную печать, канавки и светлую этикетку, без фотографии',()=>{
  const {ctx,text,pictures,arcs,stops}=observe()
  paintRecord(ctx,{...helpingHand,picture:true},{naturalWidth:480,naturalHeight:320})
  assert.deepEqual(pictures,[])
  assert.ok(text.includes('Helping Hand') && text.includes('B') && !text.includes('A'))
  assert.ok(text.includes('07') && !text.includes('04'), 'Номер конверта после перестановки')
  assert.ok(stops.length>=3,'У стороны B свой цветной рисунок по площади диска')
  assert.ok(arcs.filter(([x,y,r,a,b])=>x===0 && y===0 && r>54 && a===0 && b===Math.PI*2).length>=20)
})

test('При перевороте Garden Gates проигрыватель перерисовывает B без старой фотографии A или загрузки обложки',t=>{
  const {ctx,text,pictures}=observe()
  const urls=[]
  globalThis.Image=class{
    complete=true
    naturalWidth=320
    naturalHeight=320
    set src(url){urls.push(url)}
  }
  t.after(()=>delete globalThis.Image)
  let paints=0
  const tick=recordDisplay({image:{getContext:()=>ctx},set needsUpdate(value){paints+=Number(value)}})
  tick(vinyl[3])
  assert.equal(pictures.length,1)
  tick(helpingHand)
  assert.ok(text.includes('B') && text.includes('Helping Hand'))
  assert.deepEqual(urls,[vinyl[3].discArt])
  assert.equal(pictures.length,1)
  assert.equal(paints,2)
  tick(helpingHand)
  assert.equal(paints,2)
  tick(vinyl[3])
  assert.equal(pictures.length,2)
})

test('До загрузки изображения обратная сторона конверта подписана B',()=>{
  const {ctx,text,pictures}=observe()
  paintSleeve(ctx,helpingHand,null,384)
  assert.ok(text.includes('B') && !text.includes('A'))
  assert.deepEqual(pictures,[])
})

test('№02 подписана «панус кнудсон» на настоящей этикетке диска, а трек сохранён',()=>{
  const {ctx,text}=observe()
  paintRecord(ctx,vinyl[0])
  assert.ok(text.includes('панус кнудсон'))
  assert.ok(text.includes('самокат альтушка'))
  assert.ok(!text.includes('анус кнудсон'))
})

test('Фото на видимых конвертах 03, 04, 06, 09 заполняют обложку без полей и растяжения',()=>{
  const focalTops=new Map([[3,48],[4,40],[6,72],[9,64]])
  assert.deepEqual([...focalTops.keys()].map(n=>pickerVinyl[n-1].id),['02','03','07','09'])
  const photo={naturalWidth:384,naturalHeight:512}
  for(const [i,record] of pickerVinyl.entries()){
    const {ctx,pictures}=observe()
    paintSleeve(ctx,record,photo,384)
    const [sx,sy,sw,sh,dx,dy,dw,dh]=pictures[0].coords
    if(focalTops.has(i+1)){
      assert.deepEqual([sx,sy,sw,sh],[0,focalTops.get(i+1),384,384])
      assert.deepEqual([dx,dy,dw,dh],[-46,-46,92,92])
    }else{
      assert.deepEqual([sx,sy,sw,sh],[0,0,384,512])
      assert.ok(Math.abs(dw/dh-.75)<1e-8 && dw<92)
    }
  }
})
