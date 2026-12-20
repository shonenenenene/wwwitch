import { BufferGeometry,DoubleSide,Float32BufferAttribute,LinearMipmapLinearFilter,MeshBasicMaterial,SRGBColorSpace,TextureLoader,type Material } from 'three'

// Tile numbers correspond to the 8 × 4 photographic sheet (top-left origin).
// Size in metres: print width, thickness, print height (diameter/diameter/length for cans).
export const packageSizes=[
  [.092,.013,.055],[.188,.044,.127],[.173,.031,.236],[.070,.061,.205],
  [.085,.019,.092],[.115,.056,.16],[.14,.017,.05],[.143,.016,.062],
  [.128,.016,.068],[.138,.016,.048],[.136,.014,.052],[.165,.019,.057],
  [.118,.018,.14],[.113,.016,.138],[.168,.021,.229],[.14,.02,.205],
  [.092,.028,.169],[.182,.026,.067],[.177,.016,.085],[.069,.069,.132],
  [.069,.069,.132],[.069,.069,.132],[.055,.055,.139],[.069,.069,.132],
] as const
export const softPrints=[0,4,6,7,8,9,10,11,12,13,14,15,16,17,18]
export const familyFor=(tile:number)=>tile===3?10:tile>=19?9:tile===2?8:tile===1||tile===5?7:6
export const packageUv=(tile:number,u:number,v:number):[number,number]=>[((tile%8)*128+4.5+119*u)/1024,1-(Math.floor(tile/8)*128+4.5+119*v)/512]

export function packageFinish(base:Material){
  const m=base.clone() as MeshBasicMaterial
  m.customProgramCacheKey=()=>base.customProgramCacheKey()+'-yard-packs-v1'
  m.onBeforeCompile=(shader,renderer)=>{
    base.onBeforeCompile(shader,renderer)
    shader.vertexShader='#ifdef USE_INSTANCING\nattribute float brandTile;\n#endif\n'+shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
      #if defined(USE_INSTANCING) && defined(USE_MAP)
        // The narrow rolled rims and end caps use the shared bare steel swatch.
        float tile=uv.x>=2. ? 24. : brandTile;
        vec2 face=vec2(uv.x>=2.?uv.x-2.:uv.x,uv.y);
        vec2 px=vec2(mod(tile,8.),floor(tile/8.))*128.+4.5+119.*face;
        vMapUv=vec2(px.x/1024.,1.-px.y/512.);
      #endif`)
    // Tied cloth is part of the flying-paper draw. Its negative UV opts out
    // of package print and preserves the original faded cloth vertex colours.
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #ifdef USE_MAP
      if(vMapUv.x>=0.){
        #include <map_fragment>
      }
      #endif`)
  }
  m.vertexColors=true;m.side=DoubleSide
  if(typeof document!=='undefined'){
    const map=new TextureLoader().load(new URL('./yard-brand-atlas.webp',import.meta.url).href)
    map.colorSpace=SRGBColorSpace;map.minFilter=LinearMipmapLinearFilter;m.map=map
  }
  return m
}

type Point=[number,number,number]
type UV=[number,number]
export function packageGeometry(family:number){
  const pos:number[]=[],uv:number[]=[],ink:number[]=[],idx:number[]=[]
  const vertex=(p:Point,t:UV,shade:number)=>{
    const i=pos.length/3;pos.push(...p);uv.push(...t);ink.push(shade,shade,shade);return i
  }
  const quad=(p:Point[],t:UV[],s:number)=>{const a=p.map((v,i)=>vertex(v,t[i],s));idx.push(a[0],a[1],a[3],a[1],a[2],a[3])}
  const full:UV[]=[[0,0],[1,0],[1,1],[0,1]]
  if(family===6){
    // Crumpled but legible printed film: creased heat-seals and two slightly
    // nicked edges, mostly flat in the middle rather than a twisted sweet.
    const xs=8,zs=5
    for(let j=0;j<zs;j++)for(let i=0;i<xs;i++){
      const u=i/(xs-1),v=j/(zs-1),seal=j===0||j===zs-1
      const x=(u-.5)*(seal?.97:1)+.018*Math.sin(i+3*j)
      const z=v-.5+(seal?.019:.013)*Math.sin(i*2.52+j)
      const y=.14+.82*Math.sin(u*Math.PI)*Math.sin(v*Math.PI)+.13*Math.sin(i*2.4+j*1.1)+(seal?.09*Math.cos(i*3):0)
      const n=vertex([x,Math.max(0,y),z],[u,v],.72+.19*Math.sin(u*Math.PI)+.13*Math.cos(i*2.4+j*1.1)-.13*(seal?1:0))
      if(i&&j)idx.push(n-xs-1,n-xs,n-1,n-xs,n,n-1)
    }
  }else if(family===7){
    const corners:Point[]=[[-.5,.75,-.49],[.47,.66,-.5],[.5,.93,.49],[-.47,1,.48]]
    quad(corners,full,.94)
    const bottom:Point[]=corners.map(([x,,z])=>[x*.98,.003,z*.96])
    for(let i=0;i<4;i++){const j=(i+1)%4;quad([corners[i],corners[j],bottom[j],bottom[i]],[[.05,.03],[.94,.03],[.94,.13],[.05,.13]],i===0?.73:.60)}
    quad(bottom,full,.4)
    // Bent end flap and black seam between its two layers.
    quad([corners[2],corners[3],[-.44,.44,.55],[.45,.54,.56]],[[.98,.83],[.02,.83],[.02,.98],[.98,.98]],.74)
  }else if(family===8){
    // Vacuum tray with an inset film label and an octagonal thermoformed lip.
    const outline=[[-.40,-.5],[.39,-.5],[.5,-.4],[.5,.39],[.4,.5],[-.39,.5],[-.5,.4],[-.5,-.39]]
    const rim:Point[]=outline.map(([x,z])=>[x,.99,z]),lip:Point[]=outline.map(([x,z])=>[x*.92,.78,z*.93]),bottom:Point[]=outline.map(([x,z])=>[x*.8,.02,z*.86])
    const edge:UV[]=[[.06,.02],[.48,.02],[.48,.04],[.06,.04]]
    for(let i=0;i<8;i++){const j=(i+1)%8
      quad([rim[i],rim[j],bottom[j],bottom[i]],edge,.27);quad([rim[i],rim[j],lip[j],lip[i]],edge,.66)
      const a=vertex([0,.80,0],[.5,.5],.99),b=vertex(lip[i],[.5+outline[i][0],.5+outline[i][1]],.88),c=vertex(lip[j],[.5+outline[j][0],.5+outline[j][1]],.88)
      idx.push(a,b,c)
    }
  }else if(family===10){
    // Partly crushed water bottle with moulded ribs, intact screw-cap and a
    // short band of printed film. Far cheaper than layered transparent PET.
    const n=8
    const ring=(i:number,z:number,r:number):Point=>{const a=i*Math.PI/4,c=Math.cos(a),s=Math.sin(a)
      const dent=Math.abs(z+.08)<.24?.09*Math.max(0,c*.83+s*.36):0
      return [(r-dent)*s,.50+(r-dent)*c,z]
    }
    const rings=[[-.50,.14],[-.445,.145],[-.433,.103],[-.37,.11],[-.285,.37],[-.225,.43],[.075,.45],[.116,.38],[.164,.456],[.40,.485],[.476,.5],[.49,.403]]
    for(let k=0;k<rings.length-1;k++)for(let i=0;i<n;i++){
      const label=k===5,u=((i+2)%4)*.25,w=u+.25
      const [z0,r0]=rings[k],[z1,r1]=rings[k+1]
      const cap=k<2,shade=(.72+.24*Math.cos((i+.3)*Math.PI/4))*(cap?.43:1)
      const v0=label?0:.18,v1=label?1:.32
      const start=pos.length/3,off=label?0:2
      quad([ring(i,z0,r0),ring(i+1,z0,r0),ring(i+1,z1,r1),ring(i,z1,r1)],[[u+off,v0],[w+off,v0],[w+off,v1],[u+off,v1]],shade)
      if(!label)for(let j=start;j<start+4;j++){ink[j*3]*=cap?.6:.58;ink[j*3+1]*=cap?.87:.87;ink[j*3+2]*=cap?.65:.79}
    }
    for(const [z,r] of [rings[0],rings[rings.length-1]])for(let i=0;i<n;i++){
      idx.push(vertex([0,.5,z],[2.5,.4],.45),vertex(ring(i,z,r),[2.2,.3],.65),vertex(ring(i+1,z,r),[2.8,.7],.65))
    }
  }else{
    // Side-resting drinks can: pinched waist, rolled beads, inset lid well,
    // eccentric dark opening and a little raised pull tab on the top.
    const n=10
    const ring=(i:number,z:number,r:number):Point=>{const a=i*2*Math.PI/n,c=Math.cos(a),s=Math.sin(a),dent=.055*(1-Math.min(1,Math.abs(z)*3))*Math.max(0,c*.83-s*.25);return [(r-dent)*s,.50+(r-dent)*c,z]}
    const band=(z0:number,r0:number,z1:number,r1:number,v0:number,v1:number,metal:boolean)=>{
      for(let i=0;i<n;i++){const start=((i+2)%5)/5,end=start+.2,k=metal?2:0
        quad([ring(i,z0,r0),ring(i+1,z0,r0),ring(i+1,z1,r1),ring(i,z1,r1)],[[k+start,v0],[k+end,v0],[k+end,v1],[k+start,v1]],(.76+.23*Math.cos((i+.4)*2*Math.PI/n))*(metal?.88:1))
      }
    }
    band(-.495,.422,-.41,.5,.04,.16,true)
    band(-.41,.5,-.02,.475,.085,.48,false);band(-.02,.475,.418,.5,.48,.93,false)
    band(.418,.5,.478,.421,.93,1,false);band(.478,.421,.495,.426,.1,.24,true)
    for(const s of [-1,1]){const z=s*.495
      for(let i=0;i<n;i++){const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n
        idx.push(vertex([0,.5,z-s*.012],[2.5,.5],.61),vertex(ring(i,z,.422),[2.5+.47*Math.sin(a),.5+.47*Math.cos(a)],.8),vertex(ring(i+1,z,.422),[2.5+.47*Math.sin(b),.5+.47*Math.cos(b)],.8))
      }
    }
    quad([[-.115,.32,-.502],[.115,.32,-.502],[.081,.46,-.502],[-.071,.47,-.502]],[[2.1,.1],[2.2,.1],[2.2,.2],[2.1,.2]],.14)
    quad([[-.052,.45,-.506],[.054,.45,-.506],[.061,.61,-.506],[-.061,.61,-.506]],[[2.2,.12],[2.6,.12],[2.6,.62],[2.2,.62]],1.03)
  }
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(pos,3));g.setAttribute('uv',new Float32BufferAttribute(uv,2));g.setAttribute('color',new Float32BufferAttribute(ink,3));g.setIndex(idx);g.computeVertexNormals()
  return g
}
