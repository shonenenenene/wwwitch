import type { Language } from '../i18n.ts'

// The simulation owns the prompt and its availability (including whether E can take an item).
// Localise only presentation; translated control names never participate in gameplay checks.
const english:Record<string,string>={
  'E · Взглянуть':'E · Look up',
  'E · Взять светочи':'E · Take flares',
  'Сумка со светочами позади':'The flare bag is behind you',
  'Справа на столе · сумка со светочами':'Flare bag on the table to your right',
  'E · Подобрать светоч':'E · Pick up flare',
  'ЛКМ · Бросьте светоч сквозь тень':'LMB · Throw a flare through the shadow',
  'ПКМ · Бросьте светоч сквозь тень':'RMB · Throw a flare through the shadow',
  'ПКМ · Зажечь светоч':'RMB · Light flare',
}
export function localizedFlareHint(prompt:string,language:Language,touch:boolean){
  const copy=language==='ru' ? prompt : english[prompt]??prompt
  return touch?copy.replace(/^(?:E|ЛКМ|LMB|ПКМ|RMB) · /u,''):copy
}
