import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Breakpoint, CodeLocation, Instruction } from '../model.ts'
import { breakpointsByAddress, columnLengths, hasInlineJir, symbolHeadingAt } from './assemblyRows.ts'

function instruction(location: CodeLocation, mnemonic = 'nop'): Instruction {
  return {
    location,
    bytes: new Uint8Array(),
    mnemonic,
    operands: [],
    translation: { kind: 'lifted', operations: [] },
  }
}

function breakpoint(id: string, enabled: boolean, address?: bigint): Breakpoint {
  return { id, expression: id, enabled, location: address === undefined ? undefined : { address } }
}

test('an enabled breakpoint wins at a shared address in either order', () => {
  const enabled = breakpoint('enabled', true, 0x10n)
  const disabled = breakpoint('disabled', false, 0x10n)

  assert.equal(breakpointsByAddress([enabled, disabled]).get(0x10n), enabled)
  assert.equal(breakpointsByAddress([disabled, enabled]).get(0x10n), enabled)
})

test('a pending breakpoint has no row', () => {
  assert.equal(breakpointsByAddress([breakpoint('pending', true)]).size, 0)
})

test('a heading appears where the symbol changes and never without a symbol', () => {
  const instructions = [
    instruction({ address: 0x10n, symbol: 'copy', offset: 4 }),
    instruction({ address: 0x11n, symbol: 'copy', offset: 5 }),
    instruction({ address: 0x12n }),
    instruction({ address: 0x13n, symbol: 'main' }),
  ]

  assert.deepEqual(
    instructions.map((_, index) => symbolHeadingAt(instructions, index)),
    ['copy', undefined, undefined, 'main'],
  )
})

test('column lengths follow the longest address and mnemonic', () => {
  const instructions = [
    instruction({ address: 0x7fff_f7a1_2345n }),
    instruction({ address: 0x10n }, 'vpbroadcastb'),
  ]

  assert.deepEqual(columnLengths(instructions), { address: 14, mnemonic: 12 })
})

test('a failed translation has inline JIR, an empty one and a system call have none', () => {
  const empty = instruction({ address: 0x10n })
  const failed: Instruction = { ...empty, translation: { kind: 'failed', reason: 'unknown' } }
  const lifted: Instruction = {
    ...empty,
    translation: { kind: 'lifted', operations: [{ target: 'rax', expression: '1', raw: '' }] },
  }

  assert.equal(hasInlineJir(empty, undefined), false)
  assert.equal(hasInlineJir(failed, undefined), true)
  assert.equal(hasInlineJir(lifted, { kind: 'branch', taken: true }), true)
  assert.equal(hasInlineJir(lifted, { kind: 'syscall', call: 'read()' }), false)
})
