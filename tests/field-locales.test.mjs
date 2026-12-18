import test from 'node:test'
import assert from 'node:assert/strict'
import { fieldCopy, reportFrames, controlsRows } from '../src/fieldText.ts'
import { records } from '../src/profile.ts'
test('the English desk reveals the same clue, and every archive frame is readable in English without rewriting the résumé',()=>{
  const text=fieldCopy.en.desk
  assert.match(text.entry,/water/i)
  assert.match(text.map('04'),/04/)
  for(const lang of ['ru','en']){
    assert.equal(reportFrames(lang).length,records.length+2)
    assert.equal(reportFrames(lang)[0].heading,'skate witches')
    assert.match(reportFrames(lang).at(-1).text,lang==='ru'?/два раза/i:/twice/i)
  }
  for(const frame of reportFrames('en')) for(const line of Object.values(frame)) assert.doesNotMatch(line,/[А-Яа-яЁё]/)
  assert.match(records[0].heading,/[А-Яа-яЁё]/)
})
test('keyboard and touchscreen instructions remain complete in both languages',()=>{
  for(const touch of [true,false]){
    assert.equal(controlsRows('ru',touch).length,controlsRows('en',touch).length)
    for(const [key,help] of controlsRows('en',touch)){assert.ok(key && help);assert.doesNotMatch(key+help,/[А-Яа-яЁё]/)}
  }
})
