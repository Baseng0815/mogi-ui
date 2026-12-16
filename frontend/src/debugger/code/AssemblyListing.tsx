import Box from '@mui/material/Box'
import { Fragment, useCallback, useMemo, useRef, useState } from 'react'
import { formatAddress } from '../format.ts'
import type {
  Breakpoint,
  GuestAddress,
  Instruction,
  InstructionOutcome,
} from '../model.ts'
import { ColumnNames } from '../shared/ColumnNames.tsx'
import type { MenuPosition } from '../shared/rowEvents.ts'
import { useRowNavigation } from '../shared/useRowNavigation.ts'
import { useStableCallbacks } from '../shared/useStableCallbacks.ts'
import type { StopTone } from '../stop.ts'
import {
  AssemblyRow,
  type AssemblyRowActions,
  COLUMNS_VARIABLE,
  JIR_INDENT_VARIABLE,
} from './AssemblyRow.tsx'
import { breakpointsByAddress, columnLengths, symbolHeadingAt } from './assemblyRows.ts'
import { addressWidth, GUTTER_WIDTH_PX, LISTING_PADDING_PX } from './codeMetrics.ts'
import { InstructionMenu } from './InstructionMenu.tsx'
import { NoCode } from './NoCode.tsx'
import { SymbolRow } from './SymbolRow.tsx'
import { useRevealRow } from './useRevealRow.ts'

const SNAPSHOT_WIDTH_PX = 40
const BYTES_WIDTH_PX = 150
const MNEMONIC_MIN_WIDTH_PX = 72
/** Below this width the annotation no longer fits beside the encoded bytes. */
const BYTES_MIN_LISTING_WIDTH_PX = 840

const COLUMN_NAMES = [
  'Breakpoint',
  'Address',
  'Snapshot',
  'Bytes',
  'Mnemonic',
  'Operands',
  'Effect',
]
const COLUMN_CLASS_NAMES = { Bytes: 'bytes' }

interface AssemblyListingProps extends AssemblyRowActions {
  instructions: readonly Instruction[]
  programCounter: GuestAddress
  tone: StopTone
  /** What the instruction at the program counter is about to do. */
  outcome?: InstructionOutcome
  breakpoints: readonly Breakpoint[]
  selectedAddress?: GuestAddress
  /** The selected snapshot and its saved program counter. */
  snapshotMarker?: { id: string; address: GuestAddress }
  showBytes: boolean
  /** The address to scroll to. Without it, the listing follows the program counter. */
  revealAddress?: GuestAddress
  /** Change it to scroll to the same address again, such as for **Follow PC**. */
  revealRequest?: number
  /** Why there are no instructions, such as `Reading the code…`. */
  emptyReason?: string
}

export function AssemblyListing({ emptyReason, ...grid }: AssemblyListingProps) {
  const { instructions, programCounter, revealAddress = programCounter } = grid

  if (instructions.length === 0) return <NoCode address={revealAddress} reason={emptyReason} />
  return <InstructionGrid {...grid} />
}

function InstructionGrid({
  instructions,
  programCounter,
  tone,
  outcome,
  breakpoints,
  selectedAddress,
  snapshotMarker,
  showBytes,
  revealAddress = programCounter,
  revealRequest,
  ...callbacks
}: Omit<AssemblyListingProps, 'emptyReason'>) {
  const scroller = useRef<HTMLDivElement>(null)
  const [menu, setMenu] = useState<{ instruction: Instruction; position: MenuPosition }>()

  const actions: AssemblyRowActions = useStableCallbacks(callbacks)
  const openMenu = useCallback(
    (instruction: Instruction, position: MenuPosition) => setMenu({ instruction, position }),
    [],
  )

  const breakpointAt = useMemo(() => breakpointsByAddress(breakpoints), [breakpoints])
  const columns = useMemo(() => columnStyles(instructions), [instructions])
  const addresses = useMemo(() => instructions.map(({ location }) => location.address), [instructions])
  const indexOf = (address: GuestAddress | undefined) =>
    instructions.findIndex(({ location }) => location.address === address)

  const selectedIndex = indexOf(selectedAddress)
  const { listProps, rowProps } = useRowNavigation(
    addresses,
    selectedIndex >= 0 ? selectedIndex : indexOf(programCounter),
  )
  useRevealRow(scroller, formatAddress(revealAddress), revealRequest)

  return (
    <>
      <Box
        ref={scroller}
        sx={{ height: '100%', overflow: 'auto', containerType: 'inline-size' }}
      >
        <Box
          {...listProps}
          role="grid"
          aria-label="Assembly"
          sx={[
            { position: 'relative', minWidth: 'min-content', py: `${LISTING_PADDING_PX}px` },
            showBytes ? columns.withBytes : columns.withoutBytes,
            showBytes && {
              [`@container (max-width: ${BYTES_MIN_LISTING_WIDTH_PX}px)`]: columns.withoutBytes,
            },
          ]}
        >
          <ColumnNames names={COLUMN_NAMES} classNames={COLUMN_CLASS_NAMES} />
          {instructions.map((instruction, index) => {
            const { address } = instruction.location
            const current = address === programCounter
            const symbol = symbolHeadingAt(instructions, index)
            return (
              <Fragment key={formatAddress(address)}>
                {symbol && <SymbolRow symbol={symbol} />}
                <AssemblyRow
                  {...rowProps(index)}
                  {...actions}
                  instruction={instruction}
                  selected={index === selectedIndex}
                  currentTone={current ? tone : undefined}
                  outcome={current ? outcome : undefined}
                  breakpoint={breakpointAt.get(address)}
                  snapshotId={snapshotMarker?.address === address ? snapshotMarker.id : undefined}
                  onOpenMenu={openMenu}
                />
              </Fragment>
            )
          })}
        </Box>
      </Box>
      {menu && (
        <InstructionMenu
          {...menu}
          onToggleBreakpoint={actions.onToggleBreakpoint}
          onRunToCursor={actions.onRunToCursor}
          onFollow={actions.onFollow}
          onClose={() => setMenu(undefined)}
        />
      )}
    </>
  )
}

/** Long vector mnemonics widen their column, for all rows alike. */
function columnStyles(instructions: readonly Instruction[]) {
  const lengths = columnLengths(instructions)
  const address = addressWidth(lengths.address)
  const mnemonic = `max(${MNEMONIC_MIN_WIDTH_PX}px, ${lengths.mnemonic + 1}ch)`

  const variables = (bytesWidth: number) => ({
    [COLUMNS_VARIABLE]: [
      `${GUTTER_WIDTH_PX}px`,
      address,
      `${SNAPSHOT_WIDTH_PX}px`,
      bytesWidth > 0 ? `${bytesWidth}px` : '',
      mnemonic,
      'minmax(150px, 262px)',
      'minmax(0, 1fr)',
    ].join(' '),
    [JIR_INDENT_VARIABLE]: `(${address} + ${SNAPSHOT_WIDTH_PX + bytesWidth}px)`,
  })

  return {
    withBytes: variables(BYTES_WIDTH_PX),
    withoutBytes: { ...variables(0), '& .bytes': { display: 'none' } },
  }
}
