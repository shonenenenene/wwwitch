// Simulation seconds shared by the electrical effect, sound and intro camera.
export const gridDiagnosisSparkAges=[.88,2.27] as const
export const restoreTravelSeconds=2.8
export const tripCut=.62
export const tripSeconds=2.35

// Local to the trailer. The sound and the particle launch share each contact.
export const tripContacts=[
  {at:.38,x:-3.14,y:1.04,z:-1.58}, // computer power supply
  {at:tripCut,x:-2.32,y:2.51,z:-.39},
  {at:.73,x:-1.54,y:1.08,z:.76}, // printer
  {at:.89,x:.5,y:2.51,z:-.39},
  {at:1.08,x:-2.28,y:1.34,z:-1.72}, // monitor
  {at:1.22,x:2.32,y:2.51,z:-.39},
  {at:1.37,x:-.76,y:1.21,z:.89}, // kitchen
] as const
export type TripContact=typeof tripContacts[number]
