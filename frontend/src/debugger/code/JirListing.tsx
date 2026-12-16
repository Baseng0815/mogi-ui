import Box from '@mui/material/Box'
import { useMemo } from 'react'
import { formatAddress } from '../format.ts'
import type { Breakpoint, GuestAddress, Instruction, UnattributedOperations } from '../model.ts'
import { ColumnNames } from '../shared/ColumnNames.tsx'
import { panelBody } from '../shared/styles.ts'
import { useRowNavigation } from '../shared/useRowNavigation.ts'
import { useStableCallbacks } from '../shared/useStableCallbacks.ts'
import type { StopTone } from '../stop.ts'
import { breakpointsByAddress, columnLengths } from './assemblyRows.ts'
import { addressWidth, GUTTER_WIDTH_PX, LISTING_PADDING_PX } from './codeMetrics.ts'
import type { InstructionActions } from './instructionActions.ts'
import { BlockRow, InstructionRow, type JirMode } from './JirRow.tsx'
import { type JirRow, jirRows } from './jirRows.ts'
import { NoCode } from './NoCode.tsx'
import { SymbolRow } from './SymbolRow.tsx'
import { useRevealRow } from './useRevealRow.ts'

const COLUMN_NAMES = ['Breakpoint', 'Address', 'Mnemonic', 'Operands', 'JIR operations']

const ASSEMBLY_COLUMNS: Record<JirMode, string> = {
  split: '72px 262px',
  jir: '64px 224px',
}

type NavigableRow = Exclude<JirRow, { kind: 'symbol' }>

interface JirListingProps extends InstructionActions {
  mode: JirMode
  instructions: readonly Instruction[]
  /** In address order, like `instructions`. */
  unattributed: readonly UnattributedOperations[]
  programCounter: GuestAddress
  tone: StopTone
  breakpoints: readonly Breakpoint[]
  selectedAddress?: GuestAddress
  /** The address to scroll to. Without it, the listing follows the program counter. */
  revealAddress?: GuestAddress
  /** Change it to scroll to the same address again, such as for **Follow PC**. */
  revealRequest?: number
  /** Why there are no instructions, such as `Reading the code…`. */
  emptyReason?: string
}

/** Shows each guest instruction beside the JIR operations that it translates to. */
export function JirListing({ emptyReason, ...grid }: JirListingProps) {
  const { instructions, unattributed, programCounter, revealAddress = programCounter } = grid

  if (instructions.length === 0 && unattributed.length === 0) {
    return <NoCode address={revealAddress} reason={emptyReason} />
  }
  return <JirGrid {...grid} />
}

function JirGrid({
  mode,
  instructions,
  unattributed,
  programCounter,
  tone,
  breakpoints,
  selectedAddress,
  revealAddress = programCounter,
  revealRequest = 0,
  ...callbacks
}: Omit<JirListingProps, 'emptyReason'>) {
  const actions: InstructionActions = useStableCallbacks(callbacks)
  const { rows, navigableRows, rowKeys } = useMemo(() => {
    const all = jirRows(instructions, unattributed)
    const navigable = all.filter((row) => row.kind !== 'symbol')
    return { rows: all, navigableRows: navigable, rowKeys: navigable.map(rowKey) }
  }, [instructions, unattributed])
  const breakpointByAddress = useMemo(() => breakpointsByAddress(breakpoints), [breakpoints])

  const selectedIndex = indexOfAddress(navigableRows, selectedAddress)
  const initialIndex =
    selectedIndex >= 0 ? selectedIndex : indexOfAddress(navigableRows, programCounter)
  const { listProps, rowProps } = useRowNavigation(rowKeys, initialIndex)

  // A change of mode changes the row heights and so moves the address away.
  useRevealRow(listProps.ref, formatAddress(revealAddress), `${mode} ${revealRequest}`)

  let rowIndex = -1
  return (
    <Box
      role="grid"
      aria-label={mode === 'split' ? 'Assembly and JIR' : 'JIR'}
      {...listProps}
      sx={{ ...panelBody, py: `${LISTING_PADDING_PX}px`, typography: 'mono' }}
    >
      <ColumnNames names={COLUMN_NAMES} />
      <Box
        role="rowgroup"
        sx={{
          '--columns': gridColumns(mode, instructions),
          width: 'max-content',
          minWidth: '100%',
        }}
      >
        {rows.map((row) => {
          if (row.kind === 'symbol') {
            return <SymbolRow key={`symbol ${rowIndex}`} symbol={row.symbol} />
          }
          rowIndex += 1
          if (row.kind === 'block') {
            return (
              <BlockRow
                key={rowKey(row)}
                {...rowProps(rowIndex)}
                block={row.block}
                mode={mode}
                onShowJir={actions.onShowJir}
              />
            )
          }
          const { address } = row.instruction.location
          return (
            <InstructionRow
              key={rowKey(row)}
              {...rowProps(rowIndex)}
              {...actions}
              instruction={row.instruction}
              mode={mode}
              breakpoint={breakpointByAddress.get(address)}
              currentTone={address === programCounter ? tone : undefined}
              selected={address === selectedAddress}
            />
          )
        })}
      </Box>
    </Box>
  )
}

function rowKey(row: NavigableRow): string {
  return row.kind === 'block'
    ? `block ${row.block.blockAddress}`
    : formatAddress(row.instruction.location.address)
}

function indexOfAddress(rows: readonly NavigableRow[], address: GuestAddress | undefined): number {
  return rows.findIndex(
    (row) => row.kind === 'instruction' && row.instruction.location.address === address,
  )
}

function gridColumns(mode: JirMode, instructions: readonly Instruction[]): string {
  const address = addressWidth(columnLengths(instructions).address)
  return `${GUTTER_WIDTH_PX}px ${address} ${ASSEMBLY_COLUMNS[mode]} minmax(max-content, 1fr)`
}
