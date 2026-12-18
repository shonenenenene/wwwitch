import type { Language } from '../i18n.ts'

export type VinylRecord = {
  id: string
  artist: string | null
  title: string | null
  colour: string
  src: string
  wear: 0 | 1 | 2
  picture: boolean
  sleeveArt: string
  sleeveCropY?: number
  discArt?: string
  side?: VinylSide
}

// Порядок и регистр взяты из имён исходников. null — надпись не сохранилась.
// Четвёртое поле включает печать без полей и задаёт вертикальное кадрирование (0 — верх, 1 — низ).
const sides: ReadonlyArray<readonly [string | null, string | null, string, number?]> = [
  ['панус кнудсон', 'самокат альтушка', '#927151'],
  ['cut the', 'tape01', '#717655', .375],
  ['dj uber eat', null, '#956e67', .3125],
  ['garden gates', 'Astral Clocktower', '#6d8396'],
  ['sh9', 'dsbm (full)', '#8b767e'],
  [null, 'some kerosene', '#a18660'],
  [null, 'super bru', '#697a75', .5625],
  [null, 'unbreakable ver. 1.3.0', '#7f8064'],
  [null, null, '#9d8e6e', .5],
]

export const vinyl: VinylRecord[] = sides.map(([artist,title,colour,sleeveCropY], index) => {
  const id = String(index + 1).padStart(2, '0')
  const wear = artist === null ? (title === null ? 2 : 1) : (title === null ? 1 : 0)
  const picture = id === '04'
  const sleeveArt = '/records/' + id + '-sleeve.jpg'
  const crop = sleeveCropY === undefined ? {} : { sleeveCropY }
  const artwork = picture ? { discArt: '/records/04-disc.jpg', side: 'A' as const } : {}
  return { id, artist, title, colour, src: '/records/' + id + '.mp3', wear, picture, sleeveArt, ...crop, ...artwork }
})

// ID конвертов по рядам. Полка, полёт и кнопки используют общую раскладку,
// не меняя каталог и имена файлов.
export const pickerVinyl: readonly VinylRecord[] = [
  6, 1, 2,
  3, 5, 7,
  4, 8, 9,
].map(number => vinyl[number - 1])

export function recordSlotIndex(record: VinylRecord | null) {
  return record ? pickerVinyl.findIndex(item => item.id === record.id) : -1
}

// Номер на экране и этикетке относится к конверту, а не к файлу или стороне.
export function recordNumber(record: VinylRecord) {
  const index = recordSlotIndex(record)
  return index < 0 ? '' : String(index + 1).padStart(2, '0')
}

export type VinylSide = 'A' | 'B'
const gardenGatesA = vinyl[3]
const gardenGatesB: VinylRecord = {
  id: gardenGatesA.id,
  artist: gardenGatesA.artist,
  title: 'Helping Hand',
  colour: '#877bb8',
  src: '/records/04-b.mp3',
  wear: gardenGatesA.wear,
  picture: false,
  sleeveArt: '/records/04-b-sleeve.jpg',
  side: 'B',
}

// Обе стороны принадлежат одному конверту, но имеют отдельные записи.
export function vinylSide(record: VinylRecord, side: VinylSide): VinylRecord {
  return record.id === gardenGatesA.id ? (side === 'B' ? gardenGatesB : gardenGatesA) : record
}

export function recordRows({ artist, title }: VinylRecord, language:Language='ru') {
  return [artist ?? (language==='ru'?'Неизвестен':'Unknown artist'), title ?? (language==='ru'?'Неизвестно':'Unknown title')]
}

export function recordText(record: VinylRecord, language:Language='ru') {
  return recordRows(record, language).join(' · ')
}
