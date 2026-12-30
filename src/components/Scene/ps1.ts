import { dollLampSite,lanternSite,servicePanelPoint } from '../../shaft/serviceWalk.ts'
import { maxLights } from '../../shaft/darkGear.ts'
import { Vector4, NearestFilter, type Material, type Texture } from 'three'
import { overcastGLSL, weatherMap } from './overcast.ts'

const inspectionLight=servicePanelPoint(0,2.04,.04)

export type PS1MaterialOptions = {
  colorLevels?: number
  shaft?: boolean
  lighting?: ReturnType<typeof lightingUniforms>
}

export function lightingUniforms() {
  return {
    cabinFlash:{value:new Vector4(0,0,0,0)},
    climate: { value: new Vector4(1, 0, 0, 0) }, seconds: { value: 0 }, apronPower:{value:0}, yardVoltage:{value:1}, homeLight:{value:1},
    overcast: { value: weatherMap() },
    arc:{value:new Vector4(0,0,0,0)},
    lamps:{value:Array.from({length:maxLights},()=>new Vector4(0,0,0,0))}, lampCount:{value:0},
    flare: { value: new Vector4(0,0,0,0) },
  }
}

// Оставляем перспективную интерполяцию UV и проекцию вершин Three.js.
// На длинных стенах даже небольшая поправка через clip.w сдвигает швы плит.
export function applyPS1Material(material: Material, options: PS1MaterialOptions = {}): void {
  const { colorLevels = 24, shaft = false } = options
  const previous = material.onBeforeCompile
  material.onBeforeCompile = (shader, renderer) => {
    previous?.(shader, renderer)
    shader.uniforms.uPsxLevels = { value: colorLevels }
    if (shaft) {
      Object.assign(shader.uniforms, options.lighting)
      shader.vertexShader = 'varying vec3 vShaft;\n' + shader.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
         vec4 shaftVertex=vec4(transformed,1.);
         #ifdef USE_INSTANCING
           shaftVertex=instanceMatrix*shaftVertex;
         #endif
         vShaft = (modelMatrix * shaftVertex).xyz;`,
      )
      shader.fragmentShader = `uniform vec4 climate;
        uniform float seconds,apronPower;
        uniform vec4 flare;
        varying vec3 vShaft;
        ${shaftMist}
        ${kitLighting}
        ${shader.fragmentShader}`
    }
    shader.fragmentShader = 'uniform float uPsxLevels;\n' + shader.fragmentShader.replace(
      '#include <colorspace_fragment>',
      `#include <colorspace_fragment>
       ${shaft ? atmosphere : ''}
       gl_FragColor.rgb = floor(gl_FragColor.rgb * uPsxLevels + .5) / uPsxLevels;`,
    )
  }
  material.customProgramCacheKey = () => shaft ? 'ps1-shaft' : 'ps1'
  material.needsUpdate = true
}

// В открытых пролётах дальние стены должны растворяться в том же свете, что и небо.
export const shaftMist = `

  float dawnDeckSlick(vec3 p, vec3 dir) {
    // Constrain the effect to upward-facing surfaces on the actual promenade
    // envelope; mist and shade stay on the distant monuments and their plinths.
    float station = -p.z;
    vec3 surface = cross(dFdx(p),dFdy(p));
    float up = surface.y*inversesqrt(max(dot(surface,surface),1.e-14));
    float deck = (1.-smoothstep(9.55,10.6,abs(p.x))) *
      smoothstep(-40.4,-39.76,p.y)*(1.-smoothstep(-28.9,-28.3,p.y));
    return deck*smoothstep(.60,.86,up)*smoothstep(884.,899.,station)*
      (1.-smoothstep(995.,996.2,station))*smoothstep(.04,.31,-dir.y);
  }
  float dawnPuddles(vec3 p, float hollow) {
    // Fade unresolved details over the screen-space pixel footprint. The
    // concrete's broad sheen survives; high-frequency glints no longer alias.
    float phase = p.z*37.+p.x*6.;
    float ripples = .3*sin(phase)*(1.-smoothstep(.23,1.18,fwidth(phase)));
    float blur = .22+min(1.4,fwidth(hollow));
    return smoothstep(.79-blur,.79+blur,hollow+ripples);
  }
  float shaftBlackout() {
    float station = -cameraPosition.z;
    return smoothstep(37.,43.,station) * (1.-smoothstep(503.5,505.,station));
  }
  float blackFalloff() {
    return (1.-.31*smoothstep(34.,56.,-cameraPosition.z))*(1.-shaftBlackout());
  }
  float openShaft() {
    return smoothstep(20.,32.,-cameraPosition.z) * (1.-smoothstep(288.,350.,-cameraPosition.z));
  }
  ${overcastGLSL}
  vec3 shaftHorizon(vec3 dir, float glow) {
    float edge = smoothstep(-.48,.15,dir.y) * (1.-smoothstep(.42,.93,dir.y));
    return vec3(.012,.018,.026) + vec3(.026,.036,.053)*edge + vec3(.092,.114,.133)*glow + climate.w*.42;
  }
`

export const kitLighting = `
  uniform vec4 lamps[${maxLights}], arc;
  uniform int lampCount;
  // Рассеянный свет верхних пролётов. Без дополнительных фонарей и карт теней.
  vec3 shaftStormLight(vec3 rgb, vec3 point, float dist, float pulse) {
    if(pulse<=0.) return vec3(0.);
    vec3 n = cross(dFdx(point),dFdy(point));
    n *= inversesqrt(max(dot(n,n),1.e-14));
    vec3 source = normalize(vec3(-.26,.78,-.56));
    float up = abs(dot(n,source));
    float distanceFall = 1.-smoothstep(68.,226.,dist);
    float ceiling = smoothstep(-21.,38.,point.y-cameraPosition.y);
    vec3 grey = vec3(dot(rgb,vec3(.2126,.7152,.0722)));
    #ifdef LANCE_ENAMEL
    vec3 lit = mix(rgb,grey,.1)*(.46+.8*up) + vec3(.016,.016,.028)*(1.+ceiling);
    #else
    vec3 lit = mix(rgb,grey,.65)*(.34+.68*up) + vec3(.022,.035,.063)*(1.+ceiling);
    #endif
    return lit * vec3(.79,.88,1.) * pulse * distanceFall;
  }

  // Локальные источники считают блеск на запечённых мешах без карт теней.
  // Большая часть сцены в полной темноте не вычисляет туман, дождь и облака.
  vec3 fireLight(vec3 rgb, vec3 point, vec3 ray, vec3 n, vec4 source, float extent) {
    vec3 delta = source.xyz - point;
    float r2 = dot(delta,delta);
    if(r2>=extent) return vec3(0.);
    vec3 L=delta*inversesqrt(max(.002,r2));
    float face=max(0.,dot(n,L));
    float fade=(1.-smoothstep(extent*.14,extent,r2))/(1.+.044*r2);
    float ember=source.w*fade*(.49+.51*face);
    float sheen=max(0.,dot(reflect(ray,n),L));
    sheen*=sheen; sheen*=sheen; sheen*=sheen;
    // Белый свет близкого ядра выявляет фактуру. Вдали остаётся красный ореол.
    float white=1.-smoothstep(.14,14.,r2);
    vec3 hue=mix(vec3(1.74,.22,.11),vec3(1.67,.88,.61),white*white);
    vec3 hot=vec3(.11,.009,.005)+vec3(.03,.052,.045)*white;
    return (hue*rgb+hot+vec3(.34,.18,.11)*sheen)*ember;
  }
  vec3 darkKitLight(vec3 rgb, vec3 point, vec3 ray, float dist) {
    if((flare.w+arc.w<=0. && lampCount==0) || dist>120.) return vec3(0.);
    vec3 n=cross(dFdx(point),dFdy(point));
    n*=inversesqrt(max(dot(n,n),1.e-14));
    vec3 light=vec3(0.);
    if(arc.w>0.){
      vec3 delta=arc.xyz-point;
      float r2=dot(delta,delta);
      // Вспышка выявляет край пролёта, швы и поручень, не меняя фон.
      // На дальнем участке важен сам освещённый настил, не одна точка в воздухе.
      if(r2<121.){
        vec3 L=delta*inversesqrt(max(.002,r2));
        float face=max(0.,dot(n,L));
        float wet=max(0.,dot(reflect(ray,n),L));
        wet*=wet; wet*=wet; wet*=wet;
        float falloff=(1.-smoothstep(16.,121.,r2))/(1.+.044*r2);
        light+=vec3(.55,.78,1.)*arc.w*falloff*((rgb+.15)*(.56+.44*face)+.28*wet);
      }
    }
    if(flare.w>0.) light+=fireLight(rgb,point,ray,n,flare,182.);
    for(int i=0;i<${maxLights};i++){
      if(i>=lampCount)break;
      light+=fireLight(rgb,point,ray,n,lamps[i],289.);
    }
    // Плавное плечо при перекрытии нескольких огней.
    float peak=max(light.r,max(light.g,light.b));
    return light/(1.+.91*max(0.,peak-.65));
  }
`

const atmosphere = `
  vec3 ray = vShaft - cameraPosition;
  float dist = max(length(ray), 0.001);
  vec3 dir = ray / dist;
  float garden = climate.x; // Upper haze follows the lift, not the distant facade.
  float wet = climate.y, day = climate.z, flash = climate.w;
  float night = max(0., 1. - garden - day - wet);
  float sealed = shaftBlackout()*night;
  vec3 lamp = night > 0. ? darkKitLight(gl_FragColor.rgb,vShaft,dir,dist)*night : vec3(0.);
  // Только внутри кабины и перед выдачей светочей. Это две запечённые
  // области света на поверхностях, а не повышение экспозиции всего моста.
  if (cameraPosition.z > -47. && cameraPosition.z < -27. && abs(vShaft.x) < 2.64) {
    vec3 rgb = gl_FragColor.rgb;
    if(vShaft.z < -34.4 && vShaft.z > -43. && vShaft.y < -27.) {
      vec3 relative = (vShaft - vec3(1.37,-28.08,-41.35))*vec3(.88,.52,.78);
      float desk = 1.-smoothstep(.1,6.8,dot(relative,relative));
      float lobby = 1.-smoothstep(41.,43.,-vShaft.z);
      float occlusion = 1.-smoothstep(43.,47.,-cameraPosition.z);
      lamp += rgb * (vec3(.74,.67,.53)*desk + vec3(.13,.15,.14)*lobby)*occlusion;
    } else if(vShaft.z > -34.4 && vShaft.z < -28.4) {
      float wash = 1.-smoothstep(0.,2.8,abs(vShaft.y+31.*(1.-garden)-2.65));
      lamp += rgb*vec3(.34,.30,.23)*wash*night*(1.-smoothstep(35.,40.,-cameraPosition.z));
    }
  }
  if (sealed > .9999) {
    vec3 stormLight = shaftStormLight(gl_FragColor.rgb,vShaft,dist,flash);
    gl_FragColor.rgb = lamp + stormLight*(1.-.5*clamp(max(lamp.r,max(lamp.g,lamp.b)),0.,1.));
  } else {
    float depth = max(cameraPosition.y - vShaft.y - 2., 0.);
    vec3 lightDir = normalize(vec3(.32,.54,-1.));
    float sun = max(0., dot(lightDir, dir));
    float glow = pow(sun, 8.);
    vec3 p = vShaft;
    float band = p.y + .69*p.x - .43*p.z;
    float arch = fract(band/32.);
    float shade = smoothstep(.44,.45,arch) * (1.-smoothstep(.76,.79,arch));
    float dapple = sin(6.*band) * sin(p.x*3. + p.z*4.) + .3*sin(band*21.);
    float lit = smoothstep(2.4, 3.1, band + dapple*.37) * (1.-smoothstep(10.,11.,band));
    float patio = 1.-smoothstep(8.,13.,-p.z);
    // Отражённые волны проецируются и на вертикальные стены.
    vec2 waterUV = p.xz + p.y*vec2(.51,-.85);
    vec3 swell = vec3(waterUV, waterUV.x-waterUV.y*.75) * vec3(1.7,2.4,1.3);
    vec3 drift = seconds*vec3(.69,-.38,.42);
    vec3 warped = swell + sin(swell.yzx+drift)*.92 + sin(swell.zxy*1.7-drift)*.44;
    vec3 caustic = cos(warped+drift);
    float pool = .5+.5*caustic.x*caustic.y;
    float lace = 1.-smoothstep(.0,.32,abs(dot(caustic,vec3(.75,.91,1.))));
    float deep = smoothstep(0.,48.,-p.y-36.);
    vec3 rgb = gl_FragColor.rgb;
    float signal = smoothstep(.91,1.,max(rgb.r,rgb.b));
    float sunPatch=shade;
    #ifdef DAWN_MASS
      // Cloud shadows hundreds of metres across on the dam and surrounding roofs.
      vec2 canopy=(p.xz-p.y*vec2(.59,-1.85))*.0016+seconds*vec2(.0016,-.00032);
      sunPatch=.09+.61*smoothstep(.23,.75,texture2D(overcast,canopy).g);
    #endif
    vec3 tint = garden * mix(vec3(.58,.65,.58),vec3(1.23,1.24,1.06), lit*patio+.27*(1.-patio))
              + night * vec3(.51,.542,.55) * (1. - shade*.58 + flash*1.55)
              + wet * vec3(.21,.56,.72) * (.44+.4*pool+.4*(1.-deep))
              + day * mix(vec3(.69,.77,.82), vec3(1.21,1.19,1.08), sunPatch);
    vec3 shaded = rgb * mix(tint, vec3(1.), signal*.9);
    // У подножия стен свет гаснет. У воды по ним идут слабые блики.
    float ao = clamp((p.y+.2)*.7,.0,1.);
    shaded *= mix(1.,.75+ao*.25, garden * smoothstep(1.8,4.,abs(p.x)));
    float flicker = wet*(.16+.21*(1.-deep));
    shaded += vec3(.21,.56,.64)*(pool*pool*pool+.53*lace*pool)*flicker;
    // Вода остаётся в выбоинах на настиле после грозы.
    float sheen = pow(max(dot(dir,normalize(vec3(.12,-.28,-1.))),0.),14.);
    float hollow = sin(p.x*2.6+sin(p.z*5.)) + cos(p.z*3.8+sin(p.x*4.3));
    float puddles = smoothstep(.49,1.1,hollow + .3*sin(p.z*37.+p.x*6.));
    float cloud = smoothstep(288.,342.,-p.z)*(1.-smoothstep(454.,469.,-p.z));
    float rain = night*cloud*smoothstep(.03,.24,-dir.y);
    float dawnWet = day*dawnDeckSlick(p,dir)*(.16+.53*dawnPuddles(p,hollow));
    shaded += vec3(.45,.54,.58)*sheen*(dawnWet+rain*(.07+.15*puddles+.42*flash));
    float opening = openShaft();
    // Сохраняем контрастные маркеры. Вне полосы аварийных ламп виден
    // только силуэт — на светочувствительной плёнке красный проявляет бетон.
    float tunnel = smoothstep(33.,53.,-cameraPosition.z);
    float darkness = night * (.33+.44*tunnel) * (1.-.86*signal);
    shaded *= 1. - darkness * (1.-.78*flash);
    shaded *= 1. - night*opening*.57*smoothstep(22.,88.,dist);
    float altitude=smoothstep(-34.,6.,cameraPosition.y)*smoothstep(790.,819.,-cameraPosition.z);
    float haze = max(dist - 3., 0.) * (night*mix(.029,.023,opening) + wet*.018 + day*.0035)
               + depth * (.036+.056*day)*(1.-.78*altitude);
    if (garden > 0.) {
      haze += garden * gardenDensity(p,dir,dist);
      float light = gardenLight(p);
      vec3 dl=p-vec3(${dollLampSite.x},${dollLampSite.y+1.29},${dollLampSite.z});
      vec3 post=p-vec3(${lanternSite.x},${lanternSite.y+1.17},${lanternSite.z});
      float zone=(1.-smoothstep(9.,16.,length(post.xz)))*(1.-smoothstep(1.,5.,post.y));
      shaded*=1.-zone*(.74-.17*apronPower);
      // The hood shields the uprights above the lamp and opens onto the switch.
      vec3 panel=p-vec3(${inspectionLight.join(',')});
      float depthBelow=max(0.,-panel.y);
      float beam=(1.-smoothstep(.0,.13,panel.y))*(1.-smoothstep(.10,.18+depthBelow*.85,length(panel.xz)));
      shaded+=apronPower*beam*vec3(1.,.69,.36)*(rgb+.028)*1.6/(1.+dot(panel,panel)*1.62);
      shaded+=apronPower*(rgb+.065)*(vec3(1.85,.62,.14)/(1.+dot(dl,dl)*1.72)+vec3(1.8,1.18,.78)/(1.+dot(post,post)*.66))*zone;
      shaded += garden * (1.-signal) * light * (rgb*.46 + vec3(.063,.074,.058));
    }
    // Из полутьмы выступают только верхние плоскости близких опор.
    float rib = smoothstep(2.,11.,p.y-cameraPosition.y)*(1.-smoothstep(8.,45.,dist));
    shaded += rgb*night*tunnel*rib*vec3(.039,.061,.084);
    if(day>.0){
      // Water vapour hangs at the feet of the towers, with a second bank
      // crossing the upper floors. Keep the aperture clear at eye height.
      float air=texture2D(overcast,vec2(p.x*.0018,p.y*.006+p.z*.001)+vec2(.004*seconds,0.)).r;
      float elevation=p.y+82.*(air-.48);
      float foot=(1.-smoothstep(-40.,35.,elevation))*smoothstep(46.,260.,dist);
      float high=smoothstep(72.,360.,elevation);
      haze+=day*(.59*foot+1.4*high);
    }
    float f = 1.-exp(-pow(haze,1.54));
    f = mix(f, f*.44, wet*(1.-smoothstep(20.,59.,dist)));
    float top = smoothstep(-.55,.7,dir.y);
    vec3 mist = garden * gardenHorizon(dir,glow)
              + night * (1.-.31*smoothstep(34.,56.,-cameraPosition.z)) * mix(vec3(.026,.034,.047) + vec3(.19,.21,.23)*glow + flash*.56, shaftHorizon(dir,glow), opening)
              + wet * mix(vec3(.026,.139,.21),vec3(.41,.78,.96),top*top)
              + day * mix(vec3(.48,.59,.674),vec3(.91,.873,.766),min(1.,glow+.43-.38*dir.y));
    // Лучи под единым углом на ближнем и дальнем планах.
    float axis = (dir.x - .6*dir.y)/(abs(dir.z)+.32);
    float shafts = .48 + .26*sin(axis*78.+sin(axis*36.)) + .08*cos(axis*270.) + .18*sin(axis*21.);
    float base = smoothstep(.1,.77,dir.y);
    vec3 veil = glow*(.037+.109*shafts)*vec3(1.,.89,.59)*day
              + vec3(.28,.77,1.)*wet*shafts*(.14*base+.03);
    vec3 ambient = mix(shaded, mist, f) + veil*smoothstep(.8,13.,dist);
    // Below the outfall the drowned footings disappear before their lower ends.
    if(wet>.0 && -cameraPosition.z>850.){
      float sink=max(0.,-38.-vShaft.y);
      float murk=1.-exp(-.062*max(0.,dist-6.)-.097*max(0.,sink-4.));
      vec3 deepWater=mix(vec3(.006,.026,.043),vec3(.034,.12,.166),smoothstep(-.7,.12,dir.y));
      ambient=mix(ambient,deepWater,murk*wet*(1.-smoothstep(-38.,-31.,vShaft.y)));
    }
    gl_FragColor.rgb = ambient*(1.-sealed) + lamp + shaftStormLight(rgb,vShaft,dist,flash)*sealed;
  }
`

/** Без фильтрации и мип-мапов — на PS1 текстуры сэмплились «в упор», без сглаживания. */
export function applyPS1TextureFiltering(texture: Texture | null | undefined): void {
  if (!texture) return
  texture.magFilter = NearestFilter
  texture.minFilter = NearestFilter
  texture.generateMipmaps = false
  texture.needsUpdate = true
}
