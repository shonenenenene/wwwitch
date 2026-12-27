import { kitLighting } from '../components/Scene/ps1.ts'

// Шейдеры выводят цвет в той же палитре, что и PS1-материал сцены.
export const surfaceVertex = `
  varying vec3 world;
  varying vec2 st;
  void main(){
    st=uv;
    world=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`

export const noise = `
  uniform float seconds;
  float hash(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float n(vec2 p) {
    vec2 i=floor(p),f=smoothstep(0.,1.,fract(p));
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
               mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
  }
  vec3 palette(vec3 color){
    return floor(max(color,vec3(0.))*46. + .5) / 46.;
  }`

const surface = noise + `
  varying vec3 world;
  varying vec2 st;
  uniform float flash, shaftBlack, wetAdapt;
  uniform vec4 flare;
  uniform vec4 wakes[4];
  ${kitLighting}

  // Те же светильники и радиусы, что у бетона. Пена не светится сама.
  vec3 waterLight(vec3 rgb) {
    if (shaftBlack < .5) return rgb*wetAdapt;
    vec3 dir = world-cameraPosition;
    float dist = max(length(dir),.001);
    return darkKitLight(rgb,world,dir/dist,dist) + shaftStormLight(rgb,world,dist,flash);
  }
  bool unlitWater(){
    return shaftBlack>.5 && flare.w+arc.w+flash<=0. && lampCount==0;
  }

  // Кольцевой фронт от капли или следа ноги. xy — наклон, z — гребень.
  vec3 ring(vec2 p, float age, float speed) {
    float r=length(p);
    float d=r-speed*age;
    float wave=sin(d*49.);
    float amp=exp(-abs(d)*9.) * smoothstep(0.,.08,age)*(1.-smoothstep(.15,1.3,age));
    return vec3(p/max(.001,r)*wave, max(0.,wave))*amp;
  }
  vec3 wake(vec2 p) {
    vec3 result=vec3(0.);
    for(int i=0;i<4;i++){
      vec4 v=wakes[i];
      result+=ring(p-v.xy,seconds-v.z,1.4)*v.w;
    }
    return result;
  }
  vec3 drops(vec2 p, float rate) {
    // Капля успевает затухнуть, пока круг находится в пределах ячейки.
    vec2 cell=floor(p);
    float seed=hash(cell);
    float age=fract(seconds*rate+seed)*1.4;
    vec2 q=fract(p)-.5+vec2(seed-.5,hash(cell+7.)-.5)*.24;
    return ring(q,age,.31)*(1.-smoothstep(.32,.38,length(q)));
  }`

export const mirrorVertex = `
  uniform mat4 textureMatrix;
  varying vec4 projected;
  varying vec2 st;
  varying vec3 world;
  void main() {
    st=uv;
    projected=textureMatrix*vec4(position,1.);
    world=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`

export const mirrorFragment = surface + `
  varying vec4 projected;
  uniform sampler2D tDiffuse;
  uniform float flood, impactZ, impactSpacing;

  vec2 slope(vec2 p) {
    // Перекрёстная рябь с длинным и коротким периодами.
    float t=seconds;
    vec2 q=p*vec2(2.4,4.6)+vec2(.21,-.37)*t;
    q+=n(q*.64-t*.21)*1.7;
    vec2 a=vec2(n(q), n(q+11.))-.5;
    vec2 b=vec2(n(q*3.1+t*1.14),n(q*2.87-t*.72+9.))-.5;
    vec2 swell=vec2(sin(p.x*.91+p.y*.41+t*1.04),cos(p.y*1.16-p.x*.37-t*.87));
    vec2 capillary=vec2(sin(q.y*4.1+b.x*9.),cos(q.x*4.7+a.y*6.));
    return a+.48*b+.26*swell+.09*capillary;
  }

  void main(){
    if(unlitWater())discard;
    vec3 view=cameraPosition-world;
    float dist=length(view);
    vec3 eye=view/max(.001,dist);
    vec2 p=world.xz;
    float t=seconds;
    float edge=1.-smoothstep(mix(220.,48.,flood),mix(485.,108.,flood),dist);
    if(edge<.002) discard;
    vec2 field=p;
    float current=flood*smoothstep(0.,.55,st.y);
    field.y+=t*flood*7.;
    field.x+=flood*.16*sin(field.y*.85+p.x*2.7);
    vec2 waves=slope(field);
    vec3 rings=wake(p);
    if(flood>.5){
      rings+=drops(p*1.2,1.8);
    }
    vec2 wave=waves*(.17+current*.29)+rings.xy*.12;
    vec3 normal=normalize(vec3(wave.x,1.,wave.y));
    vec3 reflected=reflect(-eye,normal);
    float fresnel=pow(1.-clamp(dot(normal,eye),0.,1.),3.);
    vec3 light=normalize(vec3(.32,.54,-1.));
    float spec=pow(max(0.,dot(light,reflected)),160.);
    vec3 tint=vec3(.032,.086,.117);
    if(view.y<=.03) {
      // Снизу поверхность ловит свет из прохода, оставаясь полупрозрачной.
      float bleed=pow(max(0.,dot(-eye,light)),3.);
      vec3 surfaceColor=mix(vec3(.052,.233,.32),vec3(.63,.9,1.),clamp(.24+bleed*.72+waves.x*.48,0.,1.));
      float pool=(1.-smoothstep(880.,898.,-world.z))*(1.-smoothstep(18.,21.,abs(world.x)));
      surfaceColor=mix(surfaceColor,vec3(.05,.37,.34)*(.89+.45*waves.y),pool*.88);
      float a=edge*(1.-smoothstep(4.,19.,-view.y))*smoothstep(.0,.45,-view.y);
      gl_FragColor=vec4(palette(waterLight(surfaceColor)),a*(.74-waves.x*.4));
      return;
    }
    vec2 uv=projected.xy/max(projected.w,.0001);
    uv+=wave*vec2(.08,.24)*clamp(7./dist,.22,1.);
    vec3 col=tint;
    // В шахте нет глобального отражения и его отдельного рендер-прохода.
    if(shaftBlack<.5){
      vec3 mirror=texture2D(tDiffuse,clamp(uv,.002,.998)).rgb;
      mirror=sqrt(max(mirror,vec3(0.)));
      col=mix(tint,mirror*vec3(.82,.92,1.),.34+.63*fresnel);
    }
    col+=vec3(1.,.92,.7)*(spec*.88+pow(max(0.,dot(light,reflected)),24.)*.11)*(1.-flood);
    col=mix(col,vec3(.43,.51,.56),smoothstep(80.,415.,dist)*(1.-flood));
    col+=vec3(.57,.84,.83)*rings.z*.58;
    float opacity=.87+fresnel*.12;
    if(flood<.5){
      float pool=(1.-smoothstep(884.,898.,-world.z))*(1.-smoothstep(19.,21.,abs(world.x)));
      col=mix(col,col*vec3(.43,.86,.69)+vec3(.004,.077,.069),pool);
      float impactX=(floor(p.x/impactSpacing+.5))*impactSpacing;
      vec2 wakeUV=(p-vec2(impactX,impactZ))*vec2(.55,1.);
      float r=length(wakeUV)+waves.x*1.7;
      float plume=1.-smoothstep(2.,11.,r);
      float crests=smoothstep(.37,.95,sin(r*2.35-t*5.+waves.y*4.));
      float foam=smoothstep(.15,.83,plume+.47*waves.y+crests*.23);
      col=mix(col,vec3(.8,.91,.94),foam*.94);
    }
    if(flood>.5){
      float bank=abs(st.x-.5)*2.;
      float strands=n(vec2(p.x*7.+waves.y*.61,field.y*1.3))*n(vec2(p.x*1.8,field.y*.51));
      float foam=smoothstep(.27,.69,strands+bank*bank*.26+st.y*.16);
      vec3 fresh=vec3(.68,.81,.88)*(1.+flash*.45);
      col=col*.78+vec3(.019,.046,.069)+fresh*(foam*(.41+waves.x*.63)+rings.z*.14);
      opacity=(.64+foam*.26+st.y*.25)*smoothstep(0.,.19,st.y);
    }
    gl_FragColor=vec4(palette(waterLight(col)),opacity*edge*smoothstep(.03,.46,view.y));
  }`

// Сетка чаши задаёт глубину. Шум переносится внутрь по спирали без шва на азимуте ±π.
export const vortexFragment = surface + `
  uniform float drainZ;
  void main() {
    if(unlitWater())discard;
    vec2 delta=world.xz-vec2(0.,drainZ);
    float r=max(length(delta),.001);
    if(r>20.92)discard; // Чаша имеет бетонный край, вдали нет второго моря.
    float dist=length(world-cameraPosition);
    float fog=(1.-smoothstep(36.,68.,dist))*smoothstep(456.,477.,-cameraPosition.z);
    if(fog<.001) discard;
    vec2 direction=delta/r;
    float rim=1.-smoothstep(13.,31.,r);
    float ruffle=n(delta*.91+direction*sin(seconds*1.8+r));
    float ang=.143*r+seconds*.64+.082*sin(r*.95+seconds*2.7)+.095*ruffle;
    vec2 spun=mat2(cos(ang),sin(ang),-sin(ang),cos(ang))*direction;
    float radial=r+seconds*3.4;
    float streams=n(spun*8.+radial*.4);
    float eddies=n(spun*24.+radial*1.4+streams);
    float detail=n(spun*63.+radial*3.65+eddies);
    float spray=n(delta*5.2+direction*2.*sin(seconds*2.4+r)+ruffle*2.);
    float breaking=.38*streams+.29*eddies+.18*detail+.15*spray;
    float roll=sin(7.*ang+spun.y*5.+streams*3.2);
    float froth=smoothstep(.45,.7,breaking+.043*roll);
    float eye=smoothstep(2.2,11.,r+streams*2.8);
    float crest=exp(-abs(r+eddies*2.4-14.)*.47);
    float surge=1.-smoothstep(0.,5.,abs(r-21.+streams*3.));
    float foam=(.83*froth+.52*crest*detail+.4*surge*eddies)*rim;
    float openWater=n(delta*vec2(1.1,2.4)+vec2(seconds*.35,seconds*1.6));
    float glitter=smoothstep(.69,.94,openWater)*(.16+spray)*(.28+.72*ruffle);
    vec3 col=mix(vec3(.012,.024,.044),vec3(.055,.155,.195),eye);
    float spiral=sin(ang*5.+r*2.4+seconds*4.5+streams*2.1);
    foam+=.38*smoothstep(.65,.99,spiral)*smoothstep(.2,.72,breaking);
    col*=vec3(.47,.67,.75);
    col+=vec3(.34,.52,.62)*(.15*streams + .2*eddies + glitter)*eye;
    col=mix(col,vec3(.74,.87,.91),min(1.,foam*eye*(.61+spray*.65)));
    // Вода заворачивается в горло тонкими косами; бриллиантовые блики редки, не белая заливка.
    float braid=sin(3.*atan(delta.y,delta.x)+r*1.52+seconds*2.35+streams*.96);
    float filament=smoothstep(.86,.99,braid)*smoothstep(.42,.79,eddies)*(1.-smoothstep(8.,17.,r));
    col+=vec3(.17,.28,.34)*filament*(.65+.35*detail);
    col*=.30+.70*eye;
    col+=vec3(.40,.51,.61)*min(flash,1.)*(.38+.5*breaking);
    float underside=1.-smoothstep(-2.,.25,cameraPosition.y-world.y);
    col=mix(col,vec3(.07,.38,.53)*(.6+breaking),underside);
    float iris=smoothstep(.55,4.6,r+.42*(eddies-.5));
    float inlet=(1.-smoothstep(5.5,6.1,abs(delta.x)))*smoothstep(18.,20.,delta.y);
    float seam=1.-smoothstep(19.2,20.92,r+(.5-ruffle)*.68);
    fog*=mix(1.,seam,inlet);
    gl_FragColor=vec4(palette(waterLight(col*.81)),fog*(.31+.69*iris)*(1.-.64*underside));
  }`

// Разные скорости у отдельных струй. Тонкие разрывы видны на просвет.
export const curtainFragment = surface + `
  void main(){
    if(unlitWater())discard;
    float u=st.x;
    float v=1.-st.y;
    float t=seconds;
    float distantOutfall = step(800., -world.z);
    float distanceFade = 1.-smoothstep(mix(38., 82., distantOutfall),
      mix(114., 340., distantOutfall), distance(cameraPosition,world));
    if (distanceFade < .002) discard;
    float offset=n(vec2(u*13.,t*.38));
    float a=v*19.-t*6.4;
    float w=u*36.+sin(a*.88)*v*.32;
    float ribbons=n(vec2(w*.33,a*.39));
    float threads=n(vec2(w*1.62+offset,a*1.53));
    float spray=n(vec2(w*4.3,a*4.6));
    float jets=ribbons*.42+threads*.34+spray*.24;
    float banks=smoothstep(.0,.11,min(u,1.-u)+.055*(offset-.5));
    float split=smoothstep(.12,.59,offset);
    float density=banks*smoothstep(.09,.72,jets+.13*(1.-v))*(.36+.64*split);
    float mist=smoothstep(.54,.99,v)*(.35+threads);
    vec3 top=vec3(.22,.31,.38);
    vec3 col=mix(top,vec3(.88,.96,1.),clamp(jets*.77+mist*.71+spray*.15,0.,1.));
    float filament=n(vec2(world.x*3.4+world.z*.8,world.y*.31+seconds*4.5));
    col=mix(col*.72,vec3(.78,.85,.89),smoothstep(.38,.93,filament)*.8);
    col*=mix(.5+.24*offset+.53*flash,.89+.18*offset,step(800.,-world.z));
    float alpha=distanceFade*(.82*density+.14*mist*banks)*smoothstep(0.,.04,st.y);
    gl_FragColor=vec4(palette(waterLight(col)),alpha);
  }`
