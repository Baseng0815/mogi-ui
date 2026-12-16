import assert from 'node:assert/strict'
import { test } from 'node:test'
import { followsEnd } from './followEnd.ts'

const VIEW = 100

test('output that arrives before the scroll event does not stop the following', () => {
  // The component scrolled to 900. The content then grew from 1000 to 1060 before the event.
  const after = followsEnd(true, 900, { scrollTop: 900, scrollHeight: 1060, clientHeight: VIEW })
  assert.equal(after, true)
})

test('scrolling up stops the following', () => {
  assert.equal(followsEnd(true, 900, { scrollTop: 800, scrollHeight: 1000, clientHeight: VIEW }), false)
})

test('the first pixels of a smooth scroll up stop the following', () => {
  assert.equal(followsEnd(true, 900, { scrollTop: 897, scrollHeight: 1000, clientHeight: VIEW }), false)
})

test('a fractional position at the end keeps the following', () => {
  const after = followsEnd(true, 900, { scrollTop: 899.5, scrollHeight: 1000, clientHeight: VIEW })
  assert.equal(after, true)
})

test('scrolling down resumes it only at the end', () => {
  assert.equal(followsEnd(false, 500, { scrollTop: 600, scrollHeight: 1000, clientHeight: VIEW }), false)
  assert.equal(followsEnd(false, 600, { scrollTop: 899, scrollHeight: 1000, clientHeight: VIEW }), true)
})

test('content that becomes shorter keeps the following', () => {
  assert.equal(followsEnd(true, 900, { scrollTop: 200, scrollHeight: 300, clientHeight: VIEW }), true)
})
