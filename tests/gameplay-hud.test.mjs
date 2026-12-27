import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8')
const hudStyles = readFileSync(new URL('../src/App.module.css', import.meta.url), 'utf8')

test('gameplay omits the keyboard legend while retaining movement and contextual UI', () => {
  assert.doesNotMatch(app, /WASD · Движение|s\.hints/)
  assert.doesNotMatch(hudStyles, /\.hints\b/)
  assert.match(app, /<Controls input=\{input\} touch=\{touch && !inCurrent && !watchingLance\}/)
  assert.match(app, /className=\{holdingBroom \|\| item==='rolling' \? s\.equipmentControls : s\.interact\}/)
  assert.match(hudStyles, /\.equipmentControls\s*\{[^}]*left:\s*var\(--control-left\)/s)
  assert.match(hudStyles, /\.equipmentControls button\s*\{[^}]*background:\s*transparent/s)
  assert.match(app, /open\('controls'\)/)
})

test('the blower shows two hold commands in lightweight type, without a short-press drop prompt',()=>{
  assert.match(app,/tap=\{holdingBlower\s*\?\s*undefined\s*:\s*prompts\[item\]\}/)
  assert.match(app,/Удерживать ЛКМ/)
  assert.match(hudStyles,/\.equipmentControls\s*\{[^}]*font:\s*300\b/s)
})
