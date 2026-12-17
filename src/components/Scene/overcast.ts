import { DataTexture, LinearFilter, RepeatWrapping, RGFormat } from 'three'
import { randomSequence } from '../../shaft/random.ts'
import { transformer } from '../../shaft/starter.ts'

// Два бесшовных поля в одной RG-карте. Не считаем октавы шума на каждом
// пикселе всех стен: одна карта на сцену, 32 КБ, без обновлений на CPU.
export function weatherMap() {
  const size = 128
  const rand = randomSequence(8129)
  const field = new Float32Array(size * size * 2)
  const smooth = (t: number) => t*t*(3-2*t)
  for (let channel=0; channel<2; channel++) {
    for (let count=4; count<=64; count*=2) {
      const lattice = Float32Array.from({ length: count*count }, () => rand()-.5)
      const strength = (4/count) ** .86
      const scale = count/size
      for (let y=0; y<size; y++) {
        const row = Math.floor(y*scale)
        const sy = smooth(y*scale-row)
        const a = row*count, b = ((row+1)%count)*count
        for (let x=0; x<size; x++) {
          const left = Math.floor(x*scale), right = (left+1)%count
          const sx = smooth(x*scale-left)
          const u = lattice[a+left]*(1-sx) + lattice[a+right]*sx
          const v = lattice[b+left]*(1-sx) + lattice[b+right]*sx
          field[(y*size+x)*2+channel] += strength*(u*(1-sy)+v*sy)
        }
      }
    }
  }
  const bytes = Uint8Array.from(field, n => Math.min(255,Math.max(0,128+n*203)))
  const map = new DataTexture(bytes, size, size, RGFormat)
  map.wrapS = map.wrapT = RepeatWrapping
  map.magFilter = map.minFilter = LinearFilter
  map.needsUpdate = true
  return map
}

// Общая проекция для неба и дальних граней. Просвет остаётся видимым,
// даже если за ним в сотне метров стоит ещё одна бетонная стена.
export const overcastGLSL = `
  uniform sampler2D overcast;
  vec3 gardenHorizon(vec3 dir, float glow) {
    if (climate.x <= 0.) return vec3(0.);
    vec2 uv = dir.xz * vec2(.21,.16)/(max(dir.y,0.)+.34) + vec2(.28,.65);
    vec2 high = texture2D(overcast,uv + seconds*vec2(-.008,.0016)).rg;
    float scud = texture2D(overcast,uv*2.35 + high*.12 + seconds*vec2(-.016,.005)).g;
    float cover = smoothstep(.26,.79,high.r*.66+scud*.34);
    float seam = abs(dir.x + .21*dir.z + .1 + .21*(high.g-.5));
    float crack = 1.-smoothstep(.028,.28,seam);
    float up = smoothstep(-.1,.69,dir.y);
    float light = crack*(.28+up*.72)*(.14+.34*(1.-cover));
    vec3 sheet = mix(vec3(.414,.486,.453),vec3(.63,.673,.615),up);
    sheet += (.53-cover)*(.092+.24*up) + vec3(1.,.992,.853)*(light + .095*glow);
    // Не выбеливаем фактуру облаков, когда просвет проходит через зенит.
    vec3 excess = max(sheet-.78,vec3(0.));
    sheet -= excess*excess/(.24+excess);
    return mix(vec3(.135,.195,.19),sheet,smoothstep(-.83,-.045,dir.y));
  }

  float gardenDensity(vec3 p, vec3 dir, float dist) {
    // Полоса тумана пересекает луч между камерой и поверхностью,
    // поэтому скользит над переходом, а не приклеивается к стенам.
    vec3 probe = cameraPosition + dir*min(dist*.67,22.);
    vec2 n = texture2D(overcast,probe.xz*vec2(.014,.025) + seconds*vec2(-.011,.003)).rg;
    float crest = (n.r-.5)*8. + (n.g-.5)*2.;
    float bank = 1.-smoothstep(-2.7,1.8,probe.y-crest);
    float below = 1.-smoothstep(-7.,.5,p.y-crest*.32);
    float lane = smoothstep(3.,16.,dist);
    // За поворотом линии дальность зависит от обеих горизонтальных осей.
    // У двора и под островом туман остаётся плотным.
    vec2 span = p.xz - vec2(${transformer.x},${transformer.z});
    float passage = smoothstep(5.,30.,span.y)*smoothstep(1.,12.,p.x)*smoothstep(-9.,4.,p.y);
    float range = dist-.82*length(span)*passage;
    return max(0.,range-3.)*.037 + lane*(.15+.42*bank+.25*below+.1*n.g);
  }

  float gardenLight(vec3 p) {
    // Свет через щель падает одновременно на настил и фасад.
    float s = p.x + .27*p.z - .48*p.y;
    float slot = 1.-smoothstep(1.05,3.8,abs(s-20.4));
    slot += .58*(1.-smoothstep(.3,1.2,abs(s-15.35)));
    slot += .74*(1.-smoothstep(.6,2.4,abs(s-4.1)));
    float cover = texture2D(overcast,p.xz*.011+seconds*vec2(-.008,.0016)).r;
    return slot*(.32+.68*cover)*smoothstep(3.,7.,-p.z);
  }
`
