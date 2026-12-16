import Box from '@mui/material/Box'
import type { SxProps, Theme } from '@mui/material/styles'
import Tooltip from '@mui/material/Tooltip'
import {
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { formatHexByte } from '../bytes.ts'
import { formatAddress } from '../format.ts'
import type { GuestAddress, MemoryCell } from '../model.ts'
import { formatPrevious } from '../shared/ChangeMark.tsx'
import { EmptyState } from '../shared/EmptyState.tsx'
import { rowActionKey } from '../shared/rowKeys.ts'
import { scrollIntoContainer } from '../shared/scrollIntoContainer.ts'
import { focusRing } from '../shared/styles.ts'
import { useCloseWhenHidden } from '../shared/useCloseWhenHidden.ts'
import { useKeptScroll } from '../shared/useKeptScroll.ts'
import { ByteEditor } from './ByteEditor.tsx'
import {
  BYTES_PER_GROUP,
  COLUMN_GAP_PX,
  indexOfAddress,
  layoutRows,
  nextByteIndex,
  PANEL_PADDING_PX,
  type RowWidthSetting,
  SEPARATOR_WIDTH_PX,
} from './memoryLayout.ts'
import { BYTE_INDEX_ATTRIBUTE, byteId, MemoryRow } from './MemoryRow.tsx'
import { useRowWidth } from './useRowWidth.ts'

const ROW_HEIGHT_PX = 20
const HEADER_PADDING_PX = 4
const HEADER_HEIGHT_PX = ROW_HEIGHT_PX + HEADER_PADDING_PX
const FONT_PROBE = '0'.repeat(32)
const NOT_MAPPED_HINT = 'No memory is mapped at this address'
const NOT_MAPPED_EDIT_REASON = 'This byte is not editable, because no memory is mapped at its address'

interface MemoryPanelProps {
  /** The address of the first cell. It can be inside a row. */
  start: GuestAddress
  cells: readonly MemoryCell[]
  rowWidth: RowWidthSetting
  /** The byte to keep in view. Without it, a new `start` scrolls to the first row. */
  selectedAddress?: GuestAddress
  /** Change it to scroll to the same address again. */
  revealRequest?: number
  editDisabledReason?: string
  onSelect: (address: GuestAddress) => void
  onEditByte: (address: GuestAddress, value: number) => void
}

interface Edit {
  address: GuestAddress
  firstDigit?: string
}

interface Hint {
  address: GuestAddress
  /** The user tried to edit the byte. */
  editRefused: boolean
}

export function MemoryPanel(props: MemoryPanelProps) {
  return (
    <Box sx={{ height: '100%', bgcolor: 'background.paper' }}>
      {props.cells.length === 0 ? (
        <EmptyState>Select the address in the tab bar to show memory.</EmptyState>
      ) : (
        <MemoryGrid {...props} />
      )}
    </Box>
  )
}

function MemoryGrid({
  start,
  cells,
  rowWidth: rowWidthSetting,
  selectedAddress,
  revealRequest,
  editDisabledReason,
  onSelect,
  onEditByte,
}: MemoryPanelProps) {
  const gridId = useId()
  const grid = useRef<HTMLDivElement>(null)
  const probe = useRef<HTMLSpanElement>(null)
  const [edit, setEdit] = useState<Edit>()
  const [hint, setHint] = useState<Hint>()

  const count = cells.length
  const addressLength = formatAddress(start + BigInt(count - 1)).length
  const rowWidth = useRowWidth(rowWidthSetting, grid, probe, FONT_PROBE.length, addressLength)
  const rows = useMemo(() => layoutRows(start, cells, rowWidth), [start, cells, rowWidth])
  const selectedIndex = indexOfAddress(selectedAddress, start, count)
  const editedIndex = indexOfAddress(edit?.address, start, count)
  const hintIndex = indexOfAddress(hint?.address, start, count)
  const hintText = hint && hintIndex !== undefined ? describe(hintIndex, hint.editRefused) : undefined

  // The program can continue or unmap the byte during an edit. The edit must not return later.
  if (edit && (editedIndex === undefined || refusal(editedIndex) !== undefined)) setEdit(undefined)

  const missedReveal = useRef(false)
  const reveal = () => {
    if (!grid.current) return
    missedReveal.current = grid.current.clientHeight === 0
    if (missedReveal.current) return
    restoreScroll()
    if (selectedIndex === undefined) grid.current.scrollTop = 0
    else revealByte(grid.current, selectedIndex)
  }
  // A tab that comes back keeps the place that the user scrolled to.
  const restoreScroll = useKeptScroll(grid, () => {
    if (missedReveal.current) reveal()
  })
  useLayoutEffect(() => {
    if (selectedIndex === undefined) reveal()
  }, [start, revealRequest])
  // This also keeps the selected byte visible when the row width changes.
  useLayoutEffect(() => {
    if (selectedIndex !== undefined) reveal()
  }, [start, selectedIndex, rowWidth, revealRequest])
  useCloseWhenHidden(hint !== undefined, () => grid.current, () => setHint(undefined))

  function refusal(index: number): string | undefined {
    return cells[index] === null ? NOT_MAPPED_EDIT_REASON : editDisabledReason
  }

  function describe(index: number, editRefused: boolean): string | undefined {
    if (editRefused) return refusal(index)
    const cell = cells[index]
    if (cell === null) return NOT_MAPPED_HINT
    return cell.previous === undefined ? undefined : formatPrevious(formatHexByte(cell.previous))
  }

  function showHint(index: number, editRefused = false) {
    setHint({ address: start + BigInt(index), editRefused })
  }

  function startEdit(index: number, firstDigit?: string) {
    if (refusal(index) === undefined) {
      setHint(undefined)
      setEdit({ address: start + BigInt(index), firstDigit })
    } else {
      showHint(index, true)
    }
  }

  function closeEdit(returnFocus: boolean) {
    setEdit(undefined)
    if (returnFocus) grid.current?.focus({ preventScroll: true })
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.altKey || event.metaKey) return
    const target = nextByteIndex(event.key, event.ctrlKey, selectedIndex ?? 0, gridExtent())
    if (target !== undefined) {
      // Without a selection, the first movement selects the first byte.
      const next = selectedIndex === undefined ? 0 : target
      event.preventDefault()
      if (next !== selectedIndex) onSelect(start + BigInt(next))
      showHint(next)
    } else if (selectedIndex !== undefined && !event.ctrlKey && !event.repeat) {
      const isDigit = /^[0-9a-f]$/i.test(event.key)
      if (rowActionKey(event) !== 'Enter' && !isDigit) return
      // Without this, the browser also types the digit into the new editor.
      event.preventDefault()
      startEdit(selectedIndex, isDigit ? event.key : undefined)
    }
  }

  function gridExtent() {
    const visibleHeight = (grid.current?.clientHeight ?? 0) - HEADER_HEIGHT_PX
    const pageRows = Math.max(Math.floor(visibleHeight / ROW_HEIGHT_PX), 1)
    return { start, count, rowWidth, pageRows }
  }

  function handleClick(event: MouseEvent) {
    const index = byteIndexOf(event.target)
    if (index !== undefined && index !== selectedIndex) onSelect(start + BigInt(index))
  }

  function handleDoubleClick(event: MouseEvent) {
    const index = byteIndexOf(event.target)
    if (index !== undefined) startEdit(index)
  }

  function handleMouseOver(event: MouseEvent) {
    const index = byteIndexOf(event.target)
    if (index === undefined) {
      setHint(undefined)
    } else if (index !== hintIndex) {
      showHint(index)
    }
  }

  function handleFocus(event: FocusEvent<HTMLElement>) {
    if (event.target !== event.currentTarget || selectedIndex === undefined) return
    if (event.target.matches(':focus-visible')) showHint(selectedIndex)
  }

  const editedCell = editedIndex === undefined ? undefined : cells[editedIndex]
  const editor = edit && editedCell && (
    <ByteEditor
      key={edit.address}
      address={edit.address}
      value={editedCell.value}
      firstDigit={edit.firstDigit}
      onCommit={(value) => {
        if (value !== editedCell.value) onEditByte(edit.address, value)
        closeEdit(true)
      }}
      onCancel={(reason) => closeEdit(reason === 'escape')}
    />
  )

  return (
    // One tooltip serves all bytes. The grid handles its events, because most bytes need no hint.
    <Tooltip
      open={hintText !== undefined && edit === undefined}
      title={hintText ?? ''}
      describeChild
      disableFocusListener
      disableHoverListener
      disableTouchListener
      slotProps={{
        popper: {
          anchorEl: hintIndex === undefined ? undefined : () => findByte(grid.current, hintIndex)!,
        },
        // The text is already gone when the tooltip would fade out.
        transition: { timeout: 0 },
      }}
    >
      <Box
        ref={grid}
        role="grid"
        tabIndex={0}
        aria-label="Memory"
        aria-readonly={editDisabledReason !== undefined}
        aria-activedescendant={
          selectedIndex === undefined ? undefined : byteId(gridId, selectedIndex)
        }
        onKeyDown={handleKeyDown}
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
        onMouseOver={handleMouseOver}
        onMouseLeave={() => setHint(undefined)}
        onFocus={handleFocus}
        onBlur={() => setHint(undefined)}
        sx={{ ...gridStyles, '--address-length': addressLength }}
      >
        <div role="row" className="row offsets">
          <span role="columnheader" aria-label="Address" className="address" />
          {Array.from({ length: rowWidth }, (_, offset) => (
            <span
              key={offset}
              role="columnheader"
              className={offset % BYTES_PER_GROUP === 0 ? 'hex group' : 'hex'}
            >
              {formatHexByte(offset)}
            </span>
          ))}
          <span role="columnheader" aria-label="ASCII" />
          <span ref={probe} aria-hidden className="probe">
            {FONT_PROBE}
          </span>
        </div>
        {rows.map((row) => (
          <MemoryRow
            key={row.firstIndex}
            row={row}
            gridId={gridId}
            selectedColumn={columnIn(row.firstIndex, rowWidth, selectedIndex)}
            editedColumn={columnIn(row.firstIndex, rowWidth, editedIndex)}
            editor={
              columnIn(row.firstIndex, rowWidth, editedIndex) === undefined ? undefined : editor
            }
          />
        ))}
      </Box>
    </Tooltip>
  )
}

function columnIn(firstIndex: number, rowWidth: number, index: number | undefined) {
  const inRow = index !== undefined && index >= firstIndex && index < firstIndex + rowWidth
  return inRow ? index - firstIndex : undefined
}

/** Returns `undefined` outside the bytes and inside the editor, which handles its own pointer events. */
function byteIndexOf(target: EventTarget): number | undefined {
  if (!(target instanceof Element) || target.matches('input')) return undefined
  const index = target.closest(`[${BYTE_INDEX_ATTRIBUTE}]`)?.getAttribute(BYTE_INDEX_ATTRIBUTE)
  return index ? Number(index) : undefined
}

function findByte(grid: HTMLElement | null, index: number) {
  return grid?.querySelector<HTMLElement>(`[${BYTE_INDEX_ATTRIBUTE}="${index}"]`)
}

function revealByte(grid: HTMLElement, index: number) {
  const byte = findByte(grid, index)
  if (!byte) return
  scrollIntoContainer(grid, byte, {
    top: HEADER_HEIGHT_PX,
    left: PANEL_PADDING_PX,
    right: PANEL_PADDING_PX,
  })
}

const gridStyles = {
  height: '100%',
  overflow: 'auto',
  // The choice of the row width must not depend on whether the rows need a scrollbar.
  scrollbarGutter: 'stable',
  typography: 'mono',
  lineHeight: `${ROW_HEIGHT_PX}px`,
  whiteSpace: 'pre',
  cursor: 'default',
  userSelect: 'none',
  outline: 'none',
  '&:focus-visible:not([aria-activedescendant])': focusRing(),
  '& .row': {
    display: 'flex',
    width: 'max-content',
    height: ROW_HEIGHT_PX,
    px: `${PANEL_PADDING_PX}px`,
  },
  '& .offsets': {
    position: 'sticky',
    zIndex: 2,
    top: 0,
    minWidth: '100%',
    height: HEADER_HEIGHT_PX,
    pt: `${HEADER_PADDING_PX}px`,
    bgcolor: 'background.paper',
    color: 'text.faint',
  },
  '& .probe': { position: 'absolute', visibility: 'hidden' },
  '& .address': { width: 'calc(var(--address-length) * 1ch)', color: 'text.secondary' },
  '& .address.selected': { color: 'primary.main' },
  // The margin keeps the outlines of bytes in adjacent rows apart.
  '& .hex, & .ascii > span': { my: '1px', lineHeight: `${ROW_HEIGHT_PX - 2}px` },
  '& .ascii > span': { display: 'inline-block', verticalAlign: 'top' },
  '& .hex': { position: 'relative', width: '2ch', ml: '1ch' },
  '& .hex.group': { ml: `${COLUMN_GAP_PX}px` },
  '& .ascii': {
    ml: `${COLUMN_GAP_PX}px`,
    pl: `${COLUMN_GAP_PX}px`,
    borderLeft: SEPARATOR_WIDTH_PX,
    borderColor: 'divider',
  },
  '& .zero': { color: 'text.faint' },
  '& .changed': { color: 'warning.main' },
  // The line marks a changed byte without relying on its color.
  '& .hex.changed': {
    textDecoration: 'underline dotted',
    textUnderlineOffset: '3px',
  },
  '& .unmapped': { color: 'error.main' },
  '& .hex[aria-selected="true"], & .ascii .selected': {
    borderRadius: '2px',
    bgcolor: 'row.selected',
    outline: '1px solid',
    outlineColor: 'primary.main',
  },
  '&:focus-visible .hex[aria-selected="true"]': { outlineWidth: 2 },
  // The editor has its own border.
  '& .hex[aria-selected="true"]:has(input)': { outline: 'none' },
} satisfies SxProps<Theme>
