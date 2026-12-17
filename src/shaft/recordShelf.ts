import { receiver } from './repairYard.ts'

// Центры конвертов в метрах до поворота мастерской: низ 31-см конверта опирается на полку.
export function recordShelfSlot(index:number):readonly [number,number,number] {
  return [receiver.x+.13+index*.0105,1.344,receiver.z+index*.024]
}
