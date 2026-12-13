import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, ShaderMaterial } from 'three'

// Контуры видны лишь через разрывы между опорами. Сечения идут от хвоста к голове.
export function makeShadow() {
  const vertices: number[] = [], indices: number[] = []
  function sweep(rings: number[][]) {
    const base = vertices.length / 3
    rings.forEach(([x, y, z, height, width], i) => {
      for (let j = 0; j < 16; j++) {
        const a = j * Math.PI / 8
        vertices.push(x, y + Math.sin(a) * height, z + Math.cos(a) * width)
        if (!i) continue
        const u = base + i * 16 + j, v = base + i * 16 + (j + 1) % 16
        indices.push(u - 16, v - 16, v, v, u, u - 16)
      }
    })
  }
  sweep([
    [-58,1,1,0,0],[-51,1.4,1,.6,9],[-46,1,1,1,3],[-38,0,1,1.5,2],
    [-24,-1,0,3.8,4],[-14,-.6,0,5.2,6],[1,.1,0,6.6,7.3],[14,.1,0,6,6.6],
    [24,.6,0,4.7,5.6],[30,.9,0,3.2,3.7],[33,1.4,0,1.5,2.1],[34,1.5,0,0,0],
  ])
  for (const sign of [-1, 1]) {
    sweep([[-11,-16,15*sign,0,0],[-5,-14,14*sign,1.5,.9],[3,-10,11*sign,2.8,1.5],
      [10,-4,6*sign,3,2],[13,-2,4*sign,0,0]])
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.setIndex(indices)
  return new Mesh(geometry, new ShaderMaterial({
    side: DoubleSide,
    uniforms: { seconds: { value: 0 } },
    vertexShader: `
      uniform float seconds;
      varying float mist;
      void main(){
        vec3 p=position;
        p.y+=smoothstep(5.,54.,-p.x)*sin(seconds*.74+p.x*.088)*3.;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        mist=smoothstep(8.,74.,length(mv.xyz));
      }`,
    fragmentShader: `
      varying float mist;
      void main(){
        gl_FragColor=vec4(mix(vec3(.026,.12,.17),vec3(.32,.68,.85),mist),1.);
      }`,
  }))
}
