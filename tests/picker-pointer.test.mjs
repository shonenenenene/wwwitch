import test from 'node:test'
import assert from 'node:assert/strict'
import { createPickerPointerGate } from '../src/shaft/pickerPointer.ts'

test('Позднее событие освобождения курсора после выбора пластинок не включает паузу', () => {
  const pointer = createPickerPointerGate()
  assert.equal(pointer.shouldPause(true, false), false)
  pointer.releaseForPicker()
  assert.equal(pointer.shouldPause(false, false), false)
  assert.equal(pointer.shouldPause(false, false), true)
})

test('Обычный выход из захвата после возврата в игру по-прежнему включает паузу', () => {
  const pointer = createPickerPointerGate()
  pointer.releaseForPicker()
  assert.equal(pointer.shouldPause(false, true), false)
  assert.equal(pointer.shouldPause(true, false), false)
  assert.equal(pointer.shouldPause(false, false), true)
})
