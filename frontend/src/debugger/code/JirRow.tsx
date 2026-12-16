import Box from '@mui/material/Box'
import { memo, type ReactNode } from 'react'
import { formatAddress } from '../format.ts'
import type { Breakpoint, Instruction, UnattributedOperations } from '../model.ts'
import { truncating } from '../shared/cutTexts.ts'
import { cutText, focusRing } from '../shared/styles.ts'
import { useRowDetails } from '../shared/useRowDetails.tsx'
import type { RowNavigationProps } from '../shared/useRowNavigation.ts'
import { STOP_TONE_COLOR, STOP_TONE_ROW_COLOR, type StopTone } from '../stop.ts'
import { CODE_ROW_HEIGHT_PX, POSITION_BAR_WIDTH_PX, SHORT_OPERATION_LIMIT } from './codeMetrics.ts'
import { InstructionGutter } from './InstructionGutter.tsx'
import { handleInstructionKey, type InstructionActions } from './instructionActions.ts'
import { JirOperations } from './JirOperations.tsx'
import { OperandText } from './OperandText.tsx'
import { TranslationText } from './TranslationText.tsx'

const OPERATION_LINE_HEIGHT_PX = 18

/** The JIR view is the only place that shows every operation. */
export type JirMode = 'split' | 'jir'

const OPERATION_LIMIT: Record<JirMode, number> = { split: SHORT_OPERATION_LIMIT, jir: Infinity }

interface InstructionRowProps extends RowNavigationProps, InstructionActions {
  mode: JirMode
  instruction: Instruction
  breakpoint?: Breakpoint
  /** Present on the next instruction to run. */
  currentTone?: StopTone
  selected: boolean
}

export const InstructionRow = memo(function InstructionRow({
  instruction,
  mode,
  breakpoint,
  currentTone,
  selected,
  onSelect,
  onToggleBreakpoint,
  onFollow,
  onShowJir,
  ...navigation
}: InstructionRowProps) {
  const { location, mnemonic, operands, translation } = instruction
  const { address } = location
  const toneColor = currentTone && STOP_TONE_COLOR[currentTone]
  const { rowProps, tooltip } = useRowDetails()

  const toggleSelection = () => onSelect(selected ? undefined : address)

  return (
    <>
      <Box
        {...navigation}
        {...rowProps}
        role="row"
        aria-selected={selected}
        aria-current={currentTone ? 'location' : undefined}
        onClick={toggleSelection}
        onKeyDown={(event) =>
          handleInstructionKey(event, {
            onToggleSelection: toggleSelection,
            onToggleBreakpoint: () => onToggleBreakpoint(address),
          })
        }
        sx={[
          rowStyles,
          { '&:hover': { bgcolor: 'background.raised' } },
          selected && firstLineTint('row.selected'),
          currentTone !== undefined && {
            borderLeftColor: toneColor,
            ...firstLineTint(STOP_TONE_ROW_COLOR[currentTone]),
          },
        ]}
      >
        <Box role="gridcell" sx={{ display: 'flex', height: CODE_ROW_HEIGHT_PX }}>
          <InstructionGutter
            address={address}
            breakpoint={breakpoint}
            currentTone={currentTone}
            onToggleBreakpoint={onToggleBreakpoint}
          />
        </Box>
        {/* The key is on one line, because a row can be taller than the panel. */}
        <Box
          role="gridcell"
          data-reveal-key={formatAddress(address)}
          sx={{ color: toneColor ?? 'text.secondary' }}
        >
          {formatAddress(address)}
        </Box>
        <Box role="gridcell" {...truncating} sx={{ ...cutText, pr: 1, color: 'syntax.mnemonic' }}>
          {mnemonic}
        </Box>
        <Box role="gridcell" {...truncating} sx={{ ...cutText, pr: 1 }}>
          <OperandText operands={operands} onFollow={onFollow} />
        </Box>
        <OperationsCell selected={selected}>
          <TranslationText
            translation={translation}
            limit={OPERATION_LIMIT[mode]}
            lineHeight={OPERATION_LINE_HEIGHT_PX}
            tabIndex={navigation.tabIndex}
            onShowAll={() => onShowJir(address)}
          />
        </OperationsCell>
      </Box>
      {tooltip}
    </>
  )
})

interface BlockRowProps extends RowNavigationProps, Pick<InstructionActions, 'onShowJir'> {
  mode: JirMode
  block: UnattributedOperations
}

/** Has no instruction actions, because its operations have no known instruction. */
export const BlockRow = memo(function BlockRow({
  block,
  mode,
  onShowJir,
  ...navigation
}: BlockRowProps) {
  return (
    <Box {...navigation} role="row" sx={rowStyles}>
      <div role="gridcell" />
      <Box
        role="gridcell"
        aria-colspan={3}
        title="The lifter cannot assign these operations to one instruction"
        sx={{ ...cutText, pr: 1, gridColumn: 'span 3', color: 'text.faint' }}
      >
        Belongs to block {formatAddress(block.blockAddress)}
      </Box>
      <OperationsCell>
        <JirOperations
          operations={block.operations}
          limit={OPERATION_LIMIT[mode]}
          lineHeight={OPERATION_LINE_HEIGHT_PX}
          tabIndex={navigation.tabIndex}
          onShowAll={() => onShowJir(block.blockAddress)}
        />
      </OperationsCell>
    </Box>
  )
})

interface OperationsCellProps {
  selected?: boolean
  children: ReactNode
}

function OperationsCell({ selected = false, children }: OperationsCellProps) {
  return (
    <Box
      role="gridcell"
      sx={{
        alignSelf: 'stretch',
        py: '2px',
        pl: 1.75,
        pr: 1.5,
        // The bar marks a selected instruction that also has the color of the program counter.
        borderLeft: '1px solid',
        borderColor: selected ? 'primary.main' : 'divider',
        boxShadow: (theme) =>
          selected ? `inset 1px 0 0 ${theme.vars.palette.primary.main}` : undefined,
        lineHeight: `${OPERATION_LINE_HEIGHT_PX}px`,
      }}
    >
      {children}
    </Box>
  )
}

const rowStyles = {
  position: 'relative',
  isolation: 'isolate',
  display: 'grid',
  gridTemplateColumns: 'var(--columns)',
  alignItems: 'start',
  minHeight: CODE_ROW_HEIGHT_PX,
  lineHeight: `${CODE_ROW_HEIGHT_PX}px`,
  whiteSpace: 'pre',
  cursor: 'default',
  borderLeft: `${POSITION_BAR_WIDTH_PX}px solid transparent`,
  '&:focus-visible': focusRing(),
} as const

/** Colors only the line of the instruction, because its operations can take many lines. */
function firstLineTint(color: string) {
  return {
    '&::before': {
      content: '""',
      position: 'absolute',
      zIndex: -1,
      inset: '0 0 auto',
      height: CODE_ROW_HEIGHT_PX,
      bgcolor: color,
    },
  }
}
