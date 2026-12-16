import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatOutputLines } from './transcriptText.ts'

const ascii = (text: string) => new TextEncoder().encode(text)

test('splits output at line breaks', () => {
  const cases: [string, string[]][] = [
    ['', []],
    ['length: ', ['length: ']],
    ['one\n', ['one']],
    ['one\r\ntwo', ['one', 'two']],
    ['one\n\ntwo\n', ['one', '', 'two']],
    ['\n', ['']],
    ['\r\n', ['']],
  ]
  for (const [text, lines] of cases) {
    assert.deepEqual(formatOutputLines(ascii(text)), lines, JSON.stringify(text))
  }
})

test('escapes the other non-printable bytes of output', () => {
  assert.deepEqual(formatOutputLines(Uint8Array.of(0x80, 0x0d, 0x41, 0x0a, 0x00)), ['\\x80\\rA', '\\x00'])
})
