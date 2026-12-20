// The original daylight palette and cloud pattern also color the dam's fog.
export const dawnSkyGLSL = `
    float hash(vec2 p) { return fract(sin(dot(mod(p, 91.), vec2(23.17, 74.73))) * 4584.32); }
    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 t = smoothstep(0.,1.,fract(p));
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),t.x),
                 mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),t.x),t.y);
    }
  float skyCloudCover(vec3 dir) {
      vec2 p = dir.xz / (max(dir.y,0.) + .13);
      p.y *= 2.8; p.x += seconds*.009;
      float clouds = noise(p*1.6)*.52 + noise(p*4.4)*.26 + noise(p*11.)*.14 + noise(p*27.)*.08;
      return clouds;
  }
  vec3 dawnStormSky(vec3 dir, float clouds, float d, float glow) {
      vec3 daylight = mix(vec3(.85,.89,.87), vec3(.24,.34,.44), smoothstep(.025,.7,dir.y));
      daylight += (clouds-.5)*smoothstep(.0,.24,dir.y)*1.13;
      daylight += vec3(.48,.4,.29)*glow + .58*exp(-d*d*36.);
      // Roll off bright clouds and retain detail around the ring.
      vec3 excess=max(daylight-.78,vec3(0.));
      return min(daylight,vec3(.78))+.24*(1.-exp(-excess*3.8));
  }
  vec3 dawnStormSky(vec3 dir) {
      vec3 sun = normalize(vec3(.32,.54,-1.));
      float d = length(dir-sun);
      return dawnStormSky(dir,skyCloudCover(dir),d,exp(-d*d*4.));
  }
`
