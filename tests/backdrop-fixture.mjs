import { Vector3 } from 'three'
import { islandBackdrop } from '../src/shaft/layers/islandBackdrop.ts'

// Регистрируем узлы и оси в мировых координатах, без проекции на экран.
export const boxes=[], beams=[], amber=[]
const up=new Vector3(0,1,0)
let world=p=>p
const batch={
  rotatedY(x,z,angle,build){
    const origin=new Vector3(x,0,z), parent=world
    world=p=>parent(new Vector3(...p).sub(origin).applyAxisAngle(up,angle).add(origin).toArray())
    build()
    world=parent
  },
  box(u,y,v,w,h,d){
    const [x,,z]=world([u,y,v])
    boxes.push({x,y,z,w,h,d,top:y+h/2,bottom:y-h/2})
  },
  beam(a,b,r){ beams.push([world(a),world(b),r]) },
  quad(){},
}
islandBackdrop({stone:batch,metal:batch,amber})
