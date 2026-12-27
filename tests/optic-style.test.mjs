import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8')
const fonts = readFileSync(new URL('../src/styles/fonts.css', import.meta.url), 'utf8')
const font = name => readFileSync(new URL('../public/fonts/' + name, import.meta.url))

test('reading face loads local variable Latin and Russian WOFF2; instruments keep the Mono face', () => {
  assert.ok(css.includes("@import './fonts.css'"))
  const faces = [...fonts.matchAll(/@font-face\s*\{([^}]+)\}/g)].map(m => m[1])
  for (const [family, stem] of [['IBM Plex Sans', 'ibm-plex-sans'], ['IBM Plex Mono', 'ibm-plex-mono']]) {
    const local = faces.filter(f => f.includes("font-family: '" + family + "'"))
    for (const script of ['latin', 'cyrillic']) {
      const face = local.find(f => f.includes(stem + '-' + script + '-'))
      assert.ok(face, family + ' ' + script)
      assert.match(face, /font-display:\s*swap/)
      const file = face.match(/url\('\/fonts\/([^']+\.woff2)'\)/)?.[1]
      assert.ok(file, 'local file URL')
      const data = font(file)
      assert.equal(data.toString('ascii', 0, 4), 'wOF2')
      assert.equal(data.readUInt32BE(8), data.length, 'complete WOFF2')
      if (family.endsWith('Sans')) assert.match(face, /font-weight:\s*100 700/)
      if (script === 'cyrillic') assert.match(face, /U\+0400-045F/)
    }
  }
  assert.match(font('IBM-Plex-Sans-LICENSE.txt').toString('utf8'), /SIL OPEN FONT LICENSE/i)
})

test('optical screen acquisition is transient, non-interactive and optional', () => {
  const duration = Number(css.match(/--optic-transition:\s*(\d+)ms/)?.[1])
  assert.ok(duration >= 180 && duration <= 250)
  assert.match(css, /\[data-optic-enter\]::after\s*\{[^}]*pointer-events:\s*none/s)
  assert.match(css, /prefers-reduced-motion:\s*no-preference[^]*?\[data-optic-enter\]/)
  assert.match(css, /prefers-reduced-motion:\s*reduce[^]*?animation:\s*none/)
})
