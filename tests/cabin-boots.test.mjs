import assert from 'node:assert/strict'
import test from 'node:test'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { cabin } from '../src/shaft/home.ts'
import { cabinGeometry } from './cabin-fixture.mjs'

test('У обоих ботинок со двора виден жёлтый язычок выше шнурков и между ними',()=>{
  const mesh=new Mesh(cabinGeometry,new MeshBasicMaterial({side:DoubleSide}))
  const color=cabinGeometry.attributes.color
  for(const [x,z,yaw] of [[.602,-.546,.112],[.769,-.46,-.08]]){
    const towardHeel=new Vector3(Math.sin(yaw),0,Math.cos(yaw))
    const yellow=h=>{
      const from=new Vector3(x,.041+h/1000,cabin.front+z).addScaledVector(towardHeel,-.17)
      const hit=new Raycaster(from,towardHeel,0,.2).intersectObject(mesh)[0]
      if(!hit)return false
      // В GLB освещение запечено: проверяем оттенок, а не яркость.
      const i=hit.face.a
      return color.getX(i)>color.getY(i)*1.1 && color.getY(i)>color.getZ(i)*2
    }
    assert.ok([213,220,227].every(yellow),'виден отворот над верхними люверсами')
    const laced=Array.from({length:14},(_,i)=>103+i*7).filter(yellow).length
    assert.ok(laced>=3 && laced<=11,'видны и шнуровка, и язычок за ней')
  }
})
