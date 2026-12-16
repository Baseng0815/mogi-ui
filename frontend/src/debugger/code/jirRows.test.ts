import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Instruction } from '../model.ts'
import { type JirRow, jirRows } from './jirRows.ts'

function instruction(address: bigint, symbol?: string): Instruction {
  return {
    location: { address, symbol },
    bytes: new Uint8Array(),
    mnemonic: 'nop',
    operands: [],
    translation: { kind: 'lifted', operations: [] },
  }
}

const block = (blockAddress: bigint) => ({ blockAddress, operations: [] })

function describe(row: JirRow): string {
  switch (row.kind) {
    case 'symbol':
      return row.symbol
    case 'block':
      return `block ${row.block.blockAddress}`
    case 'instruction':
      return `${row.instruction.location.address}`
  }
}

test('a heading precedes only the first instruction of a symbol', () => {
  const rows = jirRows([instruction(1n, 'a'), instruction(2n, 'a'), instruction(3n, 'b')], [])
  assert.deepEqual(rows.map(describe), ['a', '1', '2', 'b', '3'])
})

test('a symbol gets a new heading after instructions without a symbol', () => {
  const rows = jirRows([instruction(1n, 'a'), instruction(2n), instruction(3n, 'a')], [])
  assert.deepEqual(rows.map(describe), ['a', '1', '2', 'a', '3'])
})

test('block operations stand between the heading and the first instruction of the block', () => {
  const rows = jirRows([instruction(1n, 'a'), instruction(5n, 'b')], [block(5n)])
  assert.deepEqual(rows.map(describe), ['a', '1', 'b', 'block 5', '5'])
})

test('blocks without a listed first instruction keep their place in the address order', () => {
  const rows = jirRows([instruction(2n, 'a'), instruction(5n, 'b')], [block(1n), block(3n), block(9n)])
  assert.deepEqual(rows.map(describe), ['block 1', 'a', '2', 'block 3', 'b', '5', 'block 9'])
})
