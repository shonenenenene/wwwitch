import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { jobs, links, records } from '../src/profile.ts'

test('dossier and contacts share full-screen shell without exposing the archived report', async t => {
  const vite = await createServer({
    configFile:false, appType:'custom',
    server:{middlewareMode:true,hmr:false,watch:null}, optimizeDeps:{noDiscovery:true},
  })
  t.after(() => vite.close())
  const { Sheet } = await vite.ssrLoadModule('/src/Sheet.tsx')
  const { LanguageContext } = await vite.ssrLoadModule('/src/i18n.ts')
  const fn = () => {}
  for(const [language,title,contact,copy,open,titleJump] of [
    ['ru','Карточка Сектор-инженера','Контакты','Скопировать','Открыть','Разделы резюме'],
    ['en','Sector Engineer Card','Contacts','Copy','Open','Résumé sections'],
  ]) {
    const render=page=>renderToStaticMarkup(h(LanguageContext.Provider,{value:language},
      h(Sheet,{page,touch:false,paused:false,inWorld:false,navigate:fn,play:fn,close:fn})))
    for(const page of ['resume','contacts']){
      const sheet=render(page)
      assert.ok(sheet.includes('data-dossier=""') && sheet.includes(title))
      assert.ok(sheet.includes(contact) && sheet.includes(titleJump))
      assert.ok(sheet.includes('lang="ru"'))
      assert.ok(sheet.includes(language==='ru'?'href="/resume/"':'href="/resume/en/"'))
      assert.ok(sheet.includes('href="/resume-'+language+'.pdf"'))
      assert.doesNotMatch(sheet,/Посмотреть (?:отчёт|запись)|Play (?:report|recording)/)
      for(const [,label,href] of links){
        assert.ok(sheet.includes(href),'full address and navigation')
        assert.ok(sheet.includes(label),'contact handle still identified')
      }
      assert.equal(sheet.match(new RegExp('>'+copy+'<','g'))?.length,links.length)
      assert.equal(sheet.match(new RegExp('>'+open+'<','g'))?.length,links.length)
      for(const text of [...jobs.map(j=>j[3]),...records.map(r=>r.text)]) assert.ok(sheet.includes(text))
      assert.ok(sheet.includes('Локобаскет') && sheet.includes('Донской ломбард'))
    }
    const desk=render('desk')
    assert.ok(desk.includes(title))
    assert.ok(desk.includes(language==='ru'?'Ушёл за водой':'Gone to get more'))
    assert.doesNotMatch(desk,/Посмотреть (?:отчёт|запись)|Play (?:report|recording)/)
    assert.ok(render('report').includes(language==='ru'?'Архив смен':'Shift archive'))
  }
})
