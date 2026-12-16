import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  draftOf,
  hasOptionalError,
  hasOptionalValue,
  type LaunchConfiguration,
  nextRowKey,
  parseDraft,
  resolveChoice,
  sameFieldErrors,
} from './launchConfiguration.ts'

const CONFIGURATION: LaunchConfiguration = {
  systemRoot: '/srv/root',
  executable: '/bin/decoder',
  architecture: 'x86_64',
  backend: 'jit',
  arguments: ['--name', 'a b', ''],
  workingDirectory: '',
  environment: [
    { name: 'PATH', value: '/bin' },
    { name: 'EMPTY', value: '' },
  ],
}

function errorsOf(changes: Partial<ReturnType<typeof draftOf>>) {
  const parsed = parseDraft({ ...draftOf(CONFIGURATION), ...changes })
  assert.ok('errors' in parsed)
  return parsed.errors
}

test('restores a configuration from its draft', () => {
  assert.deepEqual(parseDraft(draftOf(CONFIGURATION)), { configuration: CONFIGURATION })
})

test('requires a system root, an executable, an architecture and a backend', () => {
  const { fields } = errorsOf({ systemRoot: '', executable: '  ', architecture: '', backend: '' })
  assert.deepEqual(Object.keys(fields), ['systemRoot', 'executable', 'architecture', 'backend'])
})

test('reports an argument line with an unclosed quote', () => {
  assert.deepEqual(Object.keys(errorsOf({ arguments: '"a' }).fields), ['arguments'])
})

test('rejects an empty name, a name with an equals sign and the second use of a name', () => {
  const names = ['A', '', 'B=C', 'A', 'a']
  const environment = names.map((name, key) => ({ key, name, value: '' }))
  const { fields, environmentRows } = errorsOf({ environment })
  assert.deepEqual(fields, {})
  assert.deepEqual(Object.keys(environmentRows), ['1', '2', '3'])
})

test('keeps an available choice and never replaces an unavailable one silently', () => {
  assert.equal(resolveChoice('jit', ['interpreter', 'jit']), 'jit')
  assert.equal(resolveChoice('gone', ['interpreter', 'jit']), '')
  assert.equal(resolveChoice('gone', ['jit']), 'jit')
  assert.equal(resolveChoice('jit', []), '')
})

test('gives a new row a key that no other row has', () => {
  assert.equal(nextRowKey([]), 0)
  assert.equal(nextRowKey([4, 1].map((key) => ({ key, name: '', value: '' }))), 5)
})

test('compares field errors by content', () => {
  assert.ok(sameFieldErrors({}, { backend: undefined }))
  assert.ok(sameFieldErrors({ backend: 'x' }, { backend: 'x' }))
  assert.ok(!sameFieldErrors({ backend: 'x' }, { backend: 'y' }))
  assert.ok(!sameFieldErrors({ backend: 'x' }, {}))
})

test('finds a value or an error in the optional fields only', () => {
  const required = { ...CONFIGURATION, arguments: [], environment: [], workingDirectory: '' }
  assert.equal(hasOptionalValue(draftOf(required)), false)
  assert.equal(hasOptionalValue(draftOf({ ...required, workingDirectory: '/tmp' })), true)
  assert.equal(hasOptionalValue(draftOf({ ...required, arguments: ['-v'] })), true)

  assert.equal(hasOptionalError(errorsOf({ systemRoot: '' })), false)
  assert.equal(hasOptionalError(errorsOf({ arguments: '"' })), true)
  assert.equal(hasOptionalError({ fields: {}, environmentRows: { 0: 'Enter a name' } }), true)
})
