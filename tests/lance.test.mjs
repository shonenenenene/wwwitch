import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { createDarkGear, stepDarkGear } from '../src/shaft/darkGear.ts'
import { canLook, createLanceLook, lanceTip, lookSeconds, punctures } from '../src/shaft/lance.ts'
import { routeAt } from '../src/shaft/route.ts'

test('Looking up requires interaction from the ramp and returns control without advancing the chase',()=>{
  const g=createDarkGear()
  const at=s=>({...routeAt(s,1),z:-s,liftProgress:1,grounded:true})
  const p=at(280)
  for(const s of [265,301-14,316,343]){
    stepDarkGear(g,.016,at(s),{take:true})
    assert.equal(g.lookAge,-1)
  }
  stepDarkGear(g,.016,p,{})
  assert.equal(g.prompt,'E · Взглянуть')
  stepDarkGear(g,.016,p,{take:true,yaw:.7,pitch:-.5})
  assert.deepEqual([g.lookAge,g.lookYaw,g.lookPitch,g.prompt],[0,.7,-.5,''])
  const shade=g.shades[0]
  shade.pursuit=2
  for(let i=0;i<Math.floor(lookSeconds*50)-1;i++)stepDarkGear(g,.02,p,{})
  assert.equal(shade.pursuit,2)
  stepDarkGear(g,.05,p,{})
  assert.ok(g.lookAge<0 && shade.pursuit>2)
  assert.equal(g.prompt,'E · Взглянуть')
})

test('Both broken edges and the far end stay in frame across the ramp on desktop and phones',()=>{
  const aim=createLanceLook()
  for(const aspect of [360/820,390/844,1,16/9,21/9]){
    for(let s=276.7;canLook(s);s+=.3){
      const {x,y,width}=routeAt(s,1)
      for(const side of [-.49,0,.49]){
        const cam=new PerspectiveCamera(74,aspect,.04,500)
        cam.position.set(x+side*width,y+1.7,-s)
        const eye=cam.position.clone()
        cam.fov=aim(cam,1.1,false,74)
        cam.updateProjectionMatrix()
        cam.updateMatrixWorld()
        assert.deepEqual(cam.position,eye)
        for(const target of [lanceTip,...punctures]){
          const v=target.clone().project(cam)
          assert.ok(Math.max(Math.abs(v.x),Math.abs(v.y))<.9 && v.z<1 && v.z>0)
        }
      }
    }
  }
})
