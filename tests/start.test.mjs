import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { displayName } from '../src/profile.ts'

test('Пульт дрона остаётся на экране с первого кадра, без WebGL ведёт в резюме', async t => {
  // У Vite берём только преобразование TSX и CSS Modules, без порта и наблюдения за файлами.
  const vite = await createServer({
    configFile: false, appType: 'custom',
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  t.after(() => vite.close())
  const { Start } = await vite.ssrLoadModule('/src/intro/Start.tsx')
  for (const [ready, found, failed] of [
    [false, false, false], [true, false, false], [true, true, false],
    [false, false, true], [true, true, true],
  ]) {
    const html = renderToStaticMarkup(createElement(Start, { ready, found, failed }))
    assert.ok(html.includes(`>${displayName}</h1>`))
    assert.match(html, /role="status"/)
    assert.ok(html.includes(failed ? '3D-сцена недоступна' : found ? 'Обнаружены признаки жизни' : 'Поиск сигнала'))
    assert.equal(html.includes('data-life-tracker'), !failed)
    if (!failed) {
      const tracker = html.match(/data-life-tracker[^>]*>\s*<svg[^>]*>(.*?)<\/svg>/s)[1]
      assert.equal(tracker.match(/<path\b/g)?.length, 1)
      assert.match(tracker, /d="M1 15V1h14M85 1h14v14M99 85v14H85M15 99H1V85"/)
    }
    assert.equal(html.includes('data-life-lock'), found && !failed)
    assert.equal(html.match(/<button\b/g)?.length, 1)
    assert.equal(html.includes('Высадить робота'), !failed)
    assert.equal(html.includes('Открыть резюме'), failed)
    assert.equal(html.includes('disabled='), !ready && !failed)
  }
  const { LanguageContext } = await vite.ssrLoadModule('/src/i18n.ts')
  for(const [found,failed,signal] of [
    [false,false,'Searching for signal'],[true,false,'Target: FLORA-11'],[false,true,'3D scene unavailable'],
  ]){
    const html=renderToStaticMarkup(createElement(LanguageContext.Provider,{value:'en'},
      createElement(Start,{ready:true,found,failed})))
    assert.ok(html.includes(signal));assert.ok(html.includes('4 years of experience'))
    assert.ok(html.includes(failed ? 'Open résumé' : 'Deploy robot'))
    assert.equal(html.includes('Life signs detected'),found && !failed)
    assert.doesNotMatch(html,/[А-Яа-яЁё]/u)
  }
})
