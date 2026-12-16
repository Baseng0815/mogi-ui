import type { GuestAddress, MemoryCell } from '../model.ts'

export const ROW_WIDTHS = [8, 16, 32] as const

/** The number of bytes in one row. */
export type RowWidth = (typeof ROW_WIDTHS)[number]
export type RowWidthSetting = 'auto' | RowWidth

export const BYTES_PER_GROUP = 4
export const PANEL_PADDING_PX = 12
/** Separates the address, the byte groups and the ASCII column. */
export const COLUMN_GAP_PX = 12
export const SEPARATOR_WIDTH_PX = 1

const CHARACTERS_PER_BYTE = 2

export interface MemoryRowLayout {
  /** A multiple of the row width. */
  address: GuestAddress
  /** The index in the cells of the byte at `address`. Negative when the cells start later in the row. */
  firstIndex: number
  /** One entry for each column. `undefined` marks a position before or after the cells. */
  cells: readonly (MemoryCell | undefined)[]
}

export function layoutRows(
  start: GuestAddress,
  cells: readonly MemoryCell[],
  rowWidth: RowWidth,
): MemoryRowLayout[] {
  const rows: MemoryRowLayout[] = []
  if (cells.length === 0) return rows
  for (let first = -leadingBlanks(start, rowWidth); first < cells.length; first += rowWidth) {
    rows.push({
      address: start + BigInt(first),
      firstIndex: first,
      cells: Array.from({ length: rowWidth }, (_, column) => cells[first + column]),
    })
  }
  return rows
}

/** Tells a row with the same content from one that a write changed. Each stop brings new cells. */
export function sameRowContent(a: MemoryRowLayout, b: MemoryRowLayout): boolean {
  return (
    a.address === b.address &&
    a.firstIndex === b.firstIndex &&
    a.cells.length === b.cells.length &&
    a.cells.every((cell, column) => {
      const other = b.cells[column]
      if (!cell || !other) return cell === other
      return cell.value === other.value && cell.previous === other.previous
    })
  )
}

/** Returns the index of an address in the cells, or `undefined` when they do not cover it. */
export function indexOfAddress(
  address: GuestAddress | undefined,
  start: GuestAddress,
  count: number,
): number | undefined {
  if (address === undefined || address < start || address >= start + BigInt(count)) return undefined
  return Number(address - start)
}

/** Returns the width of a row with its padding. `addressLength` counts characters. */
export function rowWidthPx(
  rowWidth: RowWidth,
  addressLength: number,
  characterWidthPx: number,
): number {
  const groups = rowWidth / BYTES_PER_GROUP
  const gapsWithinGroups = rowWidth - groups
  const characters = addressLength + rowWidth * CHARACTERS_PER_BYTE + gapsWithinGroups + rowWidth
  // A gap precedes each group and stands on both sides of the separator.
  const columnGaps = groups + 2
  return (
    characters * characterWidthPx +
    columnGaps * COLUMN_GAP_PX +
    SEPARATOR_WIDTH_PX +
    2 * PANEL_PADDING_PX
  )
}

/** Returns the largest row width that fits, or the smallest one when none fits. */
export function fittingRowWidth(
  availableWidthPx: number,
  addressLength: number,
  characterWidthPx: number,
): RowWidth {
  return (
    ROW_WIDTHS.findLast(
      (width) => rowWidthPx(width, addressLength, characterWidthPx) <= availableWidthPx,
    ) ?? ROW_WIDTHS[0]
  )
}

interface GridExtent {
  start: GuestAddress
  count: number
  rowWidth: RowWidth
  /** How many rows Page Up and Page Down move. */
  pageRows: number
}

/** Returns the index that a key moves to, or `undefined` when the key does not move. */
export function nextByteIndex(
  key: string,
  toGridEdge: boolean,
  index: number,
  { start, count, rowWidth, pageRows }: GridExtent,
): number | undefined {
  const last = count - 1
  const column = (index + leadingBlanks(start, rowWidth)) % rowWidth
  // A vertical move keeps the column, also where the first or last row does not have that byte.
  const up = (rows: number) => index - Math.min(rows, Math.floor(index / rowWidth)) * rowWidth
  const down = (rows: number) =>
    index + Math.min(rows, Math.floor((last - index) / rowWidth)) * rowWidth

  switch (key) {
    case 'ArrowLeft':
      return Math.max(index - 1, 0)
    case 'ArrowRight':
      return Math.min(index + 1, last)
    case 'ArrowUp':
      return up(1)
    case 'ArrowDown':
      return down(1)
    case 'PageUp':
      return up(pageRows)
    case 'PageDown':
      return down(pageRows)
    case 'Home':
      return toGridEdge ? 0 : Math.max(index - column, 0)
    case 'End':
      return toGridEdge ? last : Math.min(index - column + rowWidth - 1, last)
    default:
      return undefined
  }
}

function leadingBlanks(start: GuestAddress, rowWidth: RowWidth): number {
  return Number(start % BigInt(rowWidth))
}
