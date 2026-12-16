import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const source = path => readFileSync(new URL('../src/'+path,import.meta.url),'utf8')

test('Атлас вагончика включается в чанк и декодируется до создания текстуры', () => {
  const cabin = source('shaft/cabin/index.ts')
  const scene = source('components/Scene/Scene.tsx')
  assert.ok(cabin.includes("from './surfaces.webp?inline'"),'WebP не должен быть отдельным запросом на Vercel')
  assert.ok(cabin.includes('new ImageLoader().loadAsync(atlasUrl)'),'Атлас должен дождаться загрузки изображения')
  assert.ok(cabin.includes('new ImageLoader().loadAsync(paperUrl)'))
  assert.ok(cabin.includes('new Texture(image)'),'Текстура получает загруженное изображение')
  assert.match(scene,/use\(yardAssets \?\?= Promise\.all\(\[loadCabinAtlas\(\),loadGarage\(\),loadCabinModel\(\)\]\)\)/)
  assert.match(scene,/buildShaft\(cabinImage,garage,room\)/)
  assert.match(source('shaft/architecture.ts'),/yardMaterials\(mats\.lighting,cabin\.material\.map!,paper\)/)
})
