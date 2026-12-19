import type { Language } from '../i18n.ts'

// The simulation owns the prompt and its availability (including whether E can take an item).
// Localise only presentation; translated control names never participate in gameplay checks.
const english:Record<string,string>={
  'E · Взять 9 светочей':'E · Take 9 flares',
  'Сумка со светочами позади':'The flare bag is behind you',
  'Справа на столе · сумка со светочами':'Flare bag on the table to your right',
  'E · Подобрать светоч':'E · Pick up flare',
  'Сумка пуста':'The bag is empty',
  'ЛКМ · Бросьте светоч сквозь тень':'LMB · Throw a flare through the shadow',
  'ПКМ · Бросьте светоч сквозь тень':'RMB · Throw a flare through the shadow',
  'ПКМ · Зажечь светоч':'RMB · Light flare',
}
const refill='E · Пополнить до 9 · осталось пополнений — '
export function localizedFlareHint(prompt:string,language:Language,touch:boolean){
  const copy=language==='ru' ? prompt : prompt.startsWith(refill)
    ? 'E · Restock to 9 · refills left: '+prompt.slice(refill.length)
    : english[prompt]??prompt
  return touch?copy.replace(/^(?:E|ЛКМ|LMB|ПКМ|RMB) · /u,''):copy
}
