import type { Kit } from '../architecture'
import type { XYZ } from '../batch'
import { yardProps } from '../repairYard.ts'

const faded = 0x7d8b7f, base = 0x434d45, deep = 0x293830
const oxide = 0x8c6f58, rubber = 0x343936, stripe = 0xa39b73

export function rearYardProps({metal}: Pick<Kit, 'metal'>) {
  // Welded refuse bin, lid jammed half open. Everything is inside its movement footprint.
  {
    const [x,z,w,d]=yardProps.refuse
    const l=x-w/2,r=x+w/2,n=z-d/2,f=z+d/2
    metal.box(x,.156,z,w-.08,.21,d-.07,deep)
    for(const s of [-1,1]){
      metal.box(x+s*.71,.59,z,.1,.76,d,faded)
      metal.box(x+s*.53,.10,z-s*.39,.17,.19,.16,rubber)
      metal.box(x+s*.51,.42,n-.006,.07,.29,.035,oxide)
    }
    metal.box(x,.58,n+.055,w-.15,.72,.10,base)
    metal.box(x,.58,f-.055,w-.15,.72,.10,base)
    metal.box(x,.914,n+.034,w,.092,.07,faded)
    metal.box(x,.914,f-.034,w,.092,.07,faded)
    metal.box(x,.5,n+.003,.32,.17,.016,deep)
    for(const o of [-.09,0,.09]) metal.box(x+o,.505,n-.007,.045,.045,.012,stripe)
    metal.quad([l+.07,1.10,f-.04],[r-.07,1.10,f-.04],[r-.07,.947,z+.02],[l+.07,.947,z+.02],0x717e72)
    metal.beam([l+.08,.919,f-.06],[l+.08,1.09,f-.06],.043,oxide)
    metal.beam([r-.08,.919,f-.06],[r-.08,1.09,f-.06],.043,oxide)
    metal.box(x-.29,.85,z-.09,.52,.36,.44,0x414644)
    metal.box(x-.33,1.04,z-.12,.13,.09,.13,rubber)
    metal.box(x+.34,.86,z-.14,.39,.19,.33,0x79715e)
    for(const s of [-1,1]) for(let j=0;j<3;j++){
      metal.box(x+s*(.35+.12*j),.94,z+.28,.048,.045,.48,base)
    }
  }
}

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
