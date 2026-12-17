import {
  DataTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter, MeshBasicMaterial,
  RepeatWrapping, RGBAFormat, SRGBColorSpace, UnsignedByteType, TextureLoader, type Texture,
} from 'three'

type Surface = 'ceramic' | 'iron'
const saturate=(v:number)=>Math.max(0,Math.min(1,v))
function hash(x:number,y:number,seed=13){
  let h=(Math.imul(x+337,0x1f1f1f1f)^Math.imul(y+754,0x6ab23091)^seed)|0
  h=Math.imul(h^(h>>>16),0x45d9f3b)
  return ((h^(h>>>15))>>>0)/4294967296
}

// All noise fields wrap on powers of two. Mipmaps prevent the grout and speckle
// from becoming sparkling black lines on a phone when seen across the basin.
function sample(x:number,y:number,count:number,seed:number){
  const u=x*count,v=y*count,ix=Math.floor(u),iy=Math.floor(v)
  const a=u-ix,b=v-iy, s=a*a*(3-2*a),t=b*b*(3-2*b)
  const H=(dx:number,dy:number)=>hash((ix+dx)&(count-1),(iy+dy)&(count-1),seed)
  return ((1-s)*H(0,0)+s*H(1,0))*(1-t)+((1-s)*H(0,1)+s*H(1,1))*t
}

export function poolSurface(kind:Surface){
  const n=kind==='iron'?128:256, data=new Uint8Array(n*n*4)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x/n,v=y/n,fine=hash(x,y,849),spot=sample(u,v,16,658),cloud=sample(u,v,4,816)
    let r:number,g:number,b:number
    if(kind==='ceramic'){
      const tx=x>>5,ty=y>>5,choice=hash(tx,ty,799),lx=x&31,ly=y&31
      const edge=Math.min(lx,ly,31-lx,31-ly)
      const glint=(lx===2 || ly===29)?9:0
      const chip=Math.max(0,1-edge*.37)*Math.max(0,(spot-.52)*2.1)
      const shift=(fine-.5)*8+(spot-.5)*11+(cloud-.5)*18
      const value=156+choice*53+shift+glint-chip*70
      r=value-12;g=value+5;b=value+7
      if(edge===0 || (edge===1 && (lx===1 || ly===1))){
        const grout=79+spot*29+fine*19
        r=grout*.86;g=grout*.95;b=grout
      }else if(choice>.958 && ly>=7 && Math.abs(ly-4-lx*.67-(Math.sin(lx*.49)*1.8))<.8){
        r*=.59;g*=.64;b*=.67
      }
    }else{
      const patina=saturate((.54*cloud+.46*spot+fine*.10-.47)*4.7)
      const f=120+36*spot+fine*21
      r=f+patina*11; g=f*(1-.46*patina); b=f*(1-.62*patina)
    }
    const i=4*(y*n+x)
    data[i]=r;data[i+1]=g;data[i+2]=b;data[i+3]=255
  }
  const map=new DataTexture(data,n,n,RGBAFormat,UnsignedByteType)
  map.wrapS=map.wrapT=RepeatWrapping;map.colorSpace=SRGBColorSpace
  map.generateMipmaps=true;map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter
  map.anisotropy=2;map.name='pool-'+kind;map.needsUpdate=true
  return map
}

// Don't request large level textures from the title scene, or upload an image before
// its decoded data is available. If the photo is unavailable the tiled fallback stays.
export function attachPoolPhoto(mat:MeshBasicMaterial, asset:'pool-tile-photo'|'pump-metal-photo'){
  let started=false,dead=false,photo:Texture|null=null
  return {
    show(){
      if(started || dead || typeof document==='undefined')return
      started=true
      const base=import.meta.env?.BASE_URL ?? '/'
      new TextureLoader().load(base+asset+'.webp',texture=>{
        if(dead){texture.dispose();return}
        texture.wrapS=texture.wrapT=RepeatWrapping
        texture.magFilter=LinearFilter;texture.minFilter=LinearMipmapLinearFilter
        texture.colorSpace=SRGBColorSpace;texture.anisotropy=4;texture.name=asset
        // Match 80 cm square tiles to the eight-cell UV period of the fallback.
        if(asset==='pool-tile-photo')texture.repeat.set(8/4,8/6)
        photo=texture;mat.map=texture;mat.needsUpdate=true
      },undefined,()=>{})
    },
    dispose(){dead=true;photo?.dispose()},
  }
}

// Baked fixture layout, not dozens of point lights. The periodic nearest-fixture
// distance is constant cost regardless of the hall length. One clock for all material types.
export function poolFinish(map:Texture|null,seconds:{value:number},luminous=false){
  const mat=new MeshBasicMaterial({map,vertexColors:true,side:DoubleSide,toneMapped:false})
  mat.onBeforeCompile=shader=>{
    shader.uniforms.poolSeconds=seconds
    shader.vertexShader='varying vec3 vPoolPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n vPoolPoint = (modelMatrix * vec4(transformed,1.)).xyz;')
    shader.fragmentShader='varying vec3 vPoolPoint; uniform float poolSeconds;\n'+shader.fragmentShader.replace('#include <colorspace_fragment>',`
      #include <colorspace_fragment>
      vec3 p=vPoolPoint;
      float station=-p.z;
      vec3 ray=p-cameraPosition;
      float range=max(length(ray),0.01);
      float side=step(-11.,p.x);
      float repeatD=abs(mod(station-586.-12.*side+12.,24.)-12.);
      float wallD=min(abs(p.x+64.),abs(p.x-42.));
      vec3 nearest=vec3(wallD*.112, (p.y+55.)*.103, repeatD*.104);
      float sconce=1./(1.+dot(nearest,nearest));
      vec2 bottom=vec2(wallD*.12,(p.y+81.)*.17);
      float edgeGlow=1./(1.+dot(bottom,bottom)+repeatD*repeatD*.025);
      vec2 shaft=vec2(min(abs(p.x+30.),abs(p.x-16.))*.102,(p.y+43.)*.103);
      float crown=1./(1.+dot(shaft,shaft)+.04*repeatD*repeatD);
      float shallow=smoothstep(-105.,-42.,p.y);
      // Twin floodlights rake the rim of the impeller from the basin ceiling.
      vec3 impellerToLight=vec3((p.x+63.)*.052,(p.y+64.)*.065,(station-701.)*.052);
      float fanSpot=1./(1.+dot(impellerToLight,impellerToLight));
      float conduit=1./(1.+.0625*(station-701.)*(station-701.)+.27*(p.y+96.5)*(p.y+96.5));
      vec3 col=gl_FragColor.rgb;
      ${luminous?'col*=vec3(.76,1.,1.06);':`
      vec2 ca=p.xz*vec2(.52,.46)+vec2(.34,-.29)*p.y;
      float curr=poolSeconds*.31;
      float wave=sin(ca.x+.72*sin(ca.y+curr))+cos(1.48*ca.y+.80*sin(ca.x*.84-curr*.8));
      float ripple=pow(max(0.,1.-abs(wave)*2.0),3.);
      // Damp streaks start at anchors and seams, with a warmer iron-rich core.
      float drip=sin(p.z*.88+sin(p.z*.19)+p.x*.37);
      float streak=smoothstep(.86,.99,drip+.039*sin(p.y*.59+.8*sin(p.z*1.6)));
      float rust=streak*(.32+.68*smoothstep(-88.,-57.,p.y))*(.5+.5*sin(p.z*.08+p.x*.13))*.49;
      col=mix(col,col*vec3(.91,.55,.37),rust);
      float incident=.25+.17*shallow+.41*sconce+.25*edgeGlow+.24*crown+.37*fanSpot+.19*conduit;
      col*=incident*vec3(.57,.82,1.);
      col+=ripple*(.046*sconce+.053*crown+.019+.021*fanSpot)*vec3(.39,.73,1.);
      `}
      float up=clamp(.5+.5*ray.y/range,0.,1.);
      vec3 mist=mix(vec3(.019,.074,.126),vec3(.054,.158,.225),up*up);
      float haze=1.-exp(-range*range*.000061);
      gl_FragColor.rgb=mix(col,mist,haze*${luminous?'.91':'.96'});
    `)
  }
  mat.customProgramCacheKey=()=>luminous?'pool-luminaire-v2':'pool-immersed-v2'
  return mat
}
