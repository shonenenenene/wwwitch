import type { Batch, XYZ } from './batch.ts'
import { drum } from './layers/machinery.ts'

const iron=0x30353a, rubber=0x16161b, clay=0x945540, enamel=0xd6c197

// Рабочие манипуляторы собраны из тех же тусклых сплавов, что и гараж.
export const wrist:XYZ=[-.04,-.071,.014]
export function forearm(m:Batch){
  m.box(0,-.2,0,.052,.4,.047,0x522f2a)
  m.box(-.023,-.235,.021,.027,.328,.017,0x393338)
  m.box(-.017,-.244,.031,.007,.302,.005,0xd18d56)
  m.box(.019,-.232,.026,.008,.288,.012,0x8e5e46)
  m.box(-.034,-.2,-.009,.013,.34,.018,0x953c28)
  m.box(.03,-.21,.012,.011,.323,.012,0x251f20)
  for(let i=0;i<3;i++){
    drum(m,1,0,-.063-i*.016,0,.052,.012,i===1 ? clay : rubber)
  }
}
export function claw(m:Batch){
  clawPalm(m);clawFingers(m);clawThumb(m)
}
export function clawPalm(m:Batch){
  m.box(-.041,-.052,.041,.045,.086,.038,0x62362d)
  for(let i=0;i<3;i++)m.box(-.041,-.032-i*.017,.062,.032,.006,.003,0x241e1c)
  drum(m,0,...wrist,.039,.079,rubber,0x98472a)
}
export function clawFingers(m:Batch){
  for(let i=0;i<4;i++){
    const y=-.03-i*.024
    m.box(-.028,y,0,.038,.021,.076,0x964c39)
    m.box(0,y,.031,.047,.021,.026,0x56372d)
    m.box(.022,y,.022,.021,.019,.039,0x252327)
    drum(m,2,-.032,y,.041,.005,.006,iron,enamel)
    m.box(-.006,y,.045,.02,.004,.002,i===0 ? enamel : clay)
    m.box(.012,y,.033,.026,.014,.028,0x774031)
  }
}
export function clawThumb(m:Batch){
  m.beam([-.048,-.068,0],[.029,-.05,-.023],.016,iron)
  m.beam([.029,-.05,-.023],[.028,-.009,-.016],.018,0x98462e)
}
