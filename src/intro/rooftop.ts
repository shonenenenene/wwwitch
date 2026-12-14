import {
  CanvasTexture, Color, DoubleSide, Group, Mesh, MeshBasicMaterial, NearestMipmapLinearFilter,
  RepeatWrapping, SRGBColorSpace, type PerspectiveCamera,
} from 'three'
import { Batch } from '../shaft/batch'
import { bonsai } from '../shaft/bonsai'
import { concreteSurface } from '../shaft/materials'
import { randomSequence } from '../shaft/random'
import { droneView } from './flight'

// Миниатюра для первого экрана. У неё своя система координат и нет коллизий.
function city(stone: Batch, steel: Batch) {
  const rand = randomSequence(51)
  // Закрывает просветы между опорами цветом тумана в нижней части шахты.
  stone.box(0,-95,0,800,2,800,0x14191a,40)
  for (let i=-7; i<=7; i++) {
    for (let j=-9; j<=10; j++) {
      if (Math.abs(i) < 2 && Math.abs(j) <= 1) continue
      const x = i * 18 + rand()*4
      const z = j * 18 + rand()*3
      const y = 5 + rand()**2 * 60
      const w = 9+rand()*6
      stone.box(x,y-78,z,w,156,14,0x657074,11)
      stone.box(x,y-.7,z,w+.42,1.4,14.4,0x41494b)
      stone.box(x-1,y+.33,z,w*.6,.66,11,0x575d5c)
      for (let k=0;k<3;k++) {
        stone.box(x-w*.4+k*1.3,y-64,z+7.13,.53,116,.4,0x474e51)
      }
      steel.box(x+w*.43,y+.81,z+6,.16,1.62,.16,0x272c2c)
      steel.box(x+w*.43,y+1.68,z+6,.28,.18,.28,0xff461a)
      if ((i+j)%3 === 0) {
        stone.box(x+1,y+1,z-2,w*.48,2,7,0x444c4c,5)
        for(let k=0;k<8;k++) steel.box(x+1,y+2.08,z-4.45+k*.7,w*.45,.17,.33,0x222726)
      } else {
        for(const s of [-1,1]) {
          steel.box(x-3+s*.21,y+.79,z,.19,.24,11,0x3c4140)
          steel.box(x+1.9,y+.79,z+s*4,2.1,.19,.18,0xc79962)
        }
      }
    }
  }
  for (const [z,y] of [[-116,41],[-80,20],[-45,11],[-15,25],[16,8],[48,32],[86,21]]) {
    stone.box(0,y,z,240,2.4,4,0x7d8482)
    for (let i=-7;i<=7;i++) stone.box(i*17-6,y-54,z,3.8,108,4,0x515e60)
  }
  // Две магистрали с путями и боковыми сигнальными лампами.
  for (const side of [-1,1]) {
    const x=side*24, y=side>0?33:47
    stone.box(x,y,0,5.4,6,308,0x505654,7)
    for (const rail of [-1,1]) steel.box(x+rail*2.35,y+3.3,0,.33,.62,308,0x2d3435)
    for(let i=-16;i<=18;i++) {
      const z=i*8
      steel.box(x+1.84,y+3.24,z,.22,.52,.76,i%4===0 ? 0xff5418 : 0xe7dcb6)
      if(i%3===0) stone.box(x,y-48,z,4.3,96,3,0x333b3d)
    }
  }
  for (const side of [-1,1]) {
    const x = side*13
    stone.box(x,-45,0,10,106,16,0x525859)
    stone.box(x-side*3,1,0,4.6,22,12,0x393e3f)
    for (let i=0;i<5;i++) {
      steel.box(side*7.55,0,i*.47-3,.13,66,.19,0x252928)
      stone.box(x-side*4,4-i*5,0,2.9,.85,15,0x69716c)
    }
  }
}

function skylight(stone: Batch, metal: Batch, leaves: Batch) {
  const dark=0x262b2b, copper=0xd67a3a
  stone.box(0,-29,0,12,58,11,0x525553,4)
  stone.box(0,-.8,-4.1,14,6,2.6,0x6a6f69,3)
  for (const side of [-1,1]) {
    stone.box(side*4.6,1,0,2.8,2,9,0x585e5c,3)
    stone.box(side*3.54,2.13,0,.7,.26,9,0x818682,3)
    for (let i=0;i<10;i++) metal.box(side*4.88,2.06,2-i*.45,1.6,.12,.19,dark)
    for(const z of [-2.4,2.4]) {
      metal.box(side*2.88,1.4,z,.15,2.8,.15,dark)
      metal.box(side*2.88,2.81,z,.17,.1,.17,0xff7034)
    }
    for (const y of [1.92,2.63]) metal.box(side*2.88,y,0,.062,.062,4.8,0x9b9786)
    // Поднятые створки с рёбрами и приводами.
    for(let i=0;i<=6;i++){
      const z=i*.58-1.74
      metal.beam([side*1.72,.1,z],[side*2.64,2.77,z],.085,dark)
      if(i<6) metal.quad([side*1.72,.1,z],[side*2.64,2.77,z],
        [side*2.64,2.77,z+.57],[side*1.72,.1,z+.57],0x373f3d)
    }
    metal.box(side*2.64,2.77,0,.13,.14,3.6,0x737e79)
    metal.box(side*2.56,2.71,0,.038,.057,3.51,copper)
    metal.beam([side*1.26,.12,1.25],[side*2.28,1.91,1.25],.045,0x838981)
    for (let i=0;i<6;i++) metal.box(side*1.36,.1,i*.6-1.5,.51,.12,.55,0x434a46)
    metal.box(side*.86,.52,0,.085,1.06,1.14,dark)
    metal.box(side*.86,.96,0,.094,.035,1.16,copper)
  }
  for(let i=0;i<15;i++) metal.box(0,.034,i*.23-1.58,2.4,.065,.16,0x252b29)
  metal.box(0,.79,0,1.98,.14,1.02,0x48514a)
  metal.box(0,.9,0,1.26,.105,.69,0x231e18)
  metal.box(0,1,0,1.28,.14,.72,0x8e452b)
  metal.box(0,1.08,0,1.36,.07,.8,0xd97536)
  metal.box(0,1.12,0,1.21,.025,.66,0x362a1b)
  metal.box(.76,.84,.13,.045,1.32,.045,copper)
  metal.box(.61,1.49,.13,.35,.055,.05,copper)
  metal.box(.46,1.44,.13,.055,.12,.055,copper)
  metal.box(.76,.21,-2.5,.055,.055,5.3,copper)
  for(const x of [-1.22,1.22]) {
    metal.box(x,1.5,-1.37,.072,3,.072,dark)
    metal.box(x,2.93,-1.37,.11,.08,.105,0xff5d19)
  }
  metal.box(0,2.91,-1.37,2.42,.09,.16,dark)
  metal.box(0,2.89,-1.272,2.31,.043,.039,0xffecb2)
  bonsai(leaves,0,0,copper)
}

function roofMaterial(map: CanvasTexture | null, foliage = false) {
  const material = new MeshBasicMaterial({ vertexColors:true, map, side:DoubleSide })
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 site;\n' + shader.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      site=(modelMatrix*vec4(position,1.)).xyz;`,
    )
    shader.fragmentShader = 'varying vec3 site;\n' + shader.fragmentShader.replace(
      '#include <colorspace_fragment>',
      `#include <colorspace_fragment>
      vec3 v=site-cameraPosition;
      float d=length(v);
      float halo=exp(-dot(site.xz,site.xz)*.42);
      float beam=smoothstep(-1.6,.5,site.x-site.y*.5-site.z*.4);
      float light=.41+.4*beam+halo*.42;
      vec3 c=gl_FragColor.rgb*light*vec3(.85,.96,1.) + halo*vec3(.072,.048,.015);
      // Тёплый свет лампы внутри створок, тень кроны на земле и внизу.
      vec3 lamp=site-vec3(0.,2.86,-1.28);
      c+=vec3(.56,.39,.17)*exp(-dot(lamp*vec3(.54,2.,1.),lamp*vec3(.54,2.,1.)));
      c*=1.-.6*halo*(1.-smoothstep(.69,.85,site.y));
      if(abs(site.y-1.1325)<.004) c*=.39+.61*smoothstep(.12,.65,length(site.xz));
      if(gl_FragColor.r>.93) c=gl_FragColor.rgb;
      #ifdef TREE
        c=gl_FragColor.rgb*vec3(1.08,1.15,.88)+vec3(.02,.012,.0);
      #endif
      vec3 ray=normalize(v);
      vec3 shaft=normalize(vec3(-.44,-1.,.2));
      vec3 center=vec3(0.,1.69,0.)-cameraPosition;
      float t=clamp(dot(center,ray),0.,d);
      vec3 p=t*ray-center;
      float dist=length(p-shaft*dot(p,shaft));
      float streak=sin(p.x*24.-p.y*10.)*.14+sin(p.x*76.-p.y*32.)*.09;
      c+=vec3(1.,.82,.38)*(.18+.05*beam+streak*.32)*exp(-dist*dist*1.6)*smoothstep(-.4,.95,d-t);
      float roof=smoothstep(.22,.96,abs(normalize(cross(dFdx(site),dFdy(site))).y));
      float stripe=site.x*.79-site.z*.24+site.y*.28;
      float sun=smoothstep(-.1,.25,sin(stripe*.17)+.44*sin(stripe*.52));
      float above=smoothstep(8.,65.,cameraPosition.y);
      c*=mix(1.,.51+roof*(.52+.58*sun),above);
      float fog=1.-exp(-.004*max(d-8.,0.)-.055*max(-site.y,0.));
      vec3 mist=mix(vec3(.32,.38,.38),vec3(.085,.108,.122),smoothstep(-36.,36.,site.y));
      gl_FragColor.rgb=floor(mix(c,mist,fog)*48.+.5)/48.;`,
    )
  }
  if (foliage) material.defines = { TREE: 1 }
  return material
}

export function buildRooftop() {
  const root = new Group()
  const stone = new Batch(), metal = new Batch(), tree = new Batch()
  city(stone,metal)
  skylight(stone,metal,tree)
  const texture = new CanvasTexture(concreteSurface().canvas)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.minFilter = NearestMipmapLinearFilter
  const materials = [roofMaterial(texture),roofMaterial(null),roofMaterial(null,true)]
  stone.attach(root,materials[0])
  metal.attach(root,materials[1])
  tree.attach(root,materials[2])
  return {
    root, sky: new Color(.69,.72,.69),
    frame(camera: PerspectiveCamera, width: number, height: number, seconds: number, reduced: boolean, landing = 0) {
      const view = droneView(seconds, width <= height, reduced, landing)
      camera.position.set(view.x, view.y, view.z)
      camera.rotation.set(view.pitch,.29,0,'YXZ')
      camera.fov = view.fov
      camera.setViewOffset(width,height,width*view.offsetX,height*view.offsetY,width,height)
      return view.found
    },
    dispose() {
      texture.dispose()
      root.children.forEach(child => { if (child instanceof Mesh) child.geometry.dispose() })
      materials.forEach(m => m.dispose())
    },
  }
}
