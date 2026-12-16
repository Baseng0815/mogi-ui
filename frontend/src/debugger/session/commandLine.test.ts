import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatCommandLine, parseCommandLine } from './commandLine.ts'

test('splits words with the quoting rules of a POSIX shell', () => {
  const cases: [string, string[]][] = [
    ['', []],
    [' \t\n ', []],
    ['  --port 80\t-v\n', ['--port', '80', '-v']],
    ["'a b' \"c d\" e\\ f", ['a b', 'c d', 'e f']],
    ["--name='a b'\"c\"d", ['--name=a bcd']],
    ["'' a \"\"", ['', 'a', '']],
    ["'a\\n\"'", ['a\\n"']],
    ['"\\$\\`\\"\\\\ \\n \'"', ['$`"\\ \\n \'']],
    ['\\n\\\\\\\'\\"', ['n\\\'"']],
    ['a\\\nb "c\\\nd" \\\n e', ['ab', 'cd', 'e']],
    ['"a\nb"', ['a\nb']],
  ]
  for (const [text, words] of cases) assert.deepEqual(parseCommandLine(text), { words }, text)
})

test('keeps expansions, operators and comments as text', () => {
  assert.deepEqual(parseCommandLine('$HOME ~ *.c "$(id)" > #x'), {
    words: ['$HOME', '~', '*.c', '$(id)', '>', '#x'],
  })
})

test('rejects an unclosed quote and a backslash at the end', () => {
  const cases: [string, RegExp][] = [
    ["a 'b", /single quote/],
    ['a "b', /double quote/],
    ['"b\\"', /double quote/],
    ["'a' '", /single quote/],
    ['a\\', /backslash/],
  ]
  for (const [text, reason] of cases) {
    const parsed = parseCommandLine(text)
    assert.ok('error' in parsed, text)
    assert.match(parsed.error, reason, text)
  }
})

test('formats plain words without quotes and quotes the others', () => {
  assert.equal(formatCommandLine(['--in=/tmp/a.bin', 'a b', "it's", '']), `--in=/tmp/a.bin 'a b' "it's" ''`)
})

test('restores every word from its formatted form', () => {
  const words = ['', ' ', 'a b', "'", '"', '\\', "it's $5", '\\\'"`', 'a\nb', '\t', '*', '#', '~', '', 'é😀', 'a\\']
  assert.deepEqual(parseCommandLine(formatCommandLine(words)), { words })
  assert.deepEqual(parseCommandLine(formatCommandLine([])), { words: [] })
  for (const word of words) {
    assert.deepEqual(parseCommandLine(formatCommandLine([word])), { words: [word] }, word)
  }
})
