import assert from 'node:assert/strict'
import { test } from 'node:test'
import { indexOfRow, nextRowIndex } from './rowPlacement.ts'

test('a row is found again after rows above it appear', () => {
  assert.equal(indexOfRow(['new', 'a', 'b'], { key: 'b', index: 1 }), 2)
})

test('the row that takes the place of a removed row follows it', () => {
  assert.equal(indexOfRow(['a', 'c'], { key: 'b', index: 1 }), 1)
})

test('arrow keys stop at both ends of the list', () => {
  assert.equal(nextRowIndex('ArrowDown', 0, 2), 1)
  assert.equal(nextRowIndex('ArrowDown', 2, 2), 2)
  assert.equal(nextRowIndex('ArrowUp', 0, 2), 0)
  assert.equal(nextRowIndex('Home', 2, 2), 0)
  assert.equal(nextRowIndex('End', 0, 2), 2)
})

test('other keys do not move the focus', () => {
  assert.equal(nextRowIndex('ArrowRight', 1, 2), undefined)
})
