import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { ronchamp } from '../src/shaft/layers/ronchamp.ts'

const stone = new Batch(), metal = new Batch(), group = new Group()
ronchamp({ stone, metal })
stone.attach(group, new MeshBasicMaterial())
metal.attach(group, new MeshBasicMaterial())
const cast = (y, s, x = -24) => new Raycaster(new Vector3(x, y, -s),
  new Vector3(-1, 0, 0)).intersectObject(group)[0]

test('walking side sees a deep splayed aperture, not a painted window', () => {
  const opening = cast(-35.6, 951), pier = cast(-35.6, 948.5)
  assert.ok(opening && pier)
  assert.equal(opening.object, group.children[1], 'ray reaches recessed glazing')
  assert.ok(pier.point.x - opening.point.x > 1.3)
  assert.equal(pier.object, group.children[0])
})

test('chapel stays off the road and reads as one sculpted roof with a lantern above it', () => {
  const bounds = new Box3().setFromObject(group)
  assert.ok(bounds.max.x <= -24 && bounds.min.x >= -75)
  assert.ok(bounds.min.z >= -983 && bounds.max.z <= -927)
  assert.ok(bounds.max.y > -17 && bounds.min.y < -47)
  const top = s => new Raycaster(new Vector3(-41, 12, -s), new Vector3(0,-1,0))
    .intersectObject(group)[0].point.y
  assert.ok(top(973) > top(954) + 3.2, 'high prow turns upward')
  assert.equal(group.children.length, 2)
  assert.ok(group.children.reduce((n, m) => n + m.geometry.index.count / 3, 0) < 2800)
})

// Positive area on the same plane (shared edges/vertices are fine). Works on
// the indexed, Float32 mesh Three actually renders, including the gutter trim.
function planarOverlap(group) {
  const planes = [[],[],[]], origin = new Vector3(-44,-40,-954), eps = .0002
  const side = (a,b,p) => (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
  for (const mesh of group.children) {
    const {index, attributes: {position}} = mesh.geometry
    for (let i=0;i<index.count;i+=3) {
      const corners = [0,1,2].map(k=>new Vector3().fromBufferAttribute(position,index.getX(i+k)))
      const [a,b,c]=corners
      const normal=b.clone().sub(a).cross(c.clone().sub(a))
      if (normal.lengthSq()<eps**2) continue
      normal.normalize()
      const axis=normal.toArray().map(Math.abs).indexOf(Math.max(...normal.toArray().map(Math.abs)))
      if (normal.getComponent(axis)<0) normal.negate()
      const distance=normal.dot(a.clone().sub(origin))
      const tri=corners.map(v=>v.toArray().filter((_,i)=>i!==axis))
      if(side(...tri)<0)tri.reverse()
      const bank=planes[axis]
      for (const surface of bank) {
        if (normal.distanceToSquared(surface.normal)>eps**2 || Math.abs(distance-surface.distance)>eps) continue
        const other=surface.tri
        let p=tri
        for(let e=0;e<3 && p.length;e++){
          const begin=other[e],end=other[(e+1)%3]
          p=p.flatMap((here,i)=>{
            const next=p[(i+1)%p.length],u=side(begin,end,here),v=side(begin,end,next)
            const a=u>=0,b=v>=0
            return [...(a?[here]:[]),...(a!==b?[[here[0]+(next[0]-here[0])*u/(u-v),here[1]+(next[1]-here[1])*u/(u-v)]]:[])]
          })
        }
        let area=0
        for(let j=2;j<p.length;j++)area+=Math.abs(side(p[0],p[j-1],p[j]))*.5
        if(area>.001) return {area,corners:corners.map(v=>v.toArray())}
      }
      bank.push({tri,normal,distance})
    }
  }
  return null
}

test('masonry and twin gutters have no coplanar overlapping faces', () => {
  assert.equal(planarOverlap(group),null)
})

test('the chapel uses shade rather than multicolored decoration', () => {
  for(const mesh of group.children){
    const color=mesh.geometry.attributes.color
    for(let i=0;i<color.count;i++){
      const [r,g,b]=[color.getX(i),color.getY(i),color.getZ(i)]
      assert.ok(Math.max(r,g,b)-Math.min(r,g,b)<.012,'accent lies outside the stone scale')
    }
  }
})

test('rain flumes meet neither each other nor the recess below', () => {
  const belowRoof = x => new Raycaster(new Vector3(x,-18,-930),new Vector3(0,-1,0),0,13).intersectObject(group)
  assert.equal(belowRoof(-40.86).length,0,'channels separated at their lips')
  assert.ok(belowRoof(-40.28).length,'first trough exists beside the gap')
  assert.ok(belowRoof(-41.47).length,'second trough exists beside the gap')
})
