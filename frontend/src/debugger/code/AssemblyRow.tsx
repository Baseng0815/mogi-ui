import Box from '@mui/material/Box'
import type { Theme } from '@mui/material/styles'
import { type KeyboardEvent, memo } from 'react'
import { formatHex } from '../bytes.ts'
import { formatAddress, formatLocation } from '../format.ts'
import type {
  Breakpoint,
  CodeLocation,
  GuestAddress,
  Instruction,
  InstructionOutcome,
} from '../model.ts'
import { truncating } from '../shared/cutTexts.ts'
import { DetailRow } from '../shared/DetailRow.tsx'
import { type MenuPosition, openMenuAtPointer, openMenuOnKey } from '../shared/rowEvents.ts'
import { cutText } from '../shared/styles.ts'
import type { RowNavigationProps } from '../shared/useRowNavigation.ts'
import { STOP_TONE_COLOR, STOP_TONE_ROW_COLOR, type StopTone } from '../stop.ts'
import { hasInlineJir } from './assemblyRows.ts'
import { CODE_ROW_HEIGHT_PX, POSITION_BAR_WIDTH_PX } from './codeMetrics.ts'
import { InlineJir } from './InlineJir.tsx'
import { handleInstructionKey, type InstructionActions } from './instructionActions.ts'
import { InstructionGutter } from './InstructionGutter.tsx'
import { OperandText } from './OperandText.tsx'
import { OutcomeText } from './OutcomeText.tsx'

/** CSS variables that the listing sets once for all rows, so that a resize renders no row. */
export const COLUMNS_VARIABLE = '--assembly-columns'
export const JIR_INDENT_VARIABLE = '--assembly-jir-indent'

export interface AssemblyRowActions extends InstructionActions {
  onRunToCursor: (address: GuestAddress) => void
}

interface AssemblyRowProps extends RowNavigationProps, AssemblyRowActions {
  instruction: Instruction
  selected: boolean
  /** Present on the next instruction to run. */
  currentTone?: StopTone
  /** Present only together with `currentTone`. */
  outcome?: InstructionOutcome
  breakpoint?: Breakpoint
  /** The selected snapshot, when its program counter is here. */
  snapshotId?: string
  onOpenMenu: (instruction: Instruction, position: MenuPosition) => void
}

/**
 * One instruction, with its translation below while it is selected.
 * A listing holds hundreds of these, so every prop must keep its identity while its content is the same.
 */
export const AssemblyRow = memo(function AssemblyRow({
  instruction,
  selected,
  currentTone,
  outcome,
  breakpoint,
  snapshotId,
  onSelect,
  onToggleBreakpoint,
  onRunToCursor,
  onFollow,
  onShowJir,
  onOpenMenu,
  ...navigation
}: AssemblyRowProps) {
  const { location, bytes, mnemonic, operands, branchTarget } = instruction
  const { address } = location
  const expanded = selected && hasInlineJir(instruction, outcome)

  const toggleSelection = () => onSelect(selected ? undefined : address)

  const openMenu = (position: MenuPosition) => onOpenMenu(instruction, position)

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (openMenuOnKey(event, openMenu)) return
    handleInstructionKey(event, {
      onToggleSelection: toggleSelection,
      onToggleBreakpoint: () => onToggleBreakpoint(address),
      onRunToCursor: () => onRunToCursor(address),
    })
  }

  return (
    <>
      <DetailRow
        {...navigation}
        data-reveal-key={formatAddress(address)}
        aria-selected={selected}
        aria-current={currentTone !== undefined}
        selected={selected || currentTone !== undefined}
        rowHeight={CODE_ROW_HEIGHT_PX}
        onClick={toggleSelection}
        onKeyDown={handleKeyDown}
        onContextMenu={(event) => openMenuAtPointer(event, openMenu)}
        sx={[
          rowStyles,
          currentTone !== undefined && currentRowStyles(currentTone),
          currentTone !== undefined && selected && !expanded && SELECTION_RING,
        ]}
      >
        <span role="gridcell">
          <InstructionGutter
            address={address}
            breakpoint={breakpoint}
            currentTone={currentTone}
            onToggleBreakpoint={onToggleBreakpoint}
          />
        </span>
        <span role="gridcell" className="address">
          {formatAddress(address)}
        </span>
        <span role="gridcell">
          {snapshotId !== undefined && (
            <span className="snapshot" title={`Snapshot ${snapshotId}`}>
              {snapshotId}
            </span>
          )}
        </span>
        <span role="gridcell" className="bytes" {...truncating}>
          {formatHex(bytes)}
        </span>
        <span role="gridcell" className="mnemonic">
          {mnemonic}
        </span>
        <span role="gridcell" className="clipped" {...truncating}>
          <OperandText operands={operands} onFollow={onFollow} />
        </span>
        <span role="gridcell" className="clipped" {...truncating}>
          {outcome ? (
            <OutcomeText outcome={outcome} />
          ) : (
            branchTarget && <BranchTarget from={address} target={branchTarget} />
          )}
        </span>
      </DetailRow>
      {expanded && (
        <InlineJir
          instruction={instruction}
          indent={`var(${JIR_INDENT_VARIABLE})`}
          tabIndex={navigation.tabIndex}
          onShowJir={onShowJir}
        />
      )}
    </>
  )
})

function BranchTarget({ from, target }: { from: GuestAddress; target: CodeLocation }) {
  return (
    <Box component="span" sx={{ color: 'text.faint' }}>
      {target.address < from ? '↑' : '↓'} {formatLocation(target)}
    </Box>
  )
}

const rowStyles = {
  display: 'grid',
  gridTemplateColumns: `var(${COLUMNS_VARIABLE})`,
  gap: 0,
  px: 0,
  borderLeft: `${POSITION_BAR_WIDTH_PX}px solid transparent`,
  typography: 'mono',
  whiteSpace: 'pre',
  cursor: 'default',
  '& > .address': { color: 'text.secondary' },
  '& > .bytes': { ...cutText, color: 'text.faint', pr: 1 },
  '& > .mnemonic': { color: 'syntax.mnemonic' },
  '& > .clipped': { ...cutText, pr: 1 },
  '& .snapshot': {
    px: '5px',
    py: '1px',
    borderRadius: '4px',
    fontSize: 11,
    color: 'primary.main',
    bgcolor: 'row.selected',
  },
}

/**
 * Marks a selected current row that has no inline JIR below it.
 * The tone owns the fill there, and the fill of a wait equals the fill of a selection.
 */
const SELECTION_RING = {
  boxShadow: ({ vars }: Theme) => `inset 0 0 0 1px ${vars.palette.primary.main}`,
}

function currentRowStyles(tone: StopTone) {
  return {
    bgcolor: STOP_TONE_ROW_COLOR[tone],
    borderLeftColor: STOP_TONE_COLOR[tone],
    '& > .address': { color: STOP_TONE_COLOR[tone] },
  }
}
