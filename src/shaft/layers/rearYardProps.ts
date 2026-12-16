import type { Kit } from '../architecture'
import type { XYZ } from '../batch'
import { yardProps } from '../repairYard.ts'

const faded = 0x7d8b7f, base = 0x434d45, deep = 0x293830
const oxide = 0x8c6f58, rubber = 0x343936

export function diagnosticCart({metal}: Pick<Kit, 'metal'>) {
  // Portable diagnostics trolley: case, oscilloscope, stored leads and one dead battery.
  const [x,z,w,d]=yardProps.diagnostics
  for(const s of [-1,1]) for(const q of [-1,1]){
    const ax=x+s*(w/2-.08), bz=z+q*(d/2-.08)
    metal.box(ax,.51,bz,.072,.91,.072,faded)
    metal.box(ax,.07,bz,.132,.14,.12,rubber)
  }
  for(const y of [.36,.96]) metal.box(x,y,z,w,.082,d,base)
  metal.box(x+.25,1.195,z+.04,.76,.42,.49,0x637066)
  metal.box(x+.149,1.239,z-.208,.57,.239,.04,deep)
  metal.box(x+.145,1.239,z-.235,.477,.161,.018,0x53695b)
  metal.box(x+.146,1.237,z-.247,.31,.013,.012,0x879c81)
  for(const y of [1.14,1.26]) metal.box(x+.55,y,z-.234,.077,.068,.071,oxide)
  metal.box(x-.52,.46,z,.42,.17,.48,0x5c6558)
  metal.box(x-.52,.55,z-.15,.248,.041,.09,faded)
  const lead: XYZ[]=[[x+.57,1.1,z-.24],[x+.61,.79,z-.34],[x+.43,.69,z-.34],[x+.22,.78,z-.32],[x+.06,1.004,z-.21]]
  for(let i=1;i<lead.length;i++) metal.beam(lead[i-1],lead[i],.02,0x867054)
}
