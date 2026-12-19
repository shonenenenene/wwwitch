import { DataTexture, DoubleSide, Float32BufferAttribute, Group, LinearFilter, LinearMipmapLinearFilter, MeshBasicMaterial, RepeatWrapping, ShapeUtils, SRGBColorSpace, Vector2, Vector3, type Material, type Mesh } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Batch, type XYZ } from '../batch.ts'
import { shade, tau, turned, tube } from '../forms.ts'

export const LEFT_GRIP = new Vector3(0, -.077, -.225)
export const BL_BASE_Y = -.252
export const blowerOutlet = [0,-.087,-.687] as const
export const BLOWER_TRIGGER_TRAVEL = .018
export function setGarageBlowerTrigger(group:Group,pressure:number){
  const mesh=group.children[0] as Mesh
  mesh.morphTargetInfluences![0]=Math.max(0,Math.min(1,pressure))
}

// A single small original material sample: dusty injection-moulded grain.
// Object-space projected UVs keep the grain continuous across the shell joint.
function mouldGrain(){
  const n=64,data=new Uint8Array(n*n*4)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    let h=Math.imul(i+1,2891336453)^Math.imul(j+71,1597334677)
    h=Math.imul(h^(h>>>16),2246822507)>>>0
    const fleck=(h&127)===0?-12:0
    const v=Math.round(238+((h>>>24)-128)*.066+3*Math.sin(tau*i/n)*Math.cos(2*tau*j/n)+fleck)
    const p=(j*n+i)*4;data[p]=v+2;data[p+1]=v;data[p+2]=v-2;data[p+3]=255
  }
  const t=new DataTexture(data,n,n);t.colorSpace=SRGBColorSpace;t.generateMipmaps=true
  t.wrapS=t.wrapT=RepeatWrapping;t.minFilter=LinearMipmapLinearFilter;t.magFilter=LinearFilter
  t.name='Mould stipple and workshop dust';t.needsUpdate=true
  return t
}

// Centrifugal, cordless floor blower. DUB183's side intake and offset discharge,
// modelled as a worn workshop tool, not a brand replica. Units: metres; the
// rear trigger grip is the origin and the outlet looks down local -Z.
export function buildGarageBlower(baseMaterial?: Material): Group {
  const b = new Batch()
  const enamel=0x71857c, pale=0x95a399, lip=0x556a64, seam=0x303d3b
  const rubber=0x393e3d, worn=0x666961, voidCol=0x1b201e, metal=0xa9a89a, safety=0xb47d46
  const y=-.131,z=-.124
  // Extruded side profiles (x axis). The edge varies in brightness as
  // its normal turns. No decal planes on coincident casing faces.
  function casting(x:number,hw:number,yz:[number,number][],color:number,batch=b){
    const l:XYZ[]=yz.map(([h,v])=>[x-hw,h,v])
    const r:XYZ[]=yz.map(([h,v])=>[x+hw,h,v])
    const tris=ShapeUtils.triangulateShape(yz.map(([h,v])=>new Vector2(h,v)),[])
    for(const [a,i,j] of tris){
      batch.planarTriangle(l[j],l[i],l[a],shade(color,1.04),1)
      batch.planarTriangle(r[a],r[i],r[j],shade(color,.86),1)
    }
    for(let i=0;i<yz.length;i++){
      const j=(i+1)%yz.length
      const angle=Math.atan2(yz[j][0]-yz[i][0],yz[j][1]-yz[i][1])
      batch.quad(l[i],r[i],r[j],l[j],shade(color,.84+.15*Math.cos(angle)))
    }
  }
  // Motor volute, folded perimeter and split mould line. The air leaves the
  // top tangent of the snail instead of a pipe stuck through the impeller.
  const motor=(a:number,c:number,profile:[number,number,number?][],col:number,n=20)=>
    turned(b,[a,y,z],[c,y,z],profile,col,n)
  motor(-.068,.068,[[0,.087,.089],[.05,.103,.106],[.18,.114,.117],[.88,.114,.117],[.97,.104,.108],[1,.09,.093],[1,0]],enamel)
  motor(-.006,.002,[[0,.1144,.1175],[.32,.116,.119],[.77,.116,.119],[1,.1144,.1175]],seam)
  // Tangential duct transition, radiused coupling and the original's visible
  // twist lock. Forehand can support the reinforced collar, away from intake.
  casting(0,.055,[[-.036,-.104],[-.031,-.191],[-.047,-.259],[-.105,-.260],[-.152,-.169],[-.138,-.103]],enamel)
  const inlet:XYZ=[0,-.077,-.195], outlet:XYZ=[0,-.087,-.319]
  turned(b,inlet,outlet,[[0,.054,.047],[.21,.059,.053],[.66,.054,.049],[.74,.048,.045],[1,.045,.042]],lip,16)
  turned(b,inlet,outlet,[[.28,.059,.054],[.3,.061,.056],[.53,.060,.055],[.56,.055,.05]],rubber,16)
  for(const s of [-1,1]) b.box(s*.053,-.075,-.270,.009,.017,.031,safety)
  // Straight round extension with the same axis all the way to the outlet.
  // Its round bore stays open at the end; the inner baffle is recessed 44 mm.
  const [,nozzleY,nozzleEnd]=blowerOutlet,segments=20
  type Ring=[number,number]
  const profile:Ring[]=[
    [-.308,.043],[-.335,.043],[-.389,.033],[-.525,.033],[-.603,.033],
    [-.674,.034],[-.684,.035], [nozzleEnd,.033],
    [nozzleEnd,.0278],[-.645,.0278],[-.643,0],
  ]
  const rim=([v,r]:Ring,i:number):XYZ=>[Math.cos(tau*i/segments)*r,nozzleY+Math.sin(tau*i/segments)*r,v]
  profile.forEach((section,k)=>{
    if(!k)return
    for(let i=0;i<segments;i++){
      const c=k>=9?voidCol:k===8?worn:k===7?0x4c5049:rubber
      b.quad(rim(profile[k-1],i),rim(section,i),rim(section,i+1),rim(profile[k-1],i+1),
        shade(c,.83+.17*Math.sin(tau*(i+.35)/segments)))
    }
  })
  // Slash ribs moulded into the socket. Restrained tooling marks, not random
  // spots distributed over every component.
  for(const [v,r] of [[-.350,.042],[-.363,.040],[-.376,.037]]) turned(b,[0,nozzleY,v],[0,nozzleY,v-.006],[[0,r],[.22,r+.002],[1,r]],0x545851,segments)
  // Intake is on port side: recessed screen, radial spokes and scuffed
  // concentric guards. The opposite side is a recognisably different cover.
  motor(-.064,-.09,[[0,.091],[.24,.099],[.72,.094],[.99,.083],[1,.077],[.66,.074],[.66,0]],rubber)
  motor(-.085,-.089,[[0,.074],[1,.073],[1,0]],voidCol)
  const grate:XYZ[]=[]
  for(let i=0;i<6;i++){
    const a=tau*(i+.22)/6, edge=(r:number,o:number):XYZ=>[
      -.092+(r-.032)*.058,y+r*Math.cos(a)-o*Math.sin(a),z+r*Math.sin(a)+o*Math.cos(a)]
    b.quad(edge(.026,-.003),edge(.077,-.006),edge(.077,.002),edge(.026,.002),shade(worn,.95+i*.015))
  }
  for(const r of [.028,.05,.077]){
    grate.length=0
    for(let i=0;i<22;i++)grate.push([-.092,y+r*Math.cos(tau*i/22),z+r*Math.sin(tau*i/22)])
    for(let i=0;i<grate.length;i++)b.beam(grate[i],grate[(i+1)%grate.length],r>.07?.0028:.002,lip)
  }
  motor(-.086,-.094,[[0,.022],[.81,.022],[1,.018],[1,0]],lip,12)
  motor(.062,.079,[[0,.094],[.23,.098],[1,.079],[1,0]],lip)
  for(let i=-2;i<=2;i++){
    const h=y+i*.014, span=.049-Math.abs(i)*.005
    b.box(.080,h,z+.002,.003,.006,2*span,seam)
    b.box(.082,h+.0045,z+.004,.004,.0028,2*span,pale)
  }
  for(const side of [-1,1])for(const a of [.43,2.38,4.14]){
    const h=y+.099*Math.cos(a),v=z+.095*Math.sin(a)
    tube(b,[side*.063,h,v],[side*.071,h,v],.0053,metal,.0041,6)
  }
  // Rear frame: a closed loop with a real void for the operator's knuckles,
  // soft grip and trigger set into its forward lip. Battery is on slide rails.
  casting(0,.037,[[.037,-.024],[.054,-.02],[.067,.006],[.069,.082],[.053,.111],
    [.031,.116],[.021,.096],[.035,.069],[.04,.016],[.025,-.003]],enamel)
  const gripA:XYZ=[0,-.076,.023],gripB:XYZ=[0,.046,-.016]
  turned(b,gripA,gripB,[[0,.032,.028],[.09,.029,.026],[.28,.025,.024],[.77,.025,.024],[.94,.031,.025],[1,.031,.025]],rubber,12)
  for(const f of [.22,.32,.42,.52,.62,.72]){
    turned(b,gripA,gripB,[[f,.026,.025],[f+.035,.0268,.0254],[f+.047,.025,.024]],worn,10)
  }
  // Trigger slides rearward into a dark moulded socket when squeezed. Its
  // orange pad sits ahead of the overmould, not in the top of the handle.
  casting(0,.036,[[.037,-.026],[.033,-.048],[.003,-.047],[-.007,-.032],[-.003,-.022]],voidCol)
  const actuator=new Batch()
  casting(0,.018,[[.027,-.035],[.030,-.056],[.024,-.062],[.008,-.062],[-.002,-.053],[-.004,-.043],[.005,-.033]],safety,actuator)
  // Visible side ears and raised ridges project past the handguard; the lower
  // pad still sits under the fingertip. Both ears travel on the same slider.
  casting(0,.047,[[.027,-.036],[.036,-.046],[.035,-.057],[.029,-.063],[.023,-.057],[.025,-.040]],0xb87943,actuator)
  for(const s of [-1,1]){
    for(const v of [-.048,-.054,-.059])actuator.box(s*.034,.034,v,.018,.004,.0028,0xdaaa77)
  }
  for(const h of [.009,.015,.021])actuator.box(0,h,-.062,.026,.0026,.003,0xd19356)
  casting(0,.028,[[.053,.105],[.032,.122],[-.144,.098],[-.179,.068],[-.176,.046],[-.154,.047],[-.128,.074],[.028,.095]],lip)
  casting(0,.052,[[-.055,.019],[-.059,.040],[-.131,.061],[-.171,.069],[-.181,.038],[-.164,-.083],[-.118,-.094],[-.079,-.048]],enamel)
  casting(0,.043,[[-.146,-.075],[-.145,.108],[-.160,.124],[-.184,.114],[-.187,-.073]],rubber)
  const battery:[number,number][]=[[-.177,-.078],[-.177,.124],[-.190,.147],[-.233,.148],[-.249,.134],[-.249,-.069],[-.235,-.084],[-.191,-.087]]
  casting(0,.052,battery,0x444c48)
  b.box(0,-.19,.147,.058,.018,.009,safety)
  for(const s of [-1,1]){
    for(let i=0;i<4;i++)b.box(s*.052,-.217,.063+i*.011,.005,.033,.004,0x656e63)
    b.box(s*.053,-.207,-.019,.0018,.024,.069,0x747b6d)
    b.box(s*.0543,-.208,-.019,.0015,.008,.055,0x444f49)
    for(let i=0;i<3;i++)b.box(s*.0555,-.208,-.036+i*.012,.0015,.0035,.008,metal)
    b.box(s*.035,BL_BASE_Y+.003,.078,.018,.006,.105,rubber)
    b.box(s*.037,BL_BASE_Y+.003,-.128,.018,.006,.068,rubber)
  }
  // Stamped service number and a short scraped lower edge on the flat sides.
  // Three letters' worth of geometry is cheaper than an extra texture pass.
  const glyph=['111011100111','100010100001','111011100001','101010100010','111011100010']
  for(const s of [-1,1]){
    b.box(s*.0528,-.143,.009,.0023,.022,.060,seam)
    const face=s*.0542,px=.0035
    for(let row=0;row<5;row++)for(let col=0;col<12;col++)if(glyph[row][col]==='1'){
      const v=.009+s*(col-5.5)*px, h=-.143+(2-row)*px
      b.quad([face,h-px*.43,v-px*.46],[face,h-px*.43,v+px*.46],
        [face,h+px*.43,v+px*.46],[face,h+px*.43,v-px*.46],col<4?0xbba882:0xc2beab)
    }
    b.box(s*.0538,-.242,.077,.0019,.0026,.047,0x73766a)
    b.box(s*.054,-.212,.104,.0018,.003,.022,0x73766a)
  }
  b.box(0,.060,.073,.028,.007,.020,voidCol)
  b.box(0,.065,.073,.012,.007,.014,safety)
  const group=new Group()
  const mat=baseMaterial?baseMaterial.clone() as MeshBasicMaterial:new MeshBasicMaterial()
  if(baseMaterial){ mat.onBeforeCompile=baseMaterial.onBeforeCompile; mat.customProgramCacheKey=baseMaterial.customProgramCacheKey.bind(baseMaterial) }
  mat.map=mouldGrain();mat.vertexColors=true;mat.side=DoubleSide
  mat.name='Worn enclosure, ribbed intake, rubber and enamel'
  b.attach(group,mat)
  const moving=new Group();actuator.attach(moving,mat)
  const mesh=group.children[0] as Mesh
  const body=mesh.geometry,button=(moving.children[0] as Mesh).geometry
  mesh.geometry=mergeGeometries([body,button])
  const { position, uv }=mesh.geometry.attributes
  const triggerOffset=new Float32Array(position.count*3)
  const mountEnd=body.attributes.position.count+button.attributes.position.count
  for(let i=body.attributes.position.count;i<mountEnd;i++)triggerOffset[i*3+2]=BLOWER_TRIGGER_TRAVEL
  mesh.geometry.morphTargetsRelative=true
  mesh.geometry.morphAttributes.position=[new Float32BufferAttribute(triggerOffset,3)]
  mesh.updateMorphTargets()
  body.dispose();button.dispose()
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
    uv.setXY(i,(x*.79+z*.84)*8,(y+.21*x-.31*z)*8)
  }
  group.name='GarageElectricBlower'
  group.children[0].name='Blower shell, grille, trigger, battery and open nozzle'
  return group
}

