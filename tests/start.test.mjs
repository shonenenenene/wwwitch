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
    ['ru','КОНТУР','ФЛОРА-81','Поиск сигнала','Обнаружены признаки жизни','3D-сцена недоступна','Высадка','Карточка инженера','Пропустить подлёт'],
    ['en','CONTOUR','FLORA-81','Searching for signal','Life signs detected','3D scene unavailable','Deploy','Engineer card','Skip approach'],
  ]) {
    const render = props => renderToStaticMarkup(h(LanguageContext.Provider,{value:lang},
      h(Start,{resume:()=>{},deploy:()=>{},...props})))
    for (const [stage,ru,en] of [
      ['module','Загрузка системы','Loading system'],
      ['assets','Загрузка сектора','Loading sector'],
      ['optics','Калибровка оптики','Calibrating optics'],
    ]) {
      const html = render({stage,found:false})
      assert.match(html,new RegExp('role="status" data-loading="'+stage+'"><span>'+(lang==='ru'?ru:en)))
      const button = html.match(/<button[^>]*data-start-dossier=""[^>]*>.*?<\/button>/s)?.[0]
      assert.ok(button && button.includes('>'+card+'<') && !button.includes('disabled'))
      assert.match(button,/src="\/jacket-scan.jpg"/)
      assert.match(button,lang==='ru'?/Куртка распознана/:/Jacket identified/)
      assert.match(button,/skate witches/)
      assert.doesNotMatch(html,/data-life-tracker|Высадка|Deploy/)
      assert.match(html,/hidden=""[^>]*role="group"/)
      if(lang==='en') assert.doesNotMatch(html,/[А-Яа-яЁё]/u)
    }
    const savedPlace = lang==='ru'?'Чёрная шахта':'Black shaft'
    const continued=render({stage:'ready',found:true,savedPlace})
    assert.ok(continued.includes(lang==='ru'?'aria-label="Продолжить"':'aria-label="Continue"'))
    assert.ok(continued.includes(savedPlace) && continued.includes(card) && !continued.includes('>'+land+'<'))
    for (const [ready,found,failed,repeat] of [
      [true,false,false,false],[true,true,false,false],
      [true,true,false,true],[false,false,true,false],[true,true,true,true],
    ]) {
      const make = () => {}
      const html = render({stage:failed?'failed':'ready',found,skip:repeat ? make : undefined})
      assert.doesNotMatch(html,/Сканирование куртки|Scanning jacket/)
      assert.equal(html.includes('jacket-scan.jpg'),failed)
      if (failed) assert.doesNotMatch(html,/data-loading=/)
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
      assert.equal(find(card).includes("data-dossier-pencil"),!failed)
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
        assert.ok(tracker.includes(find(land)))
        assert.ok(find(card).includes('skate witches'))
      }
      for(const field of ['altitude','heading','signal']) assert.equal(html.includes('data-readout="'+field+'"'),!failed)
      if(lang==='en') assert.doesNotMatch(html,/[А-Яа-яЁё]/u)
    }
  }
})
