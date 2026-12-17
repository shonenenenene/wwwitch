type Landing = [s:number, x:number, y:number, width:number, edge:'wall'|'rail'|'free'|'drop']

// Профиль оси совпадает у физики, эстакады и камеры. Компенсационный
// изгиб возвращает нас из левого коллектора к правой водосборной галерее.
export function blackNodes(bottom:number):Landing[] {
  return [
    [38.4,0,bottom,5,'rail'], [43,0,bottom,5,'rail'],
    [47,0,bottom,3.6,'rail'], [50,0,bottom,3.6,'rail'],
    [56,0,bottom,4.8,'rail'], [68,0,bottom,7,'rail'], [82,0,bottom,7,'rail'],
    [89,-2,bottom,6,'rail'], [105,-11,bottom+1,6,'rail'],
    // Два промышленных разворота с открытыми кромками. При подходе
    // снизу дальнейшая ось помечена полосой даже в центре площадки.
    [114,-13,bottom+1,7,'free'], [128,-13,bottom+1,32,'free'],
    [137,-13,bottom+1,32,'rail'], [150,-17,bottom+1,8,'rail'],
    [174,-36,bottom+5,6,'wall'], [184,-39,bottom+5,6,'wall'],
    [211,-39,bottom+5,6,'rail'], [220,-36,bottom+5,6,'rail'],
    [243,-17,bottom+2,5,'rail'], [253,-13,bottom+2,5,'rail'],
    [266,-13,bottom+2,5,'rail'], [289,4,bottom+6,8,'free'],
    [300,11,bottom+6,40,'free'], [307,11,bottom+6,40,'rail'],
    [321,17,bottom+6,7,'rail'], [346,17,bottom+6,7,'rail'],
    [363,29,bottom+8,6,'wall'], [379,29,bottom+8,6,'rail'],
    [390,24,bottom+8,6,'rail'], [418,-2,-19,7,'rail'],
    [429,-7,-19,7,'rail'], [444,-7,-17,8,'wall'],
    [456,0,-17,12,'wall'], [505,0,-17,12,'drop'],
  ]
}
