import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chooseOverflow } from './toolbarOverflow.ts'

const WIDTHS = { primary: 400, snapshots: 100, separator: 25, secondary: 80, overflowButton: 32 }

test('every part stays in a bar that just fits them', () => {
  assert.equal(chooseOverflow(605, WIDTHS), 'none')
})

test('the secondary part moves first and the snapshots follow', () => {
  assert.equal(chooseOverflow(604, WIDTHS), 'secondary')
  assert.equal(chooseOverflow(532, WIDTHS), 'secondary')
  assert.equal(chooseOverflow(531, WIDTHS), 'secondary-and-snapshots')
})
