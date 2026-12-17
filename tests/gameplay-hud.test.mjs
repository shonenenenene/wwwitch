import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8')
const hudStyles = readFileSync(new URL('../src/App.module.css', import.meta.url), 'utf8')

test('gameplay omits the keyboard legend while retaining movement and contextual UI', () => {
  assert.doesNotMatch(app, /WASD · Движение|s\.hints/)
  assert.doesNotMatch(hudStyles, /\.hints\b/)
  assert.match(app, /<Controls input=\{input\} touch=\{touch\}/)
  assert.match(app, /className=\{s\.interact\}/)
  assert.match(app, /open\('controls'\)/)
})
