import {createContext,useContext} from 'react'

export type Language='ru'|'en'
export const LANGUAGE_KEY='wwwitch-language'
export const LanguageContext=createContext<Language>('ru')
export const useLanguage=()=>useContext(LanguageContext)
export const pick=(language:Language,ru:string,en:string)=>language==='en'?en:ru

export function readLanguage(storage?:Pick<Storage,'getItem'>):Language {
  try{return (storage??globalThis.localStorage)?.getItem(LANGUAGE_KEY)==='en'?'en':'ru'}
  catch{return 'ru'}
}
export function writeLanguage(language:Language,storage?:Pick<Storage,'setItem'>) {
  try{(storage??globalThis.localStorage)?.setItem(LANGUAGE_KEY,language)}
  catch{/* Switching still works when storage is disabled. */}
}
