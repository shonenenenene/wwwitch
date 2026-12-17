// The volume behind the glass is air. Match the silhouette fade to the empty sky.
export const industrialHaze = `
  vec3 millSky(float altitude){
    vec3 horizon=mix(vec3(.09,.113,.14),vec3(.616,.603,.553),smoothstep(-.94,.11,altitude));
    return mix(horizon,vec3(.275,.303,.314),smoothstep(.2,.94,altitude));
  }
`
