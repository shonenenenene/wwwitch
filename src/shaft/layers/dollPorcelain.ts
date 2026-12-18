// Face atlas pixels, from each painted lip corner toward the jaw. The matte
// groove and a soft ceramic lip follow the existing mesh exactly.
export const dollMouthSeams=[
  [[101,195],[99,204],[101,213]],
  [[158,195],[160,203],[157,211]],
] as const
const point=(p:readonly [number,number])=>`vec2(${p[0]}.,${p[1]}.)`
export const dollMouthShader=`
float dollSeam(vec2 p,vec2 a,vec2 b,vec2 c,float aa,float side){
  float t=clamp((p.y-a.y)/(c.y-a.y),0.,1.);
  float split=(b.y-a.y)/(c.y-a.y);
  float x=t<split?mix(a.x,b.x,t/split):mix(b.x,c.x,(t-split)/(1.-split));
  float width=mix(1.48,.68,t);
  float taper=(1.-smoothstep(.72,1.04,t))*smoothstep(a.y-.65,a.y+.8,p.y)*(1.-smoothstep(c.y-.7,c.y+.3,p.y));
  float d=abs(p.x-x);
  float dark=(1.-smoothstep(width-aa,width+aa,d))*.51;
  float lip=(1.-smoothstep(.32,.54+aa,abs(p.x-x-side*1.75)))*.12;
  return (lip-dark)*taper;
}
float dollMouthShade(vec2 uv){
  vec2 p=vec2(uv.x,1.-uv.y)*vec2(512.,256.);
  if(p.y<193.||p.y>216.||p.x<95.||p.x>164.) return 1.;
  float footprint=fwidth(p.x);
  float aa=clamp(footprint*.56,.28,1.15);
  float visible=1.-smoothstep(2.6,6.1,footprint);
  return 1.+visible*(
    ${dollMouthSeams.map((line,i)=>`dollSeam(p,${line.map(point).join(',')},aa,${i===0?'-1.':'1.'})`).join('+')}
  );
}
`
