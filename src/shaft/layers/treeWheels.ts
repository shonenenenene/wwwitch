import { Group, Mesh, PlaneGeometry, ShaderMaterial, type Material } from 'three'
import { Batch } from '../batch.ts'
import { yardTree } from '../repairYard.ts'
import { axleX, axleZ, parkedCart, wheelRadius } from '../treeCart.ts'
import { drum, wire } from './machinery.ts'

const {x,z}=yardTree
const iron=0x323937, zinc=0x93937f, rust=0x8c4f30
export const frameHeight=.29

// Ванна, сетка и стойки навеса приварены к одной раме из швеллеров.
export function chassis(m:Batch){
  const b=m.box.bind(m)
  for(const s of [-1,1]){
    const v=z+s*.65
    b(x,.045,v,2.77,.077,.102,iron)
    for(const h of [.011,.084])b(x,h,v,2.78,.017,.155,h<.05 ? rust : 0x686854)
    b(x+s*1.29,.047,z,.134,.093,1.32,iron)
    b(x+s*axleX,.039,z,.17,.074,1.24,0x555850)
    for(const u of [-axleX,-.67,.67,axleX]){
      b(x+u,.048,v+s*.057,.113,.07,.013,rust)
      b(x+u,.049,v+s*.07,.038,.033,.02,zinc)
    }
  }
  const u=x+1.303
  wire(m,[[u,.06,z-.416],[u,.815,z-.416],[u,.879,z-.35],
    [u,.879,z+.35],[u,.815,z+.416],[u,.06,z+.416]],.03,0xb28b50)
  drum(m,2,u,.879,z,.043,.524,0x282925)
  for(const s of [-1,1]){
    drum(m,2,u,.879,z+s*.257,.047,.03,rust)
    m.beam([u,.41,z+s*.416],[x+1.104,.064,z+s*.416],.019,iron)
  }
}

function caster(material:Material){
  const pivot=new Group()
  const tire=new Batch(),fork=new Batch()
  drum(tire,0,0,0,0,wheelRadius,.099,0x252928,0x171d1c)
  drum(tire,0,0,0,0,.084,.103,iron,0xae743b)
  drum(tire,0,0,0,0,.057,.107,iron,0x554435)
  for(const s of [-1,1]){
    tire.box(s*.054,.073,0,.006,.026,.018,0xf5c679)
    fork.box(s*.065,.067,0,.019,.157,.068,zinc)
    fork.box(s*.066,.017,0,.021,.065,.076,0x5d584d)
  }
  drum(fork,0,0,0,0,.023,.174,iron,zinc)
  fork.box(0,.141,0,.155,.018,.104,iron)
  drum(fork,1,0,.16,0,.078,.032,0x74624c)
  tire.attach(pivot,material)
  fork.attach(pivot,material)
  return pivot
}

function contactShadow(){
  const shadow=new Mesh(new PlaneGeometry(4,2.8),new ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 offset;
      void main(){
        offset=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 offset;
      void main(){
        vec2 p=abs(offset);
        float d=length(max(p-vec2(1.02,.42),0.));
        float wheel=distance(p,vec2(${axleX},${axleZ}));
        float a=.46*(1.-smoothstep(.0,.79,d))+.51*(1.-smoothstep(.03,.24,wheel));
        gl_FragColor=vec4(.019,.032,.025,a);
      }`,
  }))
  shadow.rotation.x=-Math.PI/2
  shadow.position.set(x,.023-frameHeight,z)
  return shadow
}

export function mountCart(group:Group,material:Material){
  const origin=parkedCart()
  const hub=caster(material)
  const wheels:Group[]=[]
  group.position.y=frameHeight
  group.add(contactShadow())
  for(const axle of origin.wheels){
    const wheel=hub.clone()
    wheel.position.set(x+axle.x,wheelRadius-frameHeight,z+axle.z)
    group.add(wheel)
    wheels.push(wheel)
  }
  return (cart=origin)=>{
    const c=Math.cos(cart.yaw),s=Math.sin(cart.yaw)
    group.rotation.y=cart.yaw
    group.position.x=cart.x-(c*x+s*z)
    group.position.z=cart.z+s*x-c*z
    for(let i=0;i<wheels.length;i++){
      const wheel=wheels[i],state=cart.wheels[i]
      wheel.rotation.y=state.heading-cart.yaw
      wheel.children[0].rotation.x=state.roll
    }
  }
}
