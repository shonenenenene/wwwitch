import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

test('the pool photo maps ship locally at power-of-two size within their mobile budget',()=>{
  let bytes=0
  for(const name of ['pool-tile-photo.webp','pump-metal-photo.webp']){
    const data=readFileSync(new URL('../public/'+name,import.meta.url))
    assert.equal(data.toString('ascii',0,4),'RIFF')
    assert.equal(data.toString('ascii',8,12),'WEBP')
    const kind=data.toString('ascii',12,16)
    if(kind==='VP8X'){
      assert.equal(data.readUIntLE(24,3)+1,512)
      assert.equal(data.readUIntLE(27,3)+1,512)
    }else{
      assert.equal(kind,'VP8 ')
      assert.deepEqual([...data.slice(23,26)],[0x9d,1,0x2a])
      assert.equal(data.readUInt16LE(26)&0x3fff,512)
      assert.equal(data.readUInt16LE(28)&0x3fff,512)
    }
    bytes+=data.length
  }
  assert.ok(bytes<100*1024)
  const credits=readFileSync(new URL('../public/pool-texture-credits.txt',import.meta.url),'utf8')
  assert.match(credits,/Quintin Soloviev/)
  assert.match(credits,/CC BY 4.0/)
  assert.match(credits,/Amal Kumar/)
  assert.match(credits,/CC0 1.0/)
})