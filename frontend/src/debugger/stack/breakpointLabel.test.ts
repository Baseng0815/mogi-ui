import assert from 'node:assert/strict'
import { test } from 'node:test'
import { breakpointLabel } from './breakpointLabel.ts'

test('a resolved breakpoint is named by its symbol and offset, not by its expression', () => {
  const location = { address: 0x40101dn, symbol: 'read_length', offset: 9 }
  assert.deepEqual(breakpointLabel({ id: 'b', expression: '0x40101d', location, enabled: false }), {
    name: 'read_length+0x9',
    address: '0x40101d',
    accessibleName: 'read_length+0x9 at 0x40101d, disabled',
  })
})

test('a resolved breakpoint without a symbol keeps its expression beside the address', () => {
  const location = { address: 0x401014n }
  assert.deepEqual(breakpointLabel({ id: 'b', expression: '$rip', location, enabled: true }), {
    name: '$rip',
    address: '0x401014',
    accessibleName: '$rip at 0x401014, enabled',
  })
})

test('an expression that is the address appears once', () => {
  const location = { address: 0x401014n }
  for (const expression of ['0x401014', '401014', '0x00401014']) {
    const label = breakpointLabel({ id: 'b', expression, location, enabled: true })
    assert.equal(label.name, expression)
    assert.equal(label.address, undefined, expression)
  }
})

test('an unresolved breakpoint says that it is pending and has no address', () => {
  const label = breakpointLabel({ id: 'b', expression: 'plugin_init', enabled: true })
  assert.equal(label.name, 'plugin_init')
  assert.equal(label.address, undefined)
  assert.equal(label.accessibleName, 'plugin_init, enabled, pending, address not known yet')
})
