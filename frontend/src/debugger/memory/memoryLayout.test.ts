import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { MemoryCell } from '../model.ts'
import {
  sameRowContent,
  fittingRowWidth,
  indexOfAddress,
  layoutRows,
  nextByteIndex,
  rowWidthPx,
} from './memoryLayout.ts'

const CHARACTER_WIDTH_PX = 7.25
const SHORT_ADDRESS_LENGTH = '0x403000'.length
const LONG_ADDRESS_LENGTH = '0xffffffffffffff80'.length

function cellsWithValues(count: number): MemoryCell[] {
  return Array.from({ length: count }, (_, value) => ({ value }))
}

/** Shows each row as its address and its values, with `--` at a blank position. */
function describeRows(...layout: Parameters<typeof layoutRows>): string[] {
  return layoutRows(...layout).map(({ address, cells }) => {
    const values = cells.map((cell) => (cell ? cell.value.toString().padStart(2, '0') : cell === null ? '??' : '--'))
    return `${address.toString(16)}: ${values.join(' ')}`
  })
}

test('rows of an aligned range start at its first byte', () => {
  assert.deepEqual(describeRows(0x1000n, cellsWithValues(16), 8), [
    '1000: 00 01 02 03 04 05 06 07',
    '1008: 08 09 10 11 12 13 14 15',
  ])
})

test('an unaligned start and an end within a row leave blank positions', () => {
  assert.deepEqual(describeRows(0x1005n, cellsWithValues(13), 8), [
    '1000: -- -- -- -- -- 00 01 02',
    '1008: 03 04 05 06 07 08 09 10',
    '1010: 11 12 -- -- -- -- -- --',
  ])
  assert.equal(layoutRows(0x1005n, cellsWithValues(13), 8)[0].firstIndex, -5)
})

test('a range within one row has blanks on both sides', () => {
  assert.deepEqual(describeRows(0x1002n, [{ value: 7 }, null], 8), ['1000: -- -- 07 ?? -- -- -- --'])
})

test('an empty range has no rows', () => {
  assert.deepEqual(layoutRows(0x1000n, [], 16), [])
  assert.deepEqual(layoutRows(0x1003n, [], 16), [])
})

test('addresses at the top of the 64-bit space stay exact', () => {
  const start = 0xffff_ffff_ffff_fff3n
  assert.deepEqual(describeRows(start, cellsWithValues(13), 8), [
    'fffffffffffffff0: -- -- -- 00 01 02 03 04',
    'fffffffffffffff8: 05 06 07 08 09 10 11 12',
  ])
  assert.equal(indexOfAddress(0xffff_ffff_ffff_ffffn, start, 13), 12)
  assert.equal(indexOfAddress(0xffff_ffff_ffff_fff2n, start, 13), undefined)
})

test('an address outside the cells has no index', () => {
  assert.equal(indexOfAddress(0x1000n, 0x1000n, 4), 0)
  assert.equal(indexOfAddress(0x1004n, 0x1000n, 4), undefined)
  assert.equal(indexOfAddress(undefined, 0x1000n, 4), undefined)
})

test('a row width fits up to the exact pixel', () => {
  for (const width of [16, 32] as const) {
    const exact = rowWidthPx(width, SHORT_ADDRESS_LENGTH, CHARACTER_WIDTH_PX)
    assert.equal(fittingRowWidth(exact, SHORT_ADDRESS_LENGTH, CHARACTER_WIDTH_PX), width)
    assert.equal(fittingRowWidth(exact - 0.1, SHORT_ADDRESS_LENGTH, CHARACTER_WIDTH_PX), width / 2)
  }
})

test('the smallest row width applies when none fits', () => {
  assert.equal(fittingRowWidth(100, SHORT_ADDRESS_LENGTH, CHARACTER_WIDTH_PX), 8)
})

test('a longer address can make the row narrower', () => {
  // 8 + 16 * 4 - 4 characters, six gaps, the separator and the padding.
  assert.equal(rowWidthPx(16, SHORT_ADDRESS_LENGTH, CHARACTER_WIDTH_PX), 68 * 7.25 + 72 + 1 + 24)
  assert.equal(fittingRowWidth(610, SHORT_ADDRESS_LENGTH, CHARACTER_WIDTH_PX), 16)
  assert.equal(fittingRowWidth(610, LONG_ADDRESS_LENGTH, CHARACTER_WIDTH_PX), 8)
})

test('keys move by byte, row, page and edge, and stop at the ends', () => {
  // Rows of indexes: -5..2, 3..10, 11..18 and 19..24.
  const extent = { start: 0x1005n, count: 25, rowWidth: 8, pageRows: 2 } as const
  const cases: [key: string, toGridEdge: boolean, from: number, to: number | undefined][] = [
    ['ArrowLeft', false, 3, 2],
    ['ArrowLeft', false, 0, 0],
    ['ArrowRight', false, 2, 3],
    ['ArrowRight', false, 24, 24],
    ['ArrowUp', false, 8, 0],
    // The first row has no byte above index 7, so the selection stays.
    ['ArrowUp', false, 7, 7],
    ['ArrowDown', false, 16, 24],
    ['ArrowDown', false, 17, 17],
    ['PageDown', false, 3, 19],
    ['PageDown', false, 11, 19],
    ['PageUp', false, 23, 7],
    ['Home', false, 6, 3],
    ['Home', false, 2, 0],
    ['End', false, 6, 10],
    ['End', false, 20, 24],
    ['Home', true, 20, 0],
    ['End', true, 0, 24],
    ['Tab', false, 5, undefined],
  ]
  for (const [key, toGridEdge, from, to] of cases) {
    assert.equal(nextByteIndex(key, toGridEdge, from, extent), to, `${key} from ${from}`)
  }
})

test('a row is the same until its address or one of its bytes changes', () => {
  const row = { address: 0x10n, firstIndex: 0, cells: [{ value: 1 }, null, undefined] }
  const withCells = (cells: (MemoryCell | undefined)[]) => ({ ...row, cells })
  assert.equal(sameRowContent(row, withCells([{ value: 1 }, null, undefined])), true)
  assert.equal(sameRowContent(row, withCells([{ value: 2 }, null, undefined])), false)
  assert.equal(sameRowContent(row, withCells([{ value: 1, previous: 0 }, null, undefined])), false)
  assert.equal(sameRowContent(row, withCells([{ value: 1 }, undefined, undefined])), false)
  assert.equal(sameRowContent(row, { ...row, address: 0x20n }), false)
})
