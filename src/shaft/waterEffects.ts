import {
  BufferGeometry, Float32BufferAttribute, FramebufferTexture, Group, LinearFilter,
  LineSegments, Mesh, PlaneGeometry, Points, ShaderMaterial, Vector2,
} from 'three'
import { randomSequence } from './random'
import type { Weather } from './journey'
import type { Cascade } from './water'
import { noise } from './waterShaders'
import { smooth, waterfall, waterLevel } from './route'

type Scalar = { value: number }

export function makeSpray(flows: Cascade[], seconds: Scalar, flash: Scalar) {
  const rand = randomSequence(910)
  const geometry = new BufferGeometry()
  const positions = [], seeds = []
  for (const f of flows) {
    for (let i = 0; i < (f.sprayCount ?? 180); ++i) {
      const along = (rand() - .5) * f.width
      positions.push(
        f.x + f.dx * f.reach + along * f.dz,
        waterLevel,
        f.z + f.dz * f.reach - along * f.dx,
      )
      seeds.push(rand(), rand(), rand(), i % 5 === 0 ? 1 : 0)
    }
  }
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('seed', new Float32BufferAttribute(seeds, 4))
  const fog = new Points(geometry, new ShaderMaterial({
    uniforms: { seconds, flash, scale: { value: 1 } },
    transparent: true, depthWrite: false,
    vertexShader: `
      uniform float seconds, scale;
      attribute vec4 seed;
      varying float mist, alpha;
      void main(){
        float t=fract(seed.x+seconds*(.56+.47*seed.y)*inversesqrt(scale));
        mist=seed.w;
        vec3 p=position;
        p.y+=mix(t*(1.-t)*9.,t*5.,mist)*seed.y*scale;
        float a=seed.z*6.283;
        p.xz+=vec2(cos(a),sin(a))*scale*t*(1.9+seed.x*3.2);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        float size=mix(38.,3200.,mist)*scale/max(.5,-mv.z);
        gl_PointSize=clamp(size,1.,144.);
        alpha=sin(t*3.14159)*mix(.53,.21,mist)*(1.-smoothstep(42.,92.,-mv.z));
      }`,
    fragmentShader: `
      uniform float flash;
      varying float mist, alpha;
      void main(){
        float d=length(gl_PointCoord-.5)*2.;
        float opacity=(1.-smoothstep(.0,1.,d))*alpha;
        gl_FragColor=vec4(vec3(.71,.81,.85)+.24*flash,opacity*(1.-mist*.2));
      }`,
  }))
  fog.renderOrder = 3
  return fog
}

export function makePrecipitation(seconds: Scalar) {
  const root = new Group()
  const strength = { value: 0 }, bubbles = { value: 0 }, height = { value: 0 }
  const rand = randomSequence(174)
  const lines = new BufferGeometry()
  const points = []
  for (let i = 0; i < 2500; i++) {
    const x = rand()*39, y = rand()*25, z = rand()*39
    points.push(x,y,z,x,y,z)
  }
  lines.setAttribute('position', new Float32BufferAttribute(points, 3))
  const rain = new LineSegments(lines, new ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { seconds, strength },
    vertexShader: `
      uniform float seconds, strength;
      varying float alpha;
      void main(){
        vec3 range=vec3(39.,25.,39.);
        vec3 p=mod(position-cameraPosition+seconds*vec3(-2.,-19.,0.),range)-range*.5;
        p+=vec3(-.055,-.54,0.)*mod(float(gl_VertexID),2.);
        alpha=(1.-smoothstep(2.,19.,length(p)))*strength*.38;
        gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+p,1.);
      }`,
    fragmentShader: `varying float alpha; void main(){gl_FragColor=vec4(.7,.82,.91,alpha);}`,
  }))
  const seeds = new Float32Array(770*3)
  for (let i = 0; i < seeds.length; i++) seeds[i] = rand()
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(seeds, 3))
  const air = new Points(geo, new ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { seconds, bubbles, height },
    vertexShader: `
      uniform float seconds, bubbles, height;
      varying float alpha;
      void main(){
        vec3 box=vec3(14.,13.,16.);
        vec3 offset=vec3(.21*sin(seconds*1.7+position.z*29.),seconds*(.85+1.6*position.x),0.);
        vec3 p=mod(position*box+offset-cameraPosition,box)-box*.5;
        vec4 mv=viewMatrix*vec4(cameraPosition+p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(height*(.018+.056*position.z)/max(.4,-mv.z),1.,36.);
        alpha=bubbles*(1.-smoothstep(3.,7.,length(p)))*smoothstep(.32,1.3,-mv.z);
      }`,
    fragmentShader: `
      varying float alpha;
      void main(){
        vec2 q=gl_PointCoord*2.-1.;
        float r=length(q);
        float glint=1.-smoothstep(.03,.39,length(q+vec2(.34,.51)));
        float a=smoothstep(.55,.88,r)*(1.-smoothstep(.86,1.,r));
        gl_FragColor=vec4(.69,.9,1.,alpha*(.55*a+glint));
      }`,
  }))
  air.frustumCulled = rain.frustumCulled = false
  rain.renderOrder = air.renderOrder = 4
  root.add(air, rain)
  return {
    root,
    update(h: number, reduced: boolean, w: Weather) {
      height.value = h
      strength.value = w.rain
      bubbles.value = w.water * (.132 + .85 * (1 - smooth(539, 568, w.s)) + .37 * smooth(830, 885, w.s))
      air.visible = !reduced && bubbles.value > .02
      rain.visible = !reduced && w.rain > 0
    },
  }
}

// Копируем только уже готовый кадр при пересечении воды и пока стекают капли.
// Рендер мира при этом не повторяется, элементы управления остаются резкими.
export function waterLens() {
  let frame = new FramebufferTexture(1, 1)
  const size = new Vector2()
  const u = {
    image: { value: frame }, seconds: { value: 0 }, aspect: { value: 1 },
    immersion: { value: 0 }, depth: { value: 0 }, film: { value: 0 }, churn: { value: 0 },
  }
  const mesh = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    uniforms: u, depthTest: false, depthWrite: false, transparent: true,
    vertexShader: `
      varying vec2 st;
      varying vec3 ray;
      void main(){
        st=uv;
        ray=vec3(position.xy/vec2(projectionMatrix[0][0],projectionMatrix[1][1]),-1.)*mat3(viewMatrix);
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader: noise + `
      uniform sampler2D image;
      uniform float aspect, immersion, depth, film, churn;
      varying vec2 st;
      varying vec3 ray;
      void main(){
        vec2 uv=st, p=uv*vec2(aspect,1.);
        float t=seconds;
        float ripples=n(p*vec2(8.,5.)+t*.9)-.5;
        float waterline=normalize(ray).y-depth+ripples*.13+.009*sin(p.x*48.+t*7.);
        float edge=1.-smoothstep(.0,.11,abs(waterline));
        float submerged=1.-smoothstep(-.06,.08,waterline);
        vec2 distortion=vec2(ripples,n(p*6.-t*1.6)-.5);
        vec2 bend=distortion*(.022*immersion+.014*churn)+vec2(0.,edge*.013);
        // Линзы с разными размерами и скоростью, скользящие вниз по кадру.
        vec2 grid=p*vec2(10.,7.);
        grid.y+=t*.5 + sin(floor(grid.x)*8.)*t*.27;
        vec2 id=floor(grid);
        float seed=hash(id);
        vec2 q=fract(grid)-.5+.48*(vec2(seed,hash(id+8.))-.5);
        q.y*=1.17;
        float r=length(q)/(.035+.135*seed);
        float drop=(1.-smoothstep(.7,1.,r))*smoothstep(.38,.72,seed)*film;
        bend+=q*drop*.22;
        vec3 col=texture2D(image,clamp(uv+bend,.001,.999)).rgb;
        col=mix(col,col*vec3(.58,.88,1.)+vec3(.0,.07,.085),submerged*immersion);
        col+=vec3(.51,.68,.71)*(edge*.21+drop*max(0.,-q.y)*3.);
        col+=vec3(.37,.52,.56)*churn*(.23+abs(ripples));
        gl_FragColor=vec4(col,1.);
      }`,
  }))
  mesh.frustumCulled = false
  mesh.renderOrder = 20
  mesh.onBeforeRender = renderer => {
    renderer.getDrawingBufferSize(size)
    if (frame.image.width !== size.x || frame.image.height !== size.y) {
      frame.dispose()
      frame = new FramebufferTexture(size.x, size.y)
      frame.magFilter = frame.minFilter = LinearFilter
      u.image.value = frame
      u.aspect.value = size.x / size.y
    }
    renderer.copyFramebufferToTexture(frame)
  }
  let lastWet = -Infinity
  return {
    mesh,
    update(t: number, w: Weather, cut: boolean, reduced: boolean) {
      if (cut || reduced) lastWet = -Infinity
      if (w.depth > 0) lastWet = t
      const d = w.depth / (w.s < 600 ? 2.2 : .94)
      u.seconds.value = t
      u.depth.value = d
      u.immersion.value = (1 - smooth(.42, 1.48, Math.abs(d))) * (w.s>=waterfall.pool?smooth(-.23, .04, d):1)
      u.film.value = (1 - smooth(.1, 2.8, t-lastWet)) * (1 - w.water)
      u.churn.value = w.spray * (.19 + .81 * smooth(510, 521, w.s))
      mesh.visible = !reduced && Math.max(u.immersion.value, u.film.value, u.churn.value) > .005
    },
    dispose() { frame.dispose() },
  }
}
