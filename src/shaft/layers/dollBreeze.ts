import type { Vector2 } from 'three'

// Related samples of the same low draft: the loose ends lag behind the upper lengths.
const gust=(t:number)=>.010+.015*Math.sin(t*1.52)+.006*Math.sin(t*.73+.55)+.0025*Math.sin(t*3.47+.3)

export function sampleDollBreeze(out:Vector2,time:number,reduced:boolean){
  if(reduced){out.set(0,0);return}
  out.set(gust(time),gust(time-.39))
}
export function dollBreezeVertex(source:string){
  return 'attribute float hairFlex;\nuniform vec2 porcelainBreeze;\n'+source.replace('#include <begin_vertex>',`#include <begin_vertex>
    float draft=mix(porcelainBreeze.x,porcelainBreeze.y,clamp(.17+.62*hairFlex+.68*position.x,0.,1.));
    transformed.x+=draft*hairFlex;
    transformed.y+=abs(draft)*hairFlex*.19;
    transformed.z+=(.24*abs(draft)+.12*draft)*hairFlex;`)
}
