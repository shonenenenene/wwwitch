import { CatmullRomCurve3, Vector3 } from 'three'
import type { Batch, XYZ } from '../batch.ts'
import { shade, tube } from '../forms.ts'
import { dollRadioSite, servicePanelPoint, servicePoint } from '../serviceWalk.ts'

const radius=.016, deck=.017
const P=servicePanelPoint,S=servicePoint
const outlet=[-.32,-.258] as const
const top=(h:number)=>P(outlet[0],h,outlet[1])
function R(u:number,h:number,d:number):XYZ {
  const {x,y,z,yaw}=dollRadioSite,c=Math.cos(yaw),s=Math.sin(yaw)
  return [x+u*c+d*s,y+h,z-u*s+d*c]
}

export function apronCord():XYZ[]{
  const onFloor=[
    P(-.98,deck,-.24),S(8.63,deck,13.18),S(9.27,deck,12.99),S(9.90,deck,13.18),
    S(10.49,deck,13.39),S(11.04,deck,13.30),S(11.66,deck,12.97),S(12.05,deck,13.05),
    S(12.55,deck,13.46),S(13.13,deck,13.65),R(.49,deck-.55,-.11),
  ]
  const slack=new CatmullRomCurve3(onFloor.map(p=>new Vector3(...p)))
    .getPoints(50).map(p=>p.toArray())
  // Cup on the relay lid, soft drop past its plinth, irregular slack on the
  // plates, then up the back corner of the crate into the radio's side socket.
  return [
    top(1.814),top(1.90),top(1.942),P(-.335,1.976,-.258),P(-.367,1.996,-.258),
    P(-.414,1.996,-.258),P(-.474,1.973,-.259),P(-.546,1.931,-.26),
    P(-.626,1.903,-.26),P(-.702,1.883,-.259),P(-.738,1.847,-.258),
    P(-.752,1.785,-.255),P(-.748,1.65,-.248),P(-.734,1.38,-.239),
    P(-.728,.89,-.237),P(-.734,.55,-.25),P(-.740,.29,-.25),P(-.750,.174,-.252),
    P(-.775,.09,-.25),P(-.828,.037,-.247),P(-.890,.019,-.243),
    ...slack,
    R(.448,-.526,-.124),R(.420,-.502,-.137),R(.406,-.449,-.146),R(.406,-.23,-.15),
    R(.394,-.128,-.15),R(.398,-.061,-.15),R(.40,-.02,-.15),R(.39,.004,-.15),
    R(.367,.02,-.15),R(.313,.02,-.15),
  ]
}

export function addRadioFeed(m:Batch){
  const rubber=0x202122, steel=0x6f7269, strain=0x313431, dark=0x262929
  const points=apronCord().map(p=>new Vector3(...p))
  // Shared rings keep the silhouette continuous around bends. Baked highlights
  // read as matte black rubber, not a second glossy or emissive material.
  const sides=6,side=new Vector3(0,0,1),light=new Vector3(-.25,.84,.48)
  const rings=points.map((p,i)=>{
    const axis=points[Math.min(i+1,points.length-1)].clone().sub(points[Math.max(i-1,0)]).normalize()
    side.addScaledVector(axis,-axis.dot(side)).normalize()
    const up=axis.clone().cross(side)
    return Array.from({length:sides},(_,j)=>{
      const a=2*Math.PI*j/sides
      const n=side.clone().multiplyScalar(Math.cos(a)).addScaledVector(up,Math.sin(a))
      return {p:p.clone().addScaledVector(n,radius).toArray(),shade:shade(rubber,.75+1.05*Math.max(0,n.dot(light)))}
    })
  })
  for(let i=1;i<rings.length;i++)for(let j=0;j<sides;j++){
    const k=(j+1)%sides,a=rings[i-1][j],b=rings[i-1][k],c=rings[i][k],d=rings[i][j]
    m.quad(a.p,b.p,c.p,d.p,[a.shade,b.shade,c.shade,d.shade])
  }
  // Low-profile locknut and molded strain relief separate the radio branch
  // from the two taller porcelain power-line bushings.
  tube(m,top(1.811),top(1.837),.057,steel,.057,6)
  tube(m,top(1.837),top(1.876),.037,dark,.034,8)
  tube(m,top(1.868),top(1.926),.028,strain,.019,8)
  for(const [h,u,d] of [[1.38,-.734,-.239],[.55,-.734,-.25]]){
    m.beam(P(-.659,h,d),P(u,h,d),.011,steel)
    tube(m,P(u,h-.014,d),P(u,h+.014,d),.023,strain,.023,7)
  }
  m.beam(R(.370,-.274,-.152),R(.407,-.274,-.151),.011,steel)
  tube(m,R(.405,-.285,-.152),R(.405,-.263,-.152),.022,strain,.022,7)
  tube(m,R(.305,.02,-.15),R(.329,.02,-.15),.038,steel,.038,7)
  tube(m,R(.327,.02,-.15),R(.354,.02,-.15),.028,dark,.026,7)
  tube(m,R(.352,.02,-.15),R(.371,.02,-.15),.022,strain,.018,7)
}
