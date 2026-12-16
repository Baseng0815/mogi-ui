import { memo, type ReactNode } from 'react'
import { formatHexByte, isPrintable } from '../bytes.ts'
import { formatAddress } from '../format.ts'
import type { MemoryCell } from '../model.ts'
import { BYTES_PER_GROUP, type MemoryRowLayout, sameRowContent } from './memoryLayout.ts'

/** Marks the hex pair and the ASCII character of a byte with its index in the cells. */
export const BYTE_INDEX_ATTRIBUTE = 'data-byte-index'

interface MemoryRowProps {
  row: MemoryRowLayout
  gridId: string
  /** The column of the selected byte when this row holds it. */
  selectedColumn?: number
  editedColumn?: number
  /** Covers the hex pair in `editedColumn`. */
  editor?: ReactNode
}

export function byteId(gridId: string, index: number): string {
  return `${gridId}-${index}`
}

/**
 * One line of memory. It is memoized and has no handlers of its own, so that a new selection renders
 * two rows only and a write renders its own. The grid styles the plain elements, because a styled component for each byte is slow.
 */
export const MemoryRow = memo(function MemoryRow({
  row: { address, firstIndex, cells },
  gridId,
  selectedColumn,
  editedColumn,
  editor,
}: MemoryRowProps) {
  return (
    <div role="row" className="row">
      <span role="rowheader" className={selectedColumn === undefined ? 'address' : 'address selected'}>
        {formatAddress(address)}
      </span>
      {cells.map((cell, column) => {
        const index = firstIndex + column
        const className = `hex${column % BYTES_PER_GROUP === 0 ? ' group' : ''} ${cellTone(cell)}`
        if (cell === undefined) return <span key={index} role="gridcell" className={className} />
        return (
          <span
            key={index}
            id={byteId(gridId, index)}
            role="gridcell"
            className={className}
            aria-selected={column === selectedColumn}
            aria-label={cellLabel(cell)}
            {...{ [BYTE_INDEX_ATTRIBUTE]: index }}
          >
            {cell ? formatHexByte(cell.value) : '??'}
            {column === editedColumn && editor}
          </span>
        )
      })}
      <span role="gridcell" className="ascii">
        {cells.map((cell, column) => {
          const index = firstIndex + column
          if (cell === undefined) return <span key={index}> </span>
          const selected = column === selectedColumn ? ' selected' : ''
          return (
            <span
              key={index}
              className={cellTone(cell) + selected}
              {...{ [BYTE_INDEX_ATTRIBUTE]: index }}
            >
              {asciiCharacter(cell)}
            </span>
          )
        })}
      </span>
    </div>
  )
}, sameProps)

function sameProps({ row, ...props }: MemoryRowProps, { row: nextRow, ...next }: MemoryRowProps) {
  return (
    sameRowContent(row, nextRow) &&
    props.gridId === next.gridId &&
    props.selectedColumn === next.selectedColumn &&
    props.editedColumn === next.editedColumn &&
    props.editor === next.editor
  )
}

function cellTone(cell: MemoryCell | undefined): string {
  if (cell === undefined) return ''
  if (cell === null) return 'unmapped'
  if (cell.previous !== undefined) return 'changed'
  return cell.value === 0 ? 'zero' : ''
}

function cellLabel(cell: MemoryCell): string | undefined {
  if (cell === null) return 'not mapped'
  if (cell.previous === undefined) return undefined
  return `${formatHexByte(cell.value)}, was ${formatHexByte(cell.previous)}`
}

function asciiCharacter(cell: MemoryCell): string {
  if (cell === null) return '?'
  return isPrintable(cell.value) ? String.fromCharCode(cell.value) : '.'
}
