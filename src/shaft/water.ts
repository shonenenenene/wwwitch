import {
  BufferGeometry, DoubleSide, Float32BufferAttribute, Group, LineSegments,
  Mesh, PlaneGeometry, ShaderMaterial,
} from 'three'
import { randomSequence } from './random'
import { drain, waterLevel } from './route'

const vertexShader = `
  varying vec3 world;
  varying vec2 st;
  void main(){
    st=uv;
    world=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`

const noise = `
  uniform float seconds;
  varying vec3 world;
  varying vec2 st;
  float hash(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float n(vec2 p) {
    vec2 i=floor(p),f=smoothstep(0.,1.,fract(p));
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
               mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
  }`

// Цвет поверхности зависит от угла взгляда. При пересечении уровня глаз
// она постепенно исчезает, оставляя тот же силуэт опоры в толще воды.
const pool = noise + `
  uniform float garden;
  void main(){
    vec3 v = world - cameraPosition;
    float dist=length(v);
    vec3 dir=normalize(v);
    vec2 q=world.xz*vec2(1.7,6.);
    float ripples = .65*n(q+vec2(seconds*.37,seconds)) + .35*n(q*3.4-seconds*1.1);
    float fresnel=pow(1.-abs(dir.y),2.);
    float glitter=smoothstep(.71,.81,ripples);
    vec3 deep=mix(vec3(.033,.115,.15),vec3(.052,.185,.16),garden);
    vec3 sky=mix(vec3(.51,.68,.77),vec3(.99,.88,.59),garden);
    float reflection=smoothstep(.24,.48,ripples+abs(dir.y)*.3)
      * smoothstep(.1,.22,dir.x)* (1.-smoothstep(.76,.93,dir.x));
    float glow=exp(-abs(dir.x-.39+(ripples-.5)*.8)*5.);
    vec3 col=mix(deep,sky,fresnel*(.32+.55*reflection));
    col+=.15*(ripples-.5)+sky*glow*(glitter+.14);
    col+=garden*vec3(.65,.94,.87)*(.1+smoothstep(.72,.76,ripples)*.53);
    col+=vec3(.72,.88,.92)*(.08+glitter)*smoothstep(6.,30.,dist);
    if(garden<.5 && world.z>-568.){
      vec2 delta=world.xz+vec2(0.,525.);
      float radius=length(delta);
      float theta=atan(delta.y,delta.x)+radius*.15+seconds*1.14;
      vec2 current=vec2(cos(theta),sin(theta));
      float foam=n(current*8.+radius+seconds*3.)*.52 + n(current*33.+radius*3.+seconds*6.)*.48;
      float rim=radius+foam*2.7;
      col*=.24+smoothstep(7.,15.,rim)*.76;
      col+=vec3(.59,.78,.85)*foam*(smoothstep(7.,11.,rim)-smoothstep(11.,26.,rim));
      col+=vec3(.52,.67,.68)*smoothstep(.62,.85,foam)*smoothstep(8.,18.,radius);
    }
    float alpha=mix(.82,.98,garden)*smoothstep(.08,.88,abs(v.y));
    alpha*=1.-smoothstep(1.,16.,v.y);
    alpha*=1.-smoothstep(42.,116.,dist);
    gl_FragColor=vec4(col,alpha);
  }`

const curtain = noise + `
  void main(){
    float u=world.x+world.z;
    vec2 p=vec2(u*2.,world.y*.28+seconds*4.);
    float flow=n(p)*.43+n(p*vec2(4.,1.4)+seconds*.2)*.34+n(p*vec2(11.,3.))*.23;
    float density=smoothstep(.12,.58,flow)*smoothstep(.0,.09,min(st.x,1.-st.x));
    float mist=1.-smoothstep(-39.,-25.,world.y);
    float alpha=(.8*density+.14*mist)*(1.-smoothstep(35.,99.,distance(cameraPosition,world)));
    gl_FragColor=vec4(mix(vec3(.12,.17,.21),vec3(.74,.82,.86),flow+mist*.26),alpha);
  }`

export function waterFeatures() {
  const root = new Group()
  const seconds = { value: 0 }, strength = { value: 0 }
  const sheet = new PlaneGeometry(1, 1)
  const base = { vertexShader, transparent: true, depthWrite: false, side: DoubleSide }
  const stream = new ShaderMaterial({ ...base, uniforms: { seconds }, fragmentShader: curtain })
  function poolAt(z: number, y: number, width: number, length: number, garden: number) {
    const mesh = new Mesh(sheet, new ShaderMaterial({
      ...base, uniforms: { seconds, garden: { value: garden } }, fragmentShader: pool,
    }))
    mesh.scale.set(width, length, 1)
    mesh.position.set(0, y, z)
    mesh.rotation.x = -Math.PI / 2
    root.add(mesh)
  }
  poolAt(-1.5, -.067, 15, 21, 1)
  poolAt(-728, waterLevel, 244, 548, 0)
  // Тонкий слой бегущей воды на подходе к сливу.
  const flow = new Mesh(sheet, new ShaderMaterial({
    ...base, uniforms: { seconds },
    fragmentShader: noise + `
      void main(){
        vec2 p=world.xz*vec2(3.,.73);
        float streak=n(p+vec2(0.,seconds*2.))+n(p*2.5+vec2(0.,seconds*5.))*.45;
        float alpha=smoothstep(.15,1.,st.y);
        gl_FragColor=vec4(vec3(.22,.41,.5)*streak,alpha*(.23+streak*.54));
      }`,
  }))
  flow.position.set(0,-16.97,-480.5)
  flow.scale.set(12,49,1)
  flow.rotation.x = -Math.PI / 2
  root.add(flow)
  function fall(x: number, top: number, z: number, w: number, angle: number) {
    const mesh = new Mesh(sheet, stream)
    mesh.scale.set(w, top - waterLevel + 2, 1)
    mesh.position.set(x, (top + waterLevel - 2) / 2, z)
    mesh.rotation.y = angle
    root.add(mesh)
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      fall(sign*(13+i*5), 10+i*7, -482-i*18, 19, sign*1.25)
    }
    fall(5*sign,-17,-drain-.4,6,0)
    fall(17*sign,29,-548,28,0)
  }
  fall(0, -17.1, -drain-.75, 12, 0)
  const rand = randomSequence(174)
  const lines = new BufferGeometry()
  const points = []
  for (let i = 0; i < 2300; i++) {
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
        alpha=(1.-smoothstep(2.,19.,length(p)))*strength*.35;
        gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+p,1.);
      }`,
    fragmentShader: `varying float alpha;
      void main(){gl_FragColor=vec4(.7,.82,.91,alpha);}`,
  }))
  rain.frustumCulled = false
  root.add(rain)
  return {
    root,
    update(t: number, rainAmount: number) {
      seconds.value = t
      strength.value = rainAmount
      rain.visible = rainAmount > 0
    },
  }
}
