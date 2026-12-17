// Таблички двора и лифта относятся к одному участку, в том числе при спуске.
export const station04='04'
export function stationLayer(layer:number) {
  return layer<2 ? station04 : String(layer).padStart(2,'0')
}
