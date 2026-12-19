import {
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, DoubleSide, Euler, Float32BufferAttribute, Uint8BufferAttribute,
  Group, Matrix4, Mesh, MeshBasicMaterial, Quaternion, SphereGeometry, Vector3, type Material,
} from 'three'

type Point = [number, number, number]
type Band = [y:number, x:number, z:number, width:number, depth:number]
type Transform = (point:Point)=>Point
type UV = [number, number]
type Patch = (u:number,v:number)=>UV
const origin:Transform=p=>p
const ink=0x241e23, velvet=0x56232c, brass=0x96816c, gold=0xc8ac82, ivory=0xe5d6bf
const bisque=0xd6bca6
const wool=0x827979, claret=0xb16263, ribbonRed=0x913e4e, flax=0xefe3cf
const up = new Vector3(0,1,0), light = new Vector3(-.38,.67,.59).normalize()
const rotate=(x=0,y=0,z=0)=>new Quaternion().setFromEuler(new Euler(x,y,z))
const lerp=(a:Point,b:Point,t:number):Point=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
const {sin,cos,PI}=Math
const strip=<T>(n:number,point:(t:number,i:number)=>T)=>Array.from({length:n+1},(_,i)=>point(i/n,i))

// 512 × 256 sheet. The white swatch in the top left preserves solid vertex colours.
const plain:Patch=()=>[16,16]
const brocade:Patch=(u,v)=>[259+122*u,4+120*v]
const silk:Patch=(u,v)=>[387+122*u,4+120*v]
const lace:Patch=(u,v)=>[258+123*u,131+24*v]
const hair:Patch=(u,v)=>[387+122*u,131+121*v]

// Every layer, including the face and the trunk, is in the same static draw.
export function buildPlatformDoll(material?:Material) {
  const root = new Group()
  root.name = 'porcelain-service-doll'
  const positions:number[]=[],colors:number[]=[],indices:number[]=[],uvs:number[]=[],flex:number[]=[]
  const matrix=new Matrix4(), color=new Color(), p=new Vector3(), n=new Vector3()
  function vertex(point:Point,tint:number,shade:number,[u,v]:UV=plain(0,0)) {
    positions.push(...point);flex.push(0);color.setHex(tint)
    colors.push(color.r*shade,color.g*shade,color.b*shade)
    uvs.push(u/512,1-v/256)
  }
  function shape(geo:BufferGeometry,at:Point,size:Point,angle:Quaternion,tint:number,place:Transform=origin) {
    matrix.compose(new Vector3(...at),angle,new Vector3(...size))
    const offset=positions.length/3, a=geo.getAttribute('position'), b=geo.getAttribute('normal')
    for(let i=0;i<a.count;i++){
      p.fromBufferAttribute(a,i).applyMatrix4(matrix)
      n.fromBufferAttribute(b,i).applyQuaternion(angle)
      vertex(place(p.toArray()),tint,.74+.38*n.dot(light))
    }
    const index=geo.index!
    for(let i=0;i<index.count;i++)indices.push(offset+index.getX(i))
    geo.dispose()
  }
  const ellipsoid=(at:Point,size:Point,tint:number,angle=rotate(),place=origin,width=7,height=4)=>
    shape(new SphereGeometry(1,width,height),at,size,angle,tint,place)
  const box=(at:Point,size:Point,tint:number)=>shape(new BoxGeometry(),at,size,rotate(),tint)
  function bar(a:Point,b:Point,r1:number,r2:number,tint:number,steps=6,place:Transform=origin){
    const d=new Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    shape(new CylinderGeometry(r2,r1,d.length(),steps),lerp(a,b,.5),[1,1,1],
      new Quaternion().setFromUnitVectors(up,d.normalize()),tint,place)
  }
  function surface(rows:Point[][],patch:Patch,tint:number,shade:(j:number,i:number)=>number){
    const start=positions.length/3, width=rows[0].length
    rows.forEach((r,j)=>r.forEach((v,i)=>vertex(v,tint,shade(j,i),patch(i/(width-1),j/(rows.length-1)))))
    for(let j=0;j<rows.length-1;j++)for(let i=0;i<width-1;i++){
      const a=start+j*width+i,b=a+1,c=a+width,d=c+1
      indices.push(a,b,c,b,d,c)
    }
  }
  function cord(points:Point[],radius:number,tint:number,taper=false) {
    const rims=points.map((point,i)=>{
      const axis=new Vector3(...points[Math.min(i+1,points.length-1)]).sub(new Vector3(...points[Math.max(0,i-1)])).normalize()
      const a=new Vector3(0,1,0)
      if(Math.abs(a.dot(axis))>.92)a.set(1,0,0)
      a.cross(axis).normalize()
      const b=axis.clone().cross(a),r=radius*(taper ? 1-.83*i/(points.length-1):1)
      return strip(3,t=>new Vector3(...point).addScaledVector(a,r*cos(t*PI*2)).addScaledVector(b,r*sin(t*PI*2)).toArray())
    })
    surface(rims,plain,tint,(_j,i)=>.85+.36*sin(i*2*PI/3-.55))
  }

  // Cross sections run from the collar down to the hem with a seam at the back.
  function garment(bands:Band[],steps:number,patch:Patch,folds=0,place=origin,tint=0xffffff){
    const rows=bands.map(([y,x,z,w,d],j)=>strip(steps,t=>{
      const a=PI-2*PI*t,f=1+folds*(cos(a*9+j*.31)+.46*sin(5*a))
      return place([x+w*f*sin(a),y,z+d*f*cos(a)])
    }))
    surface(rows,patch,tint,(j,i)=>.83-.38*cos(i*2*PI/steps)+folds*3*sin(i*18*PI/steps-j*.31))
    return rows
  }

  // Cast brackets on a timber transit chest, with the feet tucked under the skirt.
  box([0,.153,-.084],[.51,.304,.373],0x383330)
  box([0,.307,-.084],[.531,.038,.388],0x514638)
  for(const s of [-1,1]){
    box([s*.201,.153,-.085],[.039,.306,.384],0x73604b)
    box([s*.201,.31,-.085],[.043,.044,.393],0x8d7555)
    box([s*.208,.138,-.282],[.067,.084,.013],0x373433)
    bar([s*.208,.14,-.291],[s*.208,.14,-.301],.012,.011,brass)
    const shoe:Transform=([x,y,z])=>[.105*s+x+z*s*.17,y,z+.395-s*.019]
    ellipsoid([0,.048,.052],[.066,.045,.117],0x422b27,rotate(),shoe)
    ellipsoid([0,.022,.045],[.07,.021,.131],ink,rotate(),shoe)
    cord(strip(9,t=>shoe([.064*sin(2*PI*t),.033,.05+.119*cos(2*PI*t)])),.004,brass)
    bar([0,.05,-.036],[0,.25,-.125],.055,.061,ink,8,shoe)
    for(let j=0;j<3;j++)bar([-.022,.097-j*.007,.052+j*.019],[.022,.097-j*.007,.052+j*.019],.003,.003,brass,4,shoe)
  }

  // Full gathered skirt. The front travels over the knees while the back pools on the chest.
  const skirtBands=[
    [.541,.122,.11,.08,.115],[.466,.181,.205,.128,.16],[.451,.206,.344,.183,.16],
    [.428,.23,.395,.243,.16],[.369,.257,.433,.289,.148],[.22,.297,.453,.322,.09],
    [.136,.329,.49,.35,.053],[.103,.342,.504,.369,.042],[.067,.36,.519,.38,.032],
  ]
  const skirt=skirtBands.map(([y,w,z,spread,back],j)=>strip(36,(t):Point=>{
    const a=PI-2*PI*t, front=Math.max(0,cos(a)),fold=sin(11*a+.26*j)+.36*cos(7*a-.46*j)
    const q=.009+j*.0015
    return [(w+q*fold)*sin(a)-.024*front,
      y+front*(j>4?.033:.014)*sin(a*4+.5)+.011*sin(a*7+j*.4),
      (z-back)*.5+((z+back)*.5+q*fold)*cos(a)-spread*(1-front)*.20]
  }))
  surface(skirt.slice(0,7),silk,flax,(j,i)=>1.63-.48*cos(i*PI/18)+.36*sin(11*i*PI/18-.26*j))
  const trim=(row:Point[])=>row.map(([x,y,z]):Point=>[x*1.013,y,z*1.013])
  surface([trim(skirt[6]),trim(skirt[7]),trim(skirt[8])],lace,0xecd2b2,(_,i)=>.84-.26*cos(i*PI/18))
  cord(trim(skirt[6]),.004,brass)
  // Two long split overskirt panels falling diagonally away from the hands.
  for(const s of [-1,1]){
    const flap=skirt.slice(0,8).map((row,j)=>strip(12,(_t,k):Point=>{
      const [x,y,z]=row[18+s*(k+Math.min(5,j))]
      return [x*1.08+s*.007,y+.012,z*1.07+.006]
    }))
    surface(flap,brocade,wool,(j,i)=>1.15+.34*sin(i*2+j*.2))
    cord(flap.map(row=>row[0]),.0045,brass)
    cord(flap[7],.004,brass)
  }
  garment([
    [.876,0,-.035,.051,.056],[.841,0,-.036,.143,.092],[.787,0,-.037,.19,.121],
    [.705,0,-.025,.163,.136],[.6,0,-.013,.126,.098],[.536,0,-.006,.137,.105],
    [.48,0,0,.181,.131],
  ],18,brocade,.035,origin,wool)
  for(const s of [-1,1])cord([[s*.076,.758,.082],[s*.055,.67,.109],[s*.039,.578,.085],[s*.059,.51,.127]],.0033,brass)
  for(let i=0;i<4;i++){
    const y=.673-i*.037,z=.114-.026*sin(i*1.02)
    bar([0,y,z-.012],[0,y,z+.004],.011,.008,brass)
  }

  // Tailored sleeves follow the elbow into the lap. Rotating each section
  // lets the cuff and its lace finish square to the wrist.
  for(const s of [-1,1]){
    const wrist:Point=[s*.096,.529-s*.019,.263-s*.013]
    const sleeve=[
      [.15,.814,-.05,.048,0],[.178,.775,-.045,.079,.13],[.198,.726,-.042,.073,.15],
      [.209,.64,-.016,.055,.27],[.212,.565,.016,.059,.76],[.199,.538,.065,.064,1.08],
      [.173,.534,.135,.059,1.39],[.146,.535,.195,.046,1.46],[.128,.534-s*.016,.221-s*.014,.055,1.5],
      [.115,.533-s*.018,.238-s*.014,.051,1.5],
    ].map(([x,y,z,r,tilt],j)=>strip(12,(t):Point=>{
      const a=PI-2*PI*t,q=r*(1+.1*sin(6*a-.74*j))
      return [x*s+q*sin(a),y+q*cos(a)*sin(tilt),z+q*cos(a)*cos(tilt)+s*q*sin(a)*.56*sin(tilt)]
    }))
    surface(sleeve.slice(0,8),silk,wool,(j,i)=>1.15+.33*sin(i*2.7+j*.74))
    surface(sleeve.slice(7),lace,ivory,()=>1.32)
    cord(sleeve[9],.0035,ivory)
    bar([s*.146,.535,.193],wrist,.039,.022,0xb49684,8)
    const hand:Transform=([v,h,d])=>[
      wrist[0]-s*(v*.91-d*.415),wrist[1]+h-v*(s<0?.29:.16)-.14*d,
      wrist[2]+d*.91+v*.415,
    ]
    // Tapered cross sections from the wrist to the knuckles, then curved
    // fingers. The upper hand drapes across the other's metacarpals.
    const carve=(bands:Band[],sides:number,tint:number)=>{
      const rows=bands.map(([v,h,d,w,r])=>strip(sides,t=>hand([v,h+r*cos(t*2*PI),d+w*sin(t*2*PI)])))
      surface(rows,plain,tint,(_,i)=>.78+.29*cos(i*2*PI/sides-.32))
    }
    carve([[-.013,0,0,.022,.018],[.012,0,0,.021,.017],[.038,.001,-.003,.031,.018],
      [.066,.002,0,.034,.014],[.079,.001,0,.031,.01],[.083,-.003,0,.019,.004]],8,bisque)
    carve([[-.009,0,0,.025,.023],[-.004,0,0,.026,.023],[0,0,0,.024,.021]],8,brass)
    for(const [i,len] of [.062,.068,.063,.049].entries()){
      const d=(i-1.5)*.016,base=.071-.002*(i-1)**2,r=.0082-i*.00038
      const curl=.023+i*.002
      carve([[base,.002,d,r,r],[base+len*.42,.002,d*1.06,r*.92,r*.86],
        [base+len*.8,-curl*.48,d*1.1-.002,r*.78,r*.74],
        [base+len,-curl,d*1.11-.005,r*.58,r*.52],
        [base+len+.002,-curl-.002,d*1.11-.005,.001,.001]],5,0xdfc9b3)
    }
    carve([[.019,0,-.013,.012,.014],[.042,.002,-.029,.011,.011],
      [.062,.004,-.043,.009,.009],[.083,-.003,-.047,.006,.007],[.087,-.006,-.047,.001,.001]],6,bisque)
  }
  bar([0,.792,-.032],[0,.952,-.04],.055,.046,bisque,12)
  // Scalloped capelet and a fan of pleated lace under the chin.
  const mantle=garment([
    [.875,0,-.038,.067,.072],[.845,0,-.041,.17,.104],[.814,0,-.039,.228,.151],
    [.76,0,-.029,.25,.175],[.713,0,-.023,.26,.18],[.674,0,-.02,.265,.185],
  ],30,brocade,.047,([x,y,z])=>[x,y-.18*Math.max(z,0)*(1-Math.abs(x)*3)+.012*sin(x*39),z],claret)
  surface([trim(mantle[4]),trim(mantle[5])],lace,ivory,()=>.93)
  cord(trim(mantle[5]),.0045,brass)
  const collar=garment([
    [.909,0,-.037,.076,.073],[.882,0,-.036,.065,.069],[.852,0,-.019,.096,.11],
    [.808,0,-.004,.137,.149],
  ],24,lace,.108)
  cord(collar[3],.0032,ivory)
  for(const s of [-1,1]){
    const chain=strip(10,(f):Point=>[s*.175*f,.77-.039*sin(PI*f)+.018*f,.153-.046*f*f])
    cord(chain,.0028,gold)
    bar(chain[10],[s*.175,.788,.117],.011,.01,brass)
    const ribbon=strip(5,(t)=>strip(2,(k):Point=>[
      s*(.012+t*.101+(k-.5)*.033),.765-t*.185+.017*sin(6*t)+.014*k,.159+.02*sin(PI*t)-.055*t**4]))
    surface(ribbon,brocade,ribbonRed,(_j,i)=>i===1?2:1)
  }
  ellipsoid([0,.77,.154],[.037,.047,.015],brass)
  ellipsoid([0,.77,.164],[.028,.036,.012],0x275451)
  ellipsoid([-.01,.783,.176],[.006,.009,.002],0xbddecc)
  bar([0,.735,.167],[0,.699,.17],.004,.003,gold)
  ellipsoid([0,.699,.17],[.009,.015,.008],ivory)

  // A shallow upward gaze, towards the standing visitor. Each horizontal
  // section of the bisque head is registered to the portrait in atlas pixels.
  const tilt=rotate(-.33,.038,-.092),neck=new Vector3(-.013,1.018,-.009)
  const head:Transform=q=>new Vector3(...q).multiplyScalar(.966).applyQuaternion(tilt).add(neck).toArray()
  const profile=[
    // atlas y, half width, jaw/temple depth, centre depth, nose projection
    [253,19,49,60,0],[246,40,36,72,0],[235,57,20,78,0],[221,71,7,76,0],
    [211,78,1,77,0],[204,82,-1,83,0],[198,84,-3,81,0],[192,85,-4,85,0],
    [185,87,-6,82,0],[168,90,-7,84,1],[163,91,-6,85,8],[157,92,-5,85,21],
    [151,93,-5,85,23],[141,94,-6,85,19],[128,95,-7,85,13],[116,95,-7,84,9],
    [106,94,-6,83,6],[96,93,-5,85,4],[84,92,-4,91,1],[75,92,-4,94,0],
    [56,90,-6,94,0],[33,83,-8,84,0],[12,62,-8,61,0],[2,34,-8,36,0],
  ]
  const sections=[-1,-.974,-.88,-.75,-.6,-.49,-.38,-.27,-.19,-.135,-.084,0,.084,.135,.19,.27,.38,.49,.6,.75,.88,.974,1]
  function facePoint(j:number,i:number):Point{
    const [y,w,side,center,nose]=profile[j],k=sections[i],x=k*w
    const orbit=Math.exp(-(((Math.abs(x)-43)/26)**2+((y-105)/16)**2))
    const cheek=Math.exp(-(((Math.abs(x)-54)/28)**2+((y-139)/24)**2))
    const lip=Math.exp(-(((y-197)/11)**2))
    const z=side+(center-side)*Math.sqrt(1-k*k)+nose*Math.exp(-((x/13)**2))+
      6*cheek-6*orbit-4*lip*Math.min(1,Math.abs(k)*2)
    return head([x*.00095,(122-y)*.00092,z*.001])
  }
  const face=profile.map((_,j)=>sections.map((_,i)=>facePoint(j,i)))
  surface(face,(u,v)=>{
    const [y,w]=profile[Math.round(v*(profile.length-1))]
    return [129+sections[Math.round(u*(sections.length-1))]*w,y]
  },0xfff9f4,(_j,i)=>1.07-.38*sections[i]**4)
  const skull=profile.filter((_,i)=>i%3===0||i===profile.length-1).map(([y,w,z])=>strip(6,(t):Point=>
    head([.00095*w*cos(t*PI),.00092*(122-y),z*.001-w*.0011*sin(t*PI)])))
  surface(skull,hair,0xdbbca2,()=>.75)

  // Paint flexibility along individual locks, not by atlas coordinates: the
  // skull also uses the hair tile. Keep crown roots and attachments rigid.
  function freeLength(start:number,columns:number,path:Point[]){
    const end=path.length-1,reach=Math.min(1,Math.abs(path[0][1]-path[end][1])/.32)
    for(let i=1;i<=end;i++){
      const along=Math.max(0,(i/end-.17)/.83)
      const w=Math.round(255*reach*along*along)
      for(let k=0;k<columns;k++)flex[start+i*columns+k]=w
    }
  }
  // Thin tapered ribbons break the silhouette around the curled, solid locks.
  function strand(path:Point[],width:number,tint:number){
    const rows=path.map(([x,y,z],i)=>{
      const a=path[Math.max(0,i-1)],b=path[Math.min(i+1,path.length-1)]
      const angle=Math.atan2(b[1]-a[1],b[0]-a[0])
      const r=width*(1-(i/(path.length-1))**2)
      return [-1,0,1].map(k=>head([x-k*r*sin(angle),y+k*r*cos(angle),z+(1-Math.abs(k))*r*.47]))
    })
    const start=flex.length
    surface(rows,hair,tint,(_,i)=>i===1?1.32:.78)
    freeLength(start,3,path)
  }
  for(const s of [-1,1]){
    const sweep=strip(7,(t)=>strip(7,(u):Point=>{
      const a=u*1.88
      return head([s*(.113*t-.003),.086-.053*t*t+.055*sin(a),
        .105-.06*u*u-.028*t*t])
    }))
    surface(sweep,(u,v)=>hair(v,u),flax,(j,i)=>.91+.22*cos(i*2+j*.39))
    for(let k=0;k<3;k++){
      const locks=strip(11,(t):Point=>{
        const curl=t*10+k*2+s*.49
        const crown=Math.max(0,1-t*6)**2
        return [s*(.092+.017*k+.023*sin(curl)*t+.026*t*t-.052*crown),
          .112-t*(.348+k*.031+s*.016),.07-.031*k+.012*cos(curl)+.04*t*t-.021*crown]
      })
      const lock=locks.map(([x,y,z],i):Band=>[y,x,z,.023*(1-(i/11)**2),.03*(1-(i/11)**2)])
      const start=flex.length
      garment(lock,5,hair,.06,head,k===0?flax:0xc2b39f)
      freeLength(start,6,locks)
      if(k===0)strand(locks.map(([x,y,z],i)=>[x+s*.009,y,z+.031*(1-(i/11)**2)]),.006,ivory)
    }
    // Offset part and soft fringe. Leave the eyes visible from above.
    strand([[-.012,.121,.078],[.008*s,.103,.101],[.029*s,.094,.112],[.052*s,.081+s*.01,.109],
      [.077*s,.066+s*.012,.098],[.092*s,.048,.083],[.085*s,.017,.089]],.019,flax)
    strand([[-.012,.107,.099],[.009*s,.091,.115],[.029*s,.076+s*.01,.119],[.056*s,.062+s*.011,.111],
      [.069*s,.044,.094],[.067*s,.023,.087]],.007,ivory)
    strand([[.097*s,.055,.098],[.121*s,-.013,.079],[.153*s,-.068,.064],
      [.159*s,-.12,.071],[.144*s,-.159,.07],[.169*s,-.21,.038],[.182*s,-.217,.025]],.012,flax)
    strand([[.112*s,-.047,.082],[.142*s,-.078,.09],[.151*s,-.104,.094],
      [.145*s,-.139,.091],[.162*s,-.153,.076]],.005,ivory)
    strand([[.094*s,-.015,.094],[.078*s,-.063,.093],[.086*s,-.105,.125],
      [.075*s,-.153,.157],[.053*s,-.18,.158]],.006,flax)
    const drop:Point=[s*.101,-.041,.058]
    bar(drop,[s*.105,-.095,.071],.0025,.0018,gold,5,head)
    ellipsoid([s*.105,-.099,.071],[.008,.014,.008],ivory,rotate(),head,6,4)
  }

  // A wired, fan-shaped headdress, a lace lining, and long mourning veil.
  const hood=[
    [.118,.116,.082],[.142,.149,.092],[.162,.166,.057],
    [.16,.159,-.037],[.135,.142,-.107],[.086,.092,-.152],[0,0,-.17],
  ].map(([w,h,z],j)=>strip(30,(t,i)=>{
    const a=(4.7-Math.max(j-2,0)*.59)*(t-.5),r=1+(j<2?.027:.012)*cos(i*PI)
    return head([w*sin(a)*r,.015+h*cos(a)*r,z-.035*(1-cos(a))])
  }))
  surface(hood.slice(1),brocade,wool,(j,i)=>1.35+.32*sin(i*2.9+j*.21))
  surface(hood.slice(0,2),lace,0xffefda,(_,i)=>.85+.22*cos(i*PI))
  cord(hood[0],.004,ivory)
  cord(hood[2],.004,brass)
  const veil=strip(10,(v,j)=>strip(24,(u):Point=>{
    const a=PI*(u-.5),f=1+.055*sin(a*12+j*.44)
    const reach=.14+.163*v+.052*sin(v*PI)
    return [-.017+reach*sin(a)*f,1.07-v*(.64+.054*cos(a))+.024*v*sin(a*7),
      -.032-(.18+.055*v+.061*sin(PI*v))*cos(a)*f+.024*sin(v*PI)]
  }))
  surface(veil.slice(0,10),silk,wool,(_,i)=>.85+.36*sin(i*1.61))
  surface(veil.slice(9),lace,0xe5c7a6,()=>1)
  for(const i of [0,24])cord(veil.map(row=>row[i]),.0045,brass)
  // Vellum rosette and two trailing ribbons above the left ear.
  for(const s of [-1,1]){
    const tail=strip(7,(v,j)=>strip(2,(t):Point=>head([
      -.147+s*(.015+.025*v)-.013*sin(v*4)+.031*(t-.5),.046-.292*v+.028*s*v+.011*t,
      .071+.013*cos(j*1.8+t)-v*v*.03,
    ])))
    surface(tail,brocade,ribbonRed,(_,i)=>i===1?2:1)
    cord(tail.map(row=>row[0]),.0028,brass)
  }
  for(let i=0;i<9;i++){
    const a=i*2.4,r=.036-i*.0029
    ellipsoid([-.132+r*cos(a),.044+r*sin(a),.086+.003*i],[r*.85,.016,.009],
      i%3 ? velvet:0x9b4240,rotate(.2,.3,a+1.15),head,6,4)
  }
  ellipsoid([-.132,.044,.116],[.01,.01,.006],gold,rotate(),head,6,4)
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(positions,3))
  geo.setAttribute('color',new Float32BufferAttribute(colors,3))
  geo.setAttribute('uv',new Float32BufferAttribute(uvs,2))
  geo.setAttribute('hairFlex',new Uint8BufferAttribute(flex,1,true))
  geo.setIndex(indices)
  root.add(new Mesh(geo,material??new MeshBasicMaterial({vertexColors:true,side:DoubleSide,toneMapped:false})))
  return root
}
