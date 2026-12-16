import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatLocation, formatSymbol, parseAddress } from './format.ts'

test('names a location by symbol and offset, and by address without a symbol', () => {
  assert.equal(formatLocation({ address: 0x40101dn, symbol: 'read_length', offset: 9 }), 'read_length+0x9')
  assert.equal(formatLocation({ address: 0x401014n, symbol: 'read_length', offset: 0 }), 'read_length')
  assert.equal(formatLocation({ address: 0x401014n }), '0x401014')
  assert.equal(formatSymbol({ address: 0x401014n }), undefined)
})

test('parses addresses up to 64 bits', () => {
  assert.equal(parseAddress(' 0x403020 '), 0x403020n)
  assert.equal(parseAddress('FFFFFFFFFFFFFF80'), 0xffffffffffffff80n)
  for (const text of ['', '0x', 'frame', '1ffffffffffffffff']) {
    assert.equal(parseAddress(text), undefined, text)
  }
})
