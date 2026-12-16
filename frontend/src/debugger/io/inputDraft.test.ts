import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  escapeLineBreaks,
  explainFileSize,
  formatDraft,
  MAX_INPUT_BYTES,
  parseDraft,
  switchEncoding,
} from './inputDraft.ts'

const FRAME = Uint8Array.of(0x80, 0x4d, 0x4f, 0x47, 0x49)

test('parses the same bytes from both encodings', () => {
  assert.deepEqual(parseDraft({ encoding: 'hex', text: '80 4d 4f 47 49' }), { bytes: FRAME })
  assert.deepEqual(parseDraft({ encoding: 'text', text: '\\x80MOGI' }), { bytes: FRAME })
})

test('an empty draft holds no bytes', () => {
  assert.deepEqual(parseDraft({ encoding: 'hex', text: ' ' }), { bytes: new Uint8Array() })
  assert.deepEqual(parseDraft({ encoding: 'text', text: '' }), { bytes: new Uint8Array() })
})

test('names the first mistake in a draft', () => {
  const cases = [
    ['hex', '80 4', 'Use two hex digits for each byte'],
    ['hex', '80 4g', '“g” is not a hex digit'],
    ['text', 'a\\n\\x8', 'Use two hex digits after \\x'],
    ['text', '\\\\q \\q', '\\q is not an escape. Write \\\\ for a backslash'],
    ['text', 'path\\', 'Write \\\\ for a backslash'],
  ] as const
  for (const [encoding, text, error] of cases) {
    assert.deepEqual(parseDraft({ encoding, text }), { error }, text)
  }
})

test('switching the encoding converts the bytes', () => {
  const hex = { encoding: 'hex', text: '80 4d 4f 47 49' } as const
  const text = { encoding: 'text', text: '\\x80MOGI' } as const
  assert.deepEqual(switchEncoding(hex, 'text'), text)
  assert.deepEqual(switchEncoding(text, 'hex'), hex)
})

test('switching the encoding keeps the text of an invalid draft', () => {
  assert.deepEqual(switchEncoding({ encoding: 'hex', text: '80 4' }, 'text'), { encoding: 'text', text: '80 4' })
  assert.deepEqual(switchEncoding({ encoding: 'text', text: 'a\\q' }, 'hex'), { encoding: 'hex', text: 'a\\q' })
})

test('selecting the current encoding keeps the spelling of the draft', () => {
  const draft = { encoding: 'hex', text: '804D' } as const
  assert.equal(switchEncoding(draft, 'hex'), draft)
})

test('accepts the largest input in both encodings and rejects one more byte', () => {
  for (const encoding of ['hex', 'text'] as const) {
    const largest = formatDraft(new Uint8Array(MAX_INPUT_BYTES).fill(0x80), encoding)
    const tooLong = formatDraft(new Uint8Array(MAX_INPUT_BYTES + 1).fill(0x80), encoding)
    assert.ok('bytes' in parseDraft(largest), encoding)
    assert.deepEqual(parseDraft(tooLong), { error: 'An input holds at most 16 KiB' }, encoding)
  }
})

test('rejects long text instead of failing on it', () => {
  for (const text of ['a'.repeat(1_000_000), 'é'.repeat(MAX_INPUT_BYTES)]) {
    assert.deepEqual(parseDraft({ encoding: 'text', text }), { error: 'An input holds at most 16 KiB' })
  }
})

test('keeps pasted line breaks as escapes', () => {
  assert.equal(escapeLineBreaks('a\r\nb\nc\rd'), 'a\\nb\\nc\\nd')
})

test('explains why a file does not fit', () => {
  assert.equal(explainFileSize('seed', 1), undefined)
  assert.equal(explainFileSize('seed', MAX_INPUT_BYTES), undefined)
  assert.equal(explainFileSize('seed', 0), 'seed is empty')
  assert.equal(explainFileSize('seed', MAX_INPUT_BYTES + 1), 'seed is too large. An input holds at most 16 KiB')
})
