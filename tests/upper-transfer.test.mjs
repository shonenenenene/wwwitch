import test from 'node:test'
import assert from 'node:assert/strict'
import { starterFloor } from '../src/shaft/starter.ts'
import { transferFrames, upperTransfer } from '../src/shaft/layers/upperTransfer.ts'

test('three transfer portals frame depth without blocking the slot', () => {
  const boxes = []
  const stone = { box(...args) { boxes.push(args) }, quad() {} }
  const metal = { box() {}, quad() {}, beam() {} }
  upperTransfer({stone,metal})
  assert.equal(transferFrames.length,3)
  let previous = 0
  for (const {x,z,half} of transferFrames) {
    assert.ok(z < previous)
    previous = z
    const frames = boxes.filter(([, ,bz]) => bz === z)
    assert.ok(frames.filter(([,y,, , h]) => y-h/2>5).length >= 1)
    assert.ok(frames.filter(([bx,y,,w,h]) => y-h/2<1 && Math.abs(bx-x)-w/2>=half-.001).length >= 2)
    assert.ok(frames.every(([bx,y,,w,h]) => y-h/2>5 || Math.abs(bx-x)-w/2>=half-.001))
  }
})

test('upper transfer geometry does not obstruct the walkable deck', () => {
  const stone = {
    box(x,y,z,w,h,d) {
      if (y+h/2 < -.08 || y-h/2 > 3.2) return
      for (let dx=-w/2; dx<=w/2; dx+=.18) {
        for (let dz=-d/2; dz<=d/2; dz+=.18) {
          assert.ok(!starterFloor(x+dx,z+dz), 'obstruction at '+[x+dx,z+dz])
        }
      }
    },
    quad() {},
  }
  upperTransfer({stone,metal:{box:stone.box,quad(){},beam(){}}})
})
