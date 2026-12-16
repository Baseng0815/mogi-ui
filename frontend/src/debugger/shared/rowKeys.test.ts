import assert from 'node:assert/strict'
import { test } from 'node:test'
import { belongsToText, rowActionKey } from './rowKeys.ts'

const press = (key: string, modifiers = {}) => ({
  key,
  repeat: false,
  ctrlKey: false,
  altKey: false,
  metaKey: false,
  shiftKey: false,
  ...modifiers,
})

test('a row acts on the first press of a plain key', () => {
  assert.equal(rowActionKey(press('Enter')), 'Enter')
  assert.equal(rowActionKey(press('Delete')), 'Delete')
})

test('a held key acts once, so that it cannot remove one row after another', () => {
  assert.equal(rowActionKey(press('Delete', { repeat: true })), undefined)
  assert.equal(rowActionKey(press('Enter', { repeat: true })), undefined)
})

test('a row leaves application shortcuts such as Ctrl+Enter alone', () => {
  for (const modifier of ['ctrlKey', 'altKey', 'metaKey', 'shiftKey']) {
    assert.equal(rowActionKey(press('Enter', { [modifier]: true })), undefined)
  }
})

test('a text field keeps the keys that edit its text', () => {
  for (const key of ['a', 'Enter', 'Delete', 'ArrowLeft', 'Home']) {
    assert.equal(belongsToText(press(key)), true, key)
  }
  for (const key of ['a', 'c', 'V', 'x', 'z', 'y', 'ArrowRight', 'Backspace', 'Enter']) {
    assert.equal(belongsToText(press(key, { ctrlKey: true })), true, `Ctrl+${key}`)
  }
})

test('Escape is not for the text, so that it still closes a dialog around the field', () => {
  assert.equal(belongsToText(press('Escape')), false)
})

test('a text field passes application shortcuts on', () => {
  assert.equal(belongsToText(press('F9')), false)
  assert.equal(belongsToText(press('s', { ctrlKey: true })), false)
  assert.equal(belongsToText(press('S', { metaKey: true })), false)
  assert.equal(belongsToText(press('F7', { ctrlKey: true })), false)
})
