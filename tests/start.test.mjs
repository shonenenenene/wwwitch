import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

test('Drone UI: localised live acquisition, separate unit ID and independent engineer access', async t => {
  const vite = await createServer({
    configFile: false, appType: 'custom',
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  t.after(() => vite.close())
  const { Start } = await vite.ssrLoadModule('/src/intro/Start.tsx')
  const { LanguageContext } = await vite.ssrLoadModule('/src/i18n.ts')

  for (const [lang, system, id, search, lock, offline, land, card, skip] of [
    ['ru','КОНТУР','ФЛОРА-81','Поиск сигнала','Обнаружены признаки жизни','3D-сцена недоступна','Высадка','ОТКРЫТЬ КАРТОЧКУ ИНЖЕНЕРА СЕКТОРА','Пропустить подлёт'],
    ['en','CONTOUR','FLORA-81','Searching for signal','Life signs detected','3D scene unavailable','Deploy','OPEN SECTOR ENGINEER CARD','Skip approach'],
  ]) {
    for (const [ready,found,failed,repeat] of [
      [false,false,false,false],[true,false,false,false],[true,true,false,false],
      [true,true,false,true],[false,false,true,false],[true,true,true,true],
    ]) {
      const make = () => {}
      const html = renderToStaticMarkup(h(LanguageContext.Provider,{value:lang},
        h(Start,{ready,found,failed,skip:repeat ? make : undefined,resume:make,deploy:make})))
      const buttons = (html.match(/<button\b[^>]*>.*?<\/button>/gs) ?? [])
      const find = text => buttons.find(btn=>btn.includes('>'+text+'<'))
      assert.match(html,new RegExp('>'+system+'<'))
      assert.match(html,new RegExp('data-drone-id=""[^>]*>'+id+'<'))
      const status = html.match(/<([\w]+)[^>]*role="status"[^>]*>(.*?)<\/\1>/s)?.[2]
      assert.ok(status?.includes(failed ? offline : found ? lock : search), html)
      assert.doesNotMatch(status,/ФЛОРА|FLORA|11|81|Target:/i)
      assert.equal(status.includes('data-signal-fade'),!failed)
      assert.ok(!find(card)?.includes('disabled=') && find(card), 'card works in all states')
      assert.equal(!!find(land),!failed)
      if(!failed) assert.equal(find(land).includes('disabled='),!ready)
      assert.equal(find(skip),undefined)
      assert.match(find(card), /viewBox="0 0 64 108"/);
      assert.match(find(card), /data-dossier-pencil/);
      assert.match(find(card), /data-engineer-helmet/);
      assert.match(find(card), /data-engineer-silhouette/);
      assert.match(find(card), /<svg[^>]*data-dossier-portrait[^>]*aria-hidden="true"/);
      if(!failed) assert.doesNotMatch(find(land), /<(?:svg|circle)\b/, 'deploy is a label without an arrow or dial')
      const tracker = html.match(/<div[^>]*data-life-tracker=""[^>]*>(.*?)<\/div>/s)?.[1]
      assert.equal(!!tracker,!failed)
      if(tracker) {
        assert.match(tracker,/M1 15V1h14M85 1h14v14M99 85v14H85M15 99H1V85/)
        assert.doesNotMatch(tracker,/ФЛОРА|FLORA|Target:/i)
        assert.equal(tracker.includes('data-life-lock'),found)
      }
      for(const field of ['altitude','heading','signal']) assert.equal(html.includes('data-readout="'+field+'"'),!failed)
      if(lang==='en') assert.doesNotMatch(html,/[А-Яа-яЁё]/u)
    }
  }
})
