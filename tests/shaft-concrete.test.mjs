import test from 'node:test'
import assert from 'node:assert/strict'
import { shaftConcretePixels } from '../src/shaft/shaftConcrete.ts'

test('Смесь пор, зерна и высолов даёт нейтральную бетонную фактуру без внешнего файла', () => {
  const size=128, raster=shaftConcretePixels(size)
  assert.equal(raster.length,size*size*4)
  assert.deepEqual(raster,shaftConcretePixels(size))
  const levels=new Set()
  for(let i=0;i<raster.length;i+=4){
    assert.equal(raster[i+3],255)
    assert.ok(Math.abs(raster[i]-raster[i+1])<=6 && Math.abs(raster[i+1]-raster[i+2])<=6)
    levels.add(raster[i])
  }
  assert.ok(levels.size>40)
})

test('Текстура зациклена по двум осям и не оставляет полос на повторе',()=>{
  const size=128, r=shaftConcretePixels(size)
  const pixel=(x,y)=>r[(x+y*size)*4]
  let seam=0, near=0
  for(let i=0;i<size;i++){
    seam+=Math.abs(pixel(0,i)-pixel(size-1,i))+Math.abs(pixel(i,0)-pixel(i,size-1))
    near+=Math.abs(pixel(0,i)-pixel(1,i))+Math.abs(pixel(i,0)-pixel(i,1))
  }
  assert.ok(seam<near*1.35)
})
