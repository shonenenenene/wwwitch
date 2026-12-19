import { pick,useLanguage } from '../i18n'
import s from './ActionGesture.module.css'

/** One real control, two consequences. The segmented meter is driven by the
 * actual simulation charge rather than by a decorative timer. */
export function ActionGesture({touch,inputKey,tap,hold,labelId}:{touch:boolean;inputKey:string;tap?:string;hold:string;labelId?:string}){
  const language=useLanguage()
  return <span className={s.commands} data-action-gesture="">
    {tap && <span className={s.row}><span className={s.key}>{touch?pick(language,'Тап','Tap'):inputKey}</span>{tap}</span>}
    <span className={s.row} id={labelId}><span className={s.key}>{pick(language,'Удерживать','Hold')}{!touch && !tap ? ` ${inputKey}` : ''}</span>{hold}
      <i aria-hidden="true" className={s.meter}/></span>
  </span>
}
