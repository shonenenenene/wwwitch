// Face atlas pixels, from each painted lip corner toward the jaw. The matte
// groove and a soft ceramic lip follow the existing mesh exactly.
export const dollMouthSeams=[
  [[101,197],[101,225],[105,250]],
  [[158,197],[158,225],[153,250]],
] as const
const point=(p:readonly [number,number])=>`vec2(${p[0]}.,${p[1]}.)`
export const dollMouthShader=`
float dollSeam(vec2 p,vec2 a,vec2 b,vec2 c,float aa,float side){
  float t=clamp((p.y-a.y)/(c.y-a.y),0.,1.);
  float split=(b.y-a.y)/(c.y-a.y);
  float x=t<split?mix(a.x,b.x,t/split):mix(b.x,c.x,(t-split)/(1.-split));
  float width=mix(1.95,1.6,t);
  float taper=smoothstep(a.y-1.6,a.y+.25,p.y)*(1.-smoothstep(c.y-1.,c.y+1.,p.y));
  float d=abs(p.x-x);
  float dark=(1.-smoothstep(width-aa,width+aa,d))*.89;
  float lip=(1.-smoothstep(.4,.8+aa,abs(p.x-x-side*2.7)))*.24;
  return (lip-dark)*taper;
}
float dollMouthShade(vec2 uv){
  vec2 p=vec2(uv.x,1.-uv.y)*vec2(512.,256.);
  float footprint=fwidth(p.x);
  if(p.y<193.||p.y>252.||p.x<94.||p.x>165.) return 1.;
  float aa=clamp(footprint*.56,.28,3.8);
  float visible=1.-smoothstep(6.,16.,footprint);
  return 1.+visible*(
    ${dollMouthSeams.map((line,i)=>`dollSeam(p,${line.map(point).join(',')},aa,${i===0?'-1.':'1.'})`).join('+')}
  );
}
`
