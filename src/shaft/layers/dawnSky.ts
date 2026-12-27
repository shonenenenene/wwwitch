// Shared by the sky, the distant sculpture, the high spans and the dam.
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
      // Two wind fields at different altitudes frame a break in the storm.
      // Perspective compresses the low cloud deck at the horizon.
      float up=max(0.,dir.y);
      vec2 p=dir.xz/(up+.23);
      vec2 drift=seconds*vec2(.0041,.00085);
      vec2 q=mat2(.89,-.45,.45,.89)*p*vec2(1.64,2.23)-drift;
      float large=noise(q);
      float roll=noise(q*2.18+large);
      float fine=noise(q*5.52+roll);
      float mass=.42*large+.24*roll+.15*fine+.19*clouds;
      float bank=smoothstep(.37,.7,mass+.20*up-.25*glow);
      float silver=exp(-abs(mass-.49-.12*glow)*19.)*glow;
      float haze=1.-smoothstep(.0,.57,up);
      vec3 sky=mix(vec3(.31,.456,.56),vec3(.88,.862,.785),haze);
      vec3 shadow=mix(vec3(.52,.617,.682),vec3(.19,.256,.335),smoothstep(.25,.78,mass));
      vec3 lit=mix(shadow,vec3(.66,.712,.746),.48*roll+.25*glow);
      vec3 c=mix(sky,lit,bank*smoothstep(.018,.35,up));
      // Amber light through the opening over the concrete aperture.
      vec3 light=vec3(1.,.835,.605);
      float veil=noise(vec2(atan(dir.x,-dir.z)*11.,.4)+drift)*.75+.25;
      c+=light*(.18*glow+.19*silver+.34*exp(-d*d*22.)+.07*veil*glow*haze);
      c+=light*(1.-smoothstep(.033,.052,d))*.36;
      c=mix(c,vec3(.87,.89,.864),.78*(1.-smoothstep(-.08,.14,dir.y)));
      return min(c,vec3(1.));
  }
  vec3 dawnStormSky(vec3 dir) {
      vec3 sun = normalize(vec3(.32,.54,-1.));
      float d = length(dir-sun);
      return dawnStormSky(dir,skyCloudCover(dir),d,exp(-d*d*4.));
  }
`
