import type { Kit } from '../architecture'
import type { XYZ } from '../batch'
import { spectrophotometer } from './spectrophotometer.ts'
import { yardProps } from '../repairYard.ts'

const faded = 0x7d8b7f, base = 0x434d45, rubber = 0x343936

export function diagnosticCart({metal,posters}: Pick<Kit, 'metal'|'posters'>) {
  // Прибор, кюветы и пробы вместе с тележкой поворачиваются как единый узел.
  const [x,z,w,d]=yardProps.diagnostics
  for(const s of [-1,1]) for(const q of [-1,1]){
    const ax=x+s*(w/2-.08), bz=z+q*(d/2-.08)
    metal.box(ax,.51,bz,.072,.91,.072,faded)
    metal.box(ax,.07,bz,.132,.14,.12,rubber)
  }
  for(const y of [.36,.96]) metal.box(x,y,z,w,.082,d,base)
  spectrophotometer(metal,posters,x,z)
  metal.box(x-.52,.46,z,.42,.17,.48,0x5c6558)
  metal.box(x-.52,.55,z-.15,.248,.041,.09,faded)
  const lead: XYZ[]=[[x+.208,1.075,z+.233],[x+.23,1.018,z+.333],[x+.21,.872,z+.409],
    [x+.23,.579,z+.377],[x+.071,.464,z+.171],[x-.311,.526,z+.086]]
  for(let i=1;i<lead.length;i++) metal.beam(lead[i-1],lead[i],.009,0x353934)

}
