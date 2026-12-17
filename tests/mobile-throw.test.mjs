import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const here=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const panel=here('src/shaft/DarkPanel.tsx')
const scene=here('src/components/Scene/Scene.tsx')
const css=here('src/App.module.css')

test('Летящий светоч заменяет текст, круг сужается от реального заряда',()=>{
  assert.match(panel,/<svg[^>]*aria-hidden="true"/)
  assert.doesNotMatch(panel,/<small|>Бросить<\/span>/)
  assert.match(panel,/className=\{s\.throwPulse\}/)
  assert.match(panel,/2\.08\s*-\s*1\.08\s*\*\s*state\.charge/)
  const pulse=css.match(/\.throwPulse\s*\{([^}]+)\}/)?.[1]
  assert.match(pulse,/background:\s*#ffc29b/)
  assert.doesNotMatch(pulse,/\bborder:/)
  assert.match(css,/\.throwPulse\s*\{\s*opacity:\s*\.12\s*\}/)
  assert.match(css,/\.darkTouch button\s*\{[^}]*border-radius:\s*50%/s)
  assert.match(panel,/state\.charge/)
  assert.match(scene,/charge:\s*darkInput\.holding\s*\?\s*Math\.floor\(gear\.charge/)
})

test('У мобильного броска отдельный палец и отступ от прыжка, включая альбомный режим',()=>{
  assert.match(panel,/pointer\.current\s*!==\s*ev\.pointerId/)
  assert.match(panel,/onPointerCancel/)
  assert.match(css,/--throw-gap:\s*(?:2[4-9]|[3-9]\d)px/)
  assert.match(css,/bottom:\s*calc\([^;\n]+var\(--throw-gap\)\)/)
  assert.doesNotMatch(css,/\.darkTouch\s*\{\s*right:calc\(var\(--edge\) \+ 77px\)/)
})