import {test} from 'node:test'
import assert from 'node:assert/strict'
import {jobs,records,links,displayName} from '../src/profile.ts'
import {renderResume} from '../resume/document.ts'

for(const language of ['ru','en']){
  test('direct résumé is readable offline without the game or JS · '+language,()=>{
    const page=renderResume(language,'')
    assert.ok(page.includes('<html lang="'+language+'">'))
    assert.ok(page.includes('href="/resume-'+language+'.pdf" download'))
    for(const url of ['/','/resume/','/resume/en/',...links.map(l=>l[2]),'https://lokobasket.com/','https://donskoylombard.ru/']){
      assert.ok(page.includes('href="'+url+'"'),url)
    }
    assert.ok(page.includes(displayName))
    for(const [,company] of jobs)assert.ok(page.includes(company))
    assert.doesNotMatch(page,/<script|<canvas|modulepreload|\.glb|\.tsx/i)
    if(language==='ru'){
      for(const row of jobs)assert.ok(page.includes(row[3]))
      for(const task of records)assert.ok(page.includes(task.text))
    }else{
      assert.doesNotMatch(page,/[а-яё]/i)
      assert.ok(page.includes('Fullstack Developer') && page.includes('Selected work'))
    }
  })
}
