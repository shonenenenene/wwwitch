import test from 'node:test'
import assert from 'node:assert/strict'
import { navigatePanel, previousPanel } from '../src/panelNavigation.ts'

test('opening the engineer dossier from the powered terminal returns to the journal first',()=>{
  const desk={page:'desk',inWorld:true}
  const dossier=navigatePanel(desk,'resume')
  assert.deepEqual(dossier,{page:'resume',inWorld:true,back:'desk'})
  assert.deepEqual(previousPanel(dossier),desk)
  assert.equal(previousPanel(desk),null)
})

test('card opened independently or from pause closes to its original shell; legacy internal report can return',()=>{
  const pauseCard={page:'resume',inWorld:false}
  assert.equal(previousPanel(pauseCard),null)
  assert.equal(previousPanel({page:'contacts',inWorld:false}),null)
  assert.deepEqual(previousPanel(navigatePanel(pauseCard,'report')),pauseCard)
})

test('switching a dossier view does not lose its in-world entry',()=>{
  const dossier=navigatePanel({page:'desk',inWorld:true},'resume')
  assert.deepEqual(previousPanel(navigatePanel(dossier,'contacts')),{page:'desk',inWorld:true})
})
