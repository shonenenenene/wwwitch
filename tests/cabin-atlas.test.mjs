import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const source = path => readFileSync(new URL('../src/'+path,import.meta.url),'utf8')

test('Атлас вагончика включается в чанк и декодируется до создания текстуры', () => {
  const cabin = source('shaft/cabin/index.ts')
  const scene = source('components/Scene/Scene.tsx')
  assert.ok(cabin.includes("from './surfaces.webp?inline'"),'WebP не должен быть отдельным запросом на Vercel')
  assert.match(cabin,/const\s+(\w+)\s*=\s*new ImageLoader\(\)\s*const\s+\[surfaces,paper(?:,\w+)*\]\s*=\s*await Promise\.all\(\[\s*\1\.loadAsync\(atlasUrl\),\s*\1\.loadAsync\(paperUrl\)/,
    'Оба обязательных изображения загружаются до создания текстур')
  assert.ok(cabin.includes('new Texture(image)'),'Текстура получает загруженное изображение')
  const compact = scene.replace(/\s+/g,'')
  assert.match(compact,/use\(\(?yardAssets\?\?=Promise\.all\(\[loadCabinAtlas\(\),loadGarage\(\),loadCabinModel\(\),loadPortraits\(\)\]\)\)\)?/)
  assert.match(compact,/buildShaft\(cabinImage,garage,room,portraits\)/)
  assert.match(source('shaft/architecture.ts'),/yardMaterials\(mats\.lighting,cabin\.material\.map!,paper,model\.clockPortrait,model\.bookPortrait\)/)
  const garage=source('shaft/garage.ts')
  assert.ok(garage.includes("from './layers/bookPortrait.jpg?inline'"))
  assert.ok(garage.includes('new ImageLoader().loadAsync(bookUrl)'))
})
