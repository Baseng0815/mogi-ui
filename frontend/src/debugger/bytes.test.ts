import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  formatExactText,
  formatExcerpt,
  formatHex,
  formatText,
  parseEscaped,
  parseHex,
} from './bytes.ts'

const FRAME = Uint8Array.of(0x80, 0x4d, 0x4f, 0x47, 0x49)
const ascii = (text: string) => new TextEncoder().encode(text)

test('formats bytes as hex pairs and as escaped text', () => {
  assert.equal(formatHex(FRAME), '80 4d 4f 47 49')
  assert.equal(formatExactText(FRAME), '\\x80MOGI')
})

test('escapes the first and last bytes outside the printable range', () => {
  assert.equal(formatExactText(Uint8Array.of(0x1f, 0x20, 0x7e, 0x7f)), '\\x1f ~\\x7f')
})

test('escapes spaces at the edges, where a reader cannot see them', () => {
  assert.equal(formatExactText(ascii('  MO GI ')), '\\x20\\x20MO GI\\x20')
  assert.equal(formatExactText(ascii(' ')), '\\x20')
  assert.equal(formatExactText(ascii(' \n ')), '\\x20\\n\\x20')
  assert.equal(formatText(ascii(' \n ')), ' \\n ')
})

test('parses hex pairs with or without spaces', () => {
  assert.deepEqual(parseHex('80 4d4F 47\n49 '), FRAME)
  assert.deepEqual(parseHex(''), new Uint8Array())
})

test('rejects incomplete and non-hex input', () => {
  for (const text of ['8', '80 4', '8 0', 'zz', '0x80']) {
    assert.equal(parseHex(text), undefined, text)
  }
})

test('parses escapes and encodes other text as UTF-8', () => {
  assert.deepEqual(parseEscaped('\\x80MOGI'), FRAME)
  assert.deepEqual(parseEscaped('a\\n\\r\\t\\0\\\\'), Uint8Array.of(0x61, 0x0a, 0x0d, 0x09, 0x00, 0x5c))
  assert.deepEqual(parseEscaped('é'), Uint8Array.of(0xc3, 0xa9))
})

test('parses text that is longer than an argument list can be', () => {
  const length = 1_000_000
  assert.equal(parseEscaped('A'.repeat(length))?.length, length)
})

test('rejects unknown and incomplete escapes', () => {
  for (const text of ['\\', '\\q', '\\x', '\\x8', '\\xzz']) {
    assert.equal(parseEscaped(text), undefined, text)
  }
})

test('restores every byte from its escaped form', () => {
  const everyByte = Uint8Array.from({ length: 256 }, (_, byte) => byte)
  assert.deepEqual(parseEscaped(formatExactText(everyByte)), everyByte)
})

test('shortens only data above the limit', () => {
  assert.equal(formatExcerpt(ascii('abc'), 3), 'abc')
  assert.equal(formatExcerpt(ascii('abcd'), 3), 'abc…')
  assert.equal(formatExcerpt(ascii('abcd'), 2, formatHex), '61 62…')
})
