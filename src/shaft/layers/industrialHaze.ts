// The volume behind the glass is air. Match the silhouette fade to the empty sky.
export const industrialHaze = `
  vec3 millSky(float altitude){
    vec3 horizon=mix(vec3(.008,.015,.025),vec3(.117,.15,.194),smoothstep(-.94,.11,altitude));
    return mix(horizon,vec3(.038,.054,.084),smoothstep(.2,.94,altitude));
  }
`
