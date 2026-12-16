import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { cartPivot, pivotPoint, repairShedSite as shed, shedFront, underCover, yardProps } from '../src/shaft/repairYard.ts'
import { garage } from './garage-fixture.mjs'
import { paper } from '../src/shaft/printAtlas.ts'
import { serviceCourt } from '../src/shaft/layers/serviceCourt.ts'

// The loaded model includes equipment and posters in front of the walls.
const shell=garage.getObjectByName('stone')
const cast = (from, dir, target=garage) => new Raycaster(new Vector3(...from), new Vector3(...dir))
  .intersectObject(target)[0]?.point

test('open bay is walkable all the way to the repair bench', () => {
  const [x,z,width,depth] = shed.bench
  for (const dx of [0, -.48*shed.opening, .48*shed.opening]) {
    for (const y of [.08, .9, 1.7, 2.25]) {
      const first = cast([shed.x+dx,y,shedFront-1], [0,0,1])
      assert.ok(first && first.z >= z-depth/2-.001)
    }
  }
  for (const dx of [0, -.48*width, .48*width]) {
    const top = cast([x+dx,.9,shed.z],[0,0,1],shell)
    assert.ok(top && Math.abs(top.z-(z-depth/2)) < .001)
  }
})

test('repair shed encloses the bench on three sides and under a pitched tin roof', () => {
  const { x,z,width,wall } = shed
  for (const sign of [-1,1]) {
    const side = cast([x,1.7,z],[sign,0,0],shell)
    assert.ok(side && Math.abs(Math.abs(side.x-x)-width/2) <= wall)
    const jamb = cast([x+sign*(shed.opening+.2)/2,1.7,z],[0,0,-1],shell)
    assert.ok(jamb && Math.abs(jamb.z-shedFront) <= wall)
  }
  const front = cast([x,4,shedFront],[0,-1,0])
  const rear = cast([x,4,shed.bench[1]],[0,-1,0])
  assert.ok(front && rear && front.y > rear.y && rear.y > 2.35)
  assert.ok(cast([x,1.7,z],[0,1,0]), 'ceiling must be visible from inside')
})

function details(draw) {
  const group=new Group()
  const kit={metal:new Batch(),photos:new Batch(),posters:new Batch(),paper:new Batch()}
  draw(kit)
  for(const [name,batch] of Object.entries(kit)){
    const material=new MeshBasicMaterial()
    material.name=name
    batch.attach(group,material)
  }
  return group
}

test('Гирлянды выше камеры в прыжке, рабочие столы по сторонам от прохода',()=>{
  const {bulbs}=garage.userData
  assert.ok(bulbs.length>=20 && bulbs.every(([,y])=>y>2.25))
  for (const dx of [-.97,0,.97]) {
    for(const y of [.23,.89,1.66,2.2]){
      const ray=new Raycaster(new Vector3(shed.x+dx,y,shedFront-.24),new Vector3(0,0,1),0,3.54)
      assert.equal(ray.intersectObject(garage).length,0)
    }
  }
  for(const s of [-1,1]){
    const ray=new Raycaster(new Vector3(shed.x,1.5,shed.z-.63),new Vector3(s,0,0))
    const hit=ray.intersectObject(garage)[0]
    assert.ok(hit && hit.distance>1.2 && hit.distance<2)
  }
})

test('У доски объявлений читаемая сторона обращена во двор',()=>{
  const yard=details(serviceCourt)
  const [x,z]=yardProps.board
  const side=new Raycaster(new Vector3(x+1.6,2.15,z),new Vector3(-1,0,0),0,2)
  const hit=side.intersectObject(yard)[0]
  assert.ok(hit && hit.object===yard.children[2] && hit.point.x>x)
  const top=new Raycaster(new Vector3(x,10,z),new Vector3(0,-1,0))
  assert.ok(top.intersectObject(yard)[0].point.y<2.6)
})

test('На верстаке свисает ветошь, обрезки за домом лежат на штабеле и не торчат в проход',()=>{
  const [x,z,,depth]=shed.bench
  const edge=z-depth/2
  const front=new Raycaster(new Vector3(x-.88,.84,edge-.25),new Vector3(0,0,1),0,.25)
  const cloth=front.intersectObject(garage)[0]
  assert.ok(cloth && cloth.distance>.19,'Ветошь должна оставаться у кромки верстака')

  const yard=details(serviceCourt)
  const [u,v,w,d]=yardProps.timber
  const above=new Raycaster(new Vector3(u,1.65,v),new Vector3(0,-1,0),0,.53)
  assert.ok(above.intersectObject(yard).length,'На штабеле нет обрезков')
  for(const height of [.13,.65,1.16,1.48]){
    const along=new Raycaster(new Vector3(u-w/2,height,v+d/2+.1),new Vector3(1,0,0),0,w)
    assert.equal(along.intersectObject(yard).length,0)
  }
})

test('У торцевого окна отдельный щит, над объявлениями и рабочими местами крыши',()=>{
  const yard=details(serviceCourt)
  const {board,compressor,auger,sawhorses,cabinet}=yardProps
  assert.ok(cabinet && cabinet[0]>29.6 && cabinet[1]+cabinet[3]/2<1.32)
  const face=board[0]+board[2]/2
  const notices=[-1.42,0,1.42].map(dz=>[face+.6,board[1]+dz])
  for(const [x,z] of [...notices,compressor,auger,sawhorses,cabinet]){
    assert.ok(underCover(x,z),'Прыжок под навесом не ограничен: '+[x,z])
    const ray=new Raycaster(new Vector3(x,4,z),new Vector3(0,-1,0))
    const y=ray.intersectObject(yard)[0]?.point.y
    assert.ok(y>2.31 && y<2.96, 'Нет навеса над '+[x,z]+', y='+y)
  }
  // Перед стендом остаётся открытое место для чтения, без невидимого потолка.
  for(const dz of [-1.25,0,1.25]) {
    const x=face+1, z=board[1]+dz
    assert.equal(underCover(x,z),false)
    const open=new Raycaster(new Vector3(x,4,z),new Vector3(0,-1,0),0,1.8)
    assert.equal(open.intersectObject(yard).length,0)
  }
  const screen=new Raycaster(new Vector3(cabinet[0]+1.5,1.32,cabinet[1]),new Vector3(-1,0,0))
  assert.equal(screen.intersectObject(yard)[0]?.object.material.name,'paper')
})

test('Один навес за домом укрывает станки и стол, тележка и ящик на открытом воздухе',()=>{
  const yard=details(serviceCourt)
  const {diagnostics,boxes,compressor,auger,sawhorses}=yardProps
  for(const item of [compressor,auger,sawhorses]){
    const [x,z,w,d]=item
    for(const s of [-1,1]) for(const t of [-1,1]){
      const px=x+s*w/2,pz=z+t*d/2
      assert.ok(px>20.48 && px<29.52)
      assert.ok(underCover(px,pz),'Открытый угол: '+[px,pz])
      const ray=new Raycaster(new Vector3(px,4,pz),new Vector3(0,-1,0),0,1.69)
      assert.ok(ray.intersectObject(yard).length,'Нет крыши над углом: '+[px,pz])
    }
  }
  for(const x of [23.8,25,26.2]) assert.equal(underCover(x,-1.62),false)
  for(const [x,z] of [diagnostics,boxes,[18.59,5.04],[20.16,5.4]]){
    assert.equal(underCover(x,z),false)
    assert.equal(new Raycaster(new Vector3(x,4,z),new Vector3(0,-1,0),0,1.85).intersectObject(yard).length,0)
  }
  const [faceX]=pivotPoint(cartPivot,cartPivot.x,cartPivot.z-.4)
  assert.ok(faceX<cartPivot.x)
})

test('За гаражом проход между стеной и краем настила свободен',()=>{
  const yard=details(serviceCourt)
  for(const x of [16.51,17.35,17.925,18.55]){
    assert.equal(cast([x,3,4.99],[0,-1,0],yard),undefined)
  }
})

test('Оба объявления и два постера видны на стенде, восьмиугольный знак закреплён на дверце',()=>{
  const yard=details(serviceCourt)
  const [x,z]=yardProps.board
  const [cx,cz]=yardProps.cabinet
  function check(u,y,v,rect){
    const ray=new Raycaster(new Vector3(u+1.6,y,v),new Vector3(-1,0,0))
    const [hit]=ray.intersectObject(yard)
    assert.ok(hit && hit.object.material.name==='paper')
    const [l,t,r,b]=rect
    const a=hit.uv.x*1024,h=(1-hit.uv.y)*1024
    assert.ok(a>l && a<r && h>t && h<b)
  }
  check(x,1.47,z,paper.skates)
  check(x,.847,z,paper.free)
  check(x,1.28,z+1.07,paper.portrait)
  check(x,1.36,z-1.08,paper.forgiveness)
  check(cx,1.345,cz,paper.stop)
  const corner=new Raycaster(new Vector3(cx+1.6,1.65,cz+.304),new Vector3(-1,0,0))
  assert.equal(corner.intersectObject(yard)[0]?.object.material.name,'photos')
})
