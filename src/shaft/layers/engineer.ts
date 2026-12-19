import { DoubleSide, Group, Mesh, type Material, type MeshBasicMaterial } from 'three'
import { Batch, type XYZ } from '../batch.ts'
import { cord, shade, tau, tube, turned, type Section } from '../forms.ts'
import { engineerCloth, canvasWeave } from './engineerCloth.ts'
import { spidrwalkPair } from './spidrwalk.ts'

const shadow=0x342c28,leather=0x584535,stitch=0xe0c393, webbing=0x766044, khaki=0x9b805f
const linen=0xc6aa83,brass=0xb48e56,skin=0xd2997a
const {sin,cos}=Math

// Horizontal sections, from the ground up. All heights are measured from
// the soles; the lower edge of the trousers rests on the .495 m bench.
type Band=[height:number,x:number,z:number,width:number,depth:number]
function cloth(m:Batch,bands:Band[],tint:number,fold=.043,count=16){
  const rim=(i:number,j:number):XYZ=>{
    const a=tau*i/count,[y,x,z,w,d]=bands[j]
    const f=1+fold*(sin(7*a+j*.61)+.65*cos(4*a-j*.97))
    return [x+w*f*sin(a),y+fold*.088*sin(5*a+j),z+d*f*cos(a)]
  }
  for(let i=0;i<count;i++){
    const a=tau*(i+.5)/count
    for(let j=1;j<bands.length;j++){
      const light=.84+.16*cos(a+.5)+fold*3*sin(7*a+.61*j)+.075*sin(j*4+a)
      m.quad(rim(i,j-1),rim(i+1,j-1),rim(i+1,j),rim(i,j),shade(tint,light))
    }
  }
}

function legs(m:Batch){
  for(const s of [-1,1]){
    const x=s*.197,z=.466+s*.028
    // The ankle tapers into the low-cut mesh collar beneath the puttee.
    cloth(m,[[.046,x,z,.034,.039],[.101,x,z,.042,.049],[.153,x,z,.046,.054]],shadow,.016)
    cloth(m,[[.099,x,z,.045,.049],[.118,x,z,.05,.058],[.153,x,z,.056,.06],
      [.17,x,z,.066,.069],[.191,x,z,.067,.071]],webbing,.05)
    for(let i=0;i<3;i++){
      const y=.112+i*.022,w=.053+i*.006
      cloth(m,[[y,x,z,w,.005+w],[y+.021,x,z,w+.004,.01+w],[y+.027,x,z,w,.004+w]],i===1?webbing:khaki,.037)
    }
    cloth(m,[[.177,x,z,.066,.071],[.222,x,z,.089,.086],[.25,x,z,.08,.08],
      [.282,x,z,.092,.084],[.344,x,z,.098,.091],[.414,x,z,.091,.077],
      [.457,x,z,.103,.096],[.53,x,z,.09,.09],[.57,x,z,.06,.076]],khaki,.068)
    for(let j=0;j<3;j++){
      const y=.246+j*.059
      cloth(m,[[y,x,z,.091,.093],[y+.033,x,z,.101,.096],[y+.036,x,z,.089,.089]],
        j===1?webbing:linen,.024)
    }
    const hip:XYZ=[s*.105,.596,.057],knee:XYZ=[x,.56,z]
    turned(m,hip,knee,[[-.17,0],[-.08,.111,.094],[.19,.12,.099],[.46,.127,.102],
      [.71,.113,.096],[.95,.096,.092],[1.13,.089,.077],[1.2,.054,.041],[1.22,0]],webbing,13)
    cloth(m,[[.436,x,z,.079,.09],[.474,x,z,.102,.107],[.56,x,z,.11,.115],
      [.617,x,z-.013,.09,.111],[.639,x,z-.024,.063,.071]],leather)
    turned(m,[x,.525,z+.098],[x,.525,z+.126],
      [[0,.078,.08],[.71,.067,.068],[1,.048,.048],[1,0]],0x746655,8)
    for(const dy of [-.027,0,.027])m.box(x,.525+dy,z+.126,.074,.007,.005,shadow)
  }
}

function hand(m:Batch,s:number){
  // Palm facing inwards, back of hand and knuckles facing the visitor.
  const at=(u:number,v:number,d:number):XYZ=>[s*(u-.13*v+.46*d),-v,.29*v+d-.65*u]
  const section=(v:number,w:number,r:number,d:number,i:number,n:number)=>
    at(w*cos(tau*i/n),v,d+r*sin(tau*i/n))
  const palm=[[0,.031,.023,0],[.023,.033,.024,.002],[.058,.04,.021,.005],
    [.088,.041,.016,.006],[.101,.031,.008,.003],[.105,0,0,.003]]
  for(let i=0;i<12;i++){
    const pt=(j:number,k:number)=>{const [v,w,r,d]=palm[j];return section(v,w,r,d,k,12)}
    for(let j=1;j<palm.length;j++)
      m.quad(pt(j-1,i),pt(j-1,i+1),pt(j,i+1),pt(j,i),shade(skin,.77+.28*sin((i+.5)*tau/12)))
  }
  for(const [i,len] of [.074,.082,.076,.061].entries()){
    const u=(i-1.5)*.019,v=.087-.004*(i-1)**2,r=.0103-.00051*i
    const a=at(u,v,.009),b=at(u*1.09,v+len*.48,.006-i*.002)
    const c=at(u*1.16,v+len*.79,-.009-i*.003),d=at(u*1.11,v+len*.92,-.027-i*.004)
    tube(m,at(u*.63,.034,.021),at(u,v,.014),r*.35,0xcc946e,r*.73)
    turned(m,a,b,[[-.08,r*.78],[.13,r*1.03],[.73,r*.91],[.95,r],[1.09,r*.79]],skin,7)
    tube(m,b,c,r*.94,0xc78b68,r*.81)
    turned(m,c,d,[[0,r*.81],[.75,r*.73],[1,r*.48],[1.06,0]],skin,7)
    if(i===2 && s===1)tube(m,at(u,.096,.007),at(u,.103,.006),r*1.1,brass)
  }
  const thumb=[at(-.016,.016,.002),at(-.041,.043,.004),at(-.056,.061,-.008),at(-.056,.082,-.022)]
  for(let j=1;j<thumb.length;j++)tube(m,thumb[j-1],thumb[j],.019-.003*j,skin,.016-.002*j)
}

function coat(m:Batch){
  cloth(m,[[.51,0,.098,.176,.141],[.594,0,.109,.203,.167],[.69,0,.154,.181,.159],
    [.761,0,.192,.192,.149],[.865,0,.235,.22,.151],[.975,0,.301,.238,.126],
    [1.035,0,.334,.154,.097],[1.077,0,.37,.075,.077]],khaki)
  // Satchel, webbing, clasps, shoulder patches and a hanging meter lead.
  cloth(m,[[.584,0,.109,.215,.178],[.642,0,.12,.213,.183]],shadow,.016)
  for(const s of [-1,1]){
    const hem:XYZ=[s*.112,.654,.278],clip:XYZ=[s*.092,.847,.38],strap:XYZ=[s*.122,.995,.42]
    cord(m,[hem,clip,strap,[s*.14,1.052,.33],[s*.14,.96,.175]],.026,leather)
    m.box(...clip,.06,.05,.024,brass)
    m.box(clip[0],clip[1],clip[2]+.013,.044,.032,.01,shadow)
    const u=s*.174
    m.box(u,.699,.298,.092,.132,.068,leather)
    m.box(u,.746,.334,.097,.045,.02,webbing)
    m.box(u,.717,.342,.023,.059,.009,shadow)
    m.box(u,.718,.348,.016,.019,.005,brass)
    const shoulder:XYZ=[s*.201,.985,.307],elbow:XYZ=[s*.2,.697,.432+s*.019]
    const wrist=handOrigin(s)
    const sleeve:Section[]=[[-.16,0],[-.08,.077],[.16,.101],[.32,.089],[.4,.098],
      [.53,.084],[.75,.081],[.82,.09],[.91,.083],[1.07,.065],[1.13,0]]
    turned(m,shoulder,elbow,sleeve,khaki,13)
    turned(m,elbow,wrist,[[0,.079],[.26,.072],[.32,.083],[.45,.069],[.65,.061],[.82,.053],[1,.032],[1,0]],webbing,13)
    for(let j=0;j<4;j++){
      const t=.19+j*.153,r=.081-j*.007
      turned(m,elbow,wrist,[[t,r],[t+.04,r+.003],[t+.158,r-.003]],j===1?0x9e825d:linen)
    }
    turned(m,elbow,wrist,[[.811,.056],[.9,.05],[.915,.047],[.96,.044],[.98,.034]],leather)
    turned(m,elbow,wrist,[[.89,.052],[.925,.05]],brass)
    if(s===1){
      tube(m,[.103,.601,.601],[.12,.608,.636],.034,shadow,.03,12)
      tube(m,[.12,.608,.636],[.123,.61,.641],.028,brass,.021,12)
      tube(m,[.123,.61,.641],[.126,.612,.647],.02,0x293d39)
      m.beam([.127,.613,.649],[.114,.619,.654],.0025,stitch)
      m.beam([.127,.613,.649],[.13,.603,.651],.0016,stitch)
    }
  }
  cord(m,[[.126,.905,.402],[.043,.832,.418],[.016,.747,.377],[-.047,.704,.35],[-.161,.753,.339]],.007,shadow)
  for(const x of [-.02,0,.02])tube(m,[x,.743,.332],[x,.828,.376],.009,brass)
  // A folded scarf closes the coat at the neck.
  for(let i=0;i<4;i++){
    const y=.907+.033*i,z=.32+.009*i,d=.143-.012*i
    cloth(m,[[y,0,z,d+.022,d],[y+.032,0,z,d+.03,d+.011],[y+.051,0,z,d,d-.012]],
      i%2 ? webbing : 0x876b4d,.068,21)
  }
  // The actual cape beneath the ribbons joins their roots to the shoulders.
  cloth(m,[[.922,0,.252,.308,.187],[.995,0,.299,.294,.175],
    [1.046,0,.328,.229,.144],[1.088,0,.356,.169,.118],[1.106,0,.367,.12,.087]],khaki,.064,28)
}

function handOrigin(s:number):XYZ{return [s*.068,.565+s*.02,.593+s*.027]}

// Front projection of the replaceable portrait. The same landmarks describe
// the cheekbones, brow, nose and jaw in metres and the lookup on the photo.
function head(m:Batch,portrait:Batch){
  const profile=[
    [.009,.014,.026,0],[.063,.045,.071,0],[.16,.068,.094,0],[.28,.08,.099,0],
    [.348,.081,.099,.005],[.38,.081,.097,.009],[.402,.081,.095,.011],
    [.431,.079,.092,.014],[.462,.079,.092,.016],[.487,.078,.092,.019],
    [.509,.078,.092,.020],[.538,.078,.092,.019],[.558,.077,.092,.020],
    [.577,.077,.092,.022],[.596,.076,.092,.023],[.609,.076,.092,.022],
    [.622,.075,.092,.019],[.635,.075,.093,.011],[.654,.074,.094,0],[.726,.07,.096,0],
    [.758,.069,.095,0],[.795,.066,.092,0],[.866,.056,.091,0],
    [.927,.039,.084,0],[.954,.019,.073,0],[.96,0,.056,0],
  ]
  const half=[.051,.105,.17,.22,.28,.35,.42,.49,.56,.63,.7,.79,.87,.94,1]
  const sections=[...half.map(x=>-x).reverse(),0,...half]
  function point(j:number,i:number):XYZ{
    const [v,w,d,nose]=profile[j],k=sections[i],x=k*w
    const hollow=Math.exp(-(((Math.abs(x)-.037)/.026)**2+((v-.43)/.06)**2))
    const eye=Math.exp(-(((Math.abs(x)-.037)/.02)**2+((v-.43)/.033)**2))
    const cheek=Math.exp(-(((Math.abs(x)-.047)/.019)**2+((v-.56)/.09)**2))
    const tip=Math.exp(-(((v-.604)/.045)**2))
    const bridge=nose*Math.exp(-((x/(.013+.005*tip))**2))
    const wing=.006*tip*Math.exp(-(((Math.abs(x)-.017)/.007)**2))
    const z=.01+(d-.01)*Math.sqrt(1-k*k)+bridge+wing-.007*hollow+.005*eye+.008*cheek
    return [x,.119-v*.246,z]
  }
  // Give the eyelids a larger patch of the surface, fading the UV change
  // out before the eyebrows, temples and bridge of the nose.
  const vertex=(j:number,i:number):[XYZ,number,number]=>{
    const p=point(j,i),v=profile[j][0],u=.499+p[0]*3.69
    const dx=u-(p[0]<0 ? .359 : .637),dy=v-.431
    const falloff=Math.exp(-((dx/.121)**6+(dy/.081)**4))
    return [p,u-.375*dx*falloff,v-.473*dy*falloff]
  }
  for(let j=1;j<profile.length;j++)for(let i=1;i<sections.length;i++){
    const eyeLight=.115*Math.exp(-(((Math.abs(sections[i])-.46)/.29)**2+((profile[j][0]-.438)/.044)**2))
    const light=1+eyeLight-.49*sections[i]**4-.52*Math.max(0,1-profile[j][0]*2.2)
    portrait.patchPolygon([vertex(j,i-1),vertex(j,i),vertex(j-1,i),vertex(j-1,i-1)],
      [0,0,1024,1024],shade(0xfff5e9,light))
  }
  // A low, projecting peak shades the brow. The opening narrows at the
  // temples while the cloth widens and drops into the shoulder mantle.
  const rings=[
    [.006,.009,-.156,-.044],[.1,.132,-.111,-.024],[.137,.179,-.055,-.019],
    [.131,.174,.022,-.016],[.114,.147,.069,-.021],[.097,.12,.089,-.025],
    [.091,.112,.092,-.025],[.086,.108,.085,-.026],[.082,.102,.049,-.021],
    [.069,.091,.005,-.017],
  ]
  const hoop=(j:number,i:number):XYZ=>{
    const a=i*tau/36,[w,h,z,y]=rings[j]
    const c=cos(a),s=sin(a),front=Math.min(1,j/5),peak=Math.max(c,0)
    const fold=1+.032*sin(6*a-.47*j)+.018*cos(11*a+.67*j)
    return [w*fold*s*(1-.12*c)+.008*peak*peak,y+h*fold*c+.008*s-.021*front*peak*(1-peak),
      z+front*(.034*peak**3-.025*s*s)+.006*sin(3*a+.46*j)]
  }
  const dyes=[shadow,webbing,0x897353,0x887253,0x907b59,0x998462,0xb79e75,0x69573c,shadow,0x201c17]
  for(let i=0;i<36;i++){
    for(let j=1;j<rings.length;j++){
      const a=i*tau/36
      m.quad(hoop(j-1,i),hoop(j-1,i+1),hoop(j,i+1),hoop(j,i),
        shade(dyes[j],.9+.15*cos(a)+.11*sin(6*a-j*.47)))
    }
    m.beam(hoop(6,i),hoop(6,i+1),.0025,0xbda77f)
    if(i%2)m.beam(hoop(5,i),hoop(5,i+1),.001,0x63533f)
  }
  // The top fold clears the nose and covers the lips, then rises at the ears.
  for(let k=0;k<4;k++){
    const edge=(i:number,j:number):XYZ=>{
      const a=(i/28-.5)*3.94,s=sin(a),c=cos(a)
      const [v,bulge]=[[0,0],[.055,.004],[.18,.003],[.51,.009],[.81,.005],[1,-.005]][j]
      const drape=.0025*sin(6*a+k*2)+.0017*cos(12*a-v*4+k)
      const w=.104+.009*k+bulge,h=.066+.007*k
      const rise=k===0 ? .049*s*s : .043*(1-c)
      const y=-.042-k*.04+rise-h*v+s*[.01,-.029,.026,-.036][k]
      return [s*w,y+drape,(.103+k*.007+bulge+drape)*c-.004*k*k]
    }
    for(let i=0;i<28;i++)for(let j=1;j<6;j++){
      const tint=[0xa18b69,0x847153,0x97805e,0x726048][k]
      const light=[0,1.21,.85,1.03,.86,.54][j]*(.89+.096*cos((i-12)*.15)+.061*sin(i*1.25+k))
      m.quad(edge(i,j-1),edge(i+1,j-1),edge(i+1,j),edge(i,j),shade(tint,light))
    }
  }
}

export function seatedEngineer(base:Material,faceMaterial:Material,shoes:Material=base){
  const root=new Group(),torso=new Group(),hood=new Group()
  const fabric=base.clone() as MeshBasicMaterial
  fabric.map=canvasWeave()
  fabric.onBeforeCompile=base.onBeforeCompile
  fabric.customProgramCacheKey=base.customProgramCacheKey.bind(base)
  fabric.side=DoubleSide
  root.name='SeatedEngineer'
  torso.name='Engineer • breathing'
  hood.name='Engineer • hood'
  root.add(torso)
  torso.add(hood)
  const lower=new Batch(),coatBatch=new Batch(),cowl=new Batch(),face=new Batch()
  legs(lower);lower.attach(root,fabric)
  spidrwalkPair(root,shoes)
  coat(coatBatch);coatBatch.attach(torso,fabric)
  head(cowl,face);cowl.attach(hood,fabric);face.attach(hood,faceMaterial)
  hood.position.set(-.018,1.166,.471)
  const cloth=engineerCloth(fabric)
  torso.add(cloth.mesh)
  const hands=[-1,1].map(s=>{
    const group=new Group(),b=new Batch()
    group.name=s<0?'Engineer • right hand':'Engineer • left hand'
    hand(b,s);b.attach(group,fabric);group.position.set(...handOrigin(s));root.add(group)
    return group
  })
  root.traverse(part=>{
    if(!(part instanceof Mesh) || part.material!==fabric || part===cloth.mesh)return
    const {position:p,uv}=part.geometry.attributes
    for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+.69*p.getZ(i))*3,(p.getY(i)+.48*p.getZ(i))*3)
  })
  function update(seconds:number,still:boolean,jet?:import('three').Vector3){
    const t=still ? 0 : seconds
    const breath=.78*sin(t*1.54)+.22*sin(t*3.08)
    torso.rotation.x=.009*breath
    torso.position.set(0,.007*breath,-.0057*breath)
    hood.rotation.set(.21+.018*breath,-.165+.012*sin(.63*t),.077,'YXZ')
    const flex=Math.max(0,sin(.75*t))**12
    hands[0].rotation.x=-.079*flex
    hands[0].rotation.z=.055*flex
    hands[1].rotation.z=.023*sin(t*1.5)
    cloth.update(t,still,jet)
  }
  update(0,true)
  return {root,update}
}
