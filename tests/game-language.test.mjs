
import test from 'node:test'
import assert from 'node:assert/strict'
import {createElement,useContext} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {readLanguage,writeLanguage,pick,LanguageContext,LANGUAGE_KEY} from '../src/i18n.ts'
import {createIntroQuest,treeInspectionSeconds,diagnosisSeconds} from '../src/shaft/introQuest.ts'

test('Russian is the default, English persists and bad storage cannot block startup',()=>{
  let stored
  const prefs={getItem:k=>(assert.equal(k,LANGUAGE_KEY),stored),setItem:(k,value)=>{assert.equal(k,LANGUAGE_KEY);stored=value}}
  assert.equal(readLanguage(prefs),'ru')
  writeLanguage('en',prefs)
  assert.equal(readLanguage(prefs),'en')
  stored='de';assert.equal(readLanguage(prefs),'ru')
  const blocked={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}}
  assert.equal(readLanguage(blocked),'ru');assert.doesNotThrow(()=>writeLanguage('en',blocked))
  const Text=()=>createElement('p',null,pick(useContext(LanguageContext),'Начать','Start'))
  assert.equal(renderToStaticMarkup(createElement(Text)),'<p>Начать</p>')
  assert.equal(renderToStaticMarkup(createElement(LanguageContext.Provider,{value:'en'},createElement(Text))),'<p>Start</p>')
})
test('changing locale translates live quest captions and goals without resetting progress',()=>{
  const q=createIntroQuest()
  assert.equal(q.objectiveFor('en'),'Record signs of life')
  assert.ok(q.inspectTree())
  assert.equal(q.captionFor('ru'),'Удивительно. Как это дерево могло выжить в таких условиях?')
  q.frame({x:25,y:.54,z:-4},treeInspectionSeconds)
  assert.equal(q.objectiveFor('en'),'Check the computer in the trailer')
  q.frame({x:25,y:.54,z:2.35},.09)
  assert.match(q.captionFor('en'),/computer is on/)
  assert.match(q.captionFor('ru'),/Компьютер включён/)
  q.readComputer()
  q.frame({x:25,y:.54,z:2.35},3)
  assert.match(q.captionFor('en'),/line went down/)
  assert.match(q.captionFor('ru'),/Линия отключилась/)
  assert.equal(q.objectiveFor('en'),'Check the cabinet outside the trailer')
  assert.equal(q.phase,'fault')
  q.frame({x:0,y:0,z:0},14)
  assert.equal(q.inspectFeeder(),true)
  q.frame({x:31.82,y:.54,z:.615},diagnosisSeconds)
  assert.equal(q.usePanel(),true)
  assert.equal(q.objectiveFor('en'),'Power is coming back')
  assert.equal(q.phase,'restoring')
})
