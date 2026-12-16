import Box from '@mui/material/Box'
import { formatAddress, formatSymbol } from '../format.ts'
import type { StackFrame } from '../model.ts'
import { ColumnNames } from '../shared/ColumnNames.tsx'
import { DetailRow } from '../shared/DetailRow.tsx'
import { EmptyState } from '../shared/EmptyState.tsx'
import { rowActionKey } from '../shared/rowKeys.ts'
import { cutText, panelBody } from '../shared/styles.ts'
import { TextAction } from '../shared/TextAction.tsx'
import { type RowNavigationProps, useRowNavigation } from '../shared/useRowNavigation.ts'
import { STOP_TONE_COLOR, type StopTone } from '../stop.ts'

const COLUMN_NAMES = ['Frame', 'Function', 'Address']

interface BacktracePanelProps {
  /** Innermost frame first. */
  frames: readonly StackFrame[]
  /** The `index` of the inspected frame. */
  selectedIndex: number
  tone: StopTone
  /** Why the list ends before the outermost frame. */
  partialReason?: string
  onSelect: (index: number) => void
  onShowStackMemory: () => void
}

export function BacktracePanel({
  frames,
  selectedIndex,
  tone,
  partialReason,
  onSelect,
  onShowStackMemory,
}: BacktracePanelProps) {
  const { listProps, rowProps } = useRowNavigation(
    frames.map(({ index }) => index),
    frames.findIndex((frame) => frame.index === selectedIndex),
  )

  return (
    <Box sx={panelBody}>
      {frames.length > 0 && (
        <div {...listProps} role="grid" aria-label="Backtrace" aria-readonly>
          <ColumnNames names={COLUMN_NAMES} />
          {frames.map((frame, position) => (
            <FrameRow
              key={frame.index}
              {...rowProps(position)}
              frame={frame}
              selected={frame.index === selectedIndex}
              tone={tone}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
      {frames.length === 0 && partialReason === undefined && (
        <EmptyState>The call stack appears here when the program stops.</EmptyState>
      )}
      {partialReason !== undefined && (
        <Box sx={{ px: 1.5, py: 0.5, fontSize: 12, color: 'text.secondary' }}>
          <Box sx={{ overflowWrap: 'anywhere' }}>{partialReason}</Box>
          <TextAction onClick={onShowStackMemory} sx={{ ml: -0.75 }}>
            Show stack memory
          </TextAction>
        </Box>
      )}
    </Box>
  )
}

interface FrameRowProps extends RowNavigationProps {
  frame: StackFrame
  selected: boolean
  tone: StopTone
  onSelect: (index: number) => void
}

function FrameRow({ frame, selected, tone, onSelect, ...navigation }: FrameRowProps) {
  const { index, location } = frame
  // The row leaves out the offset.
  const symbol = formatSymbol(location)

  return (
    <DetailRow
      {...navigation}
      details={symbol === undefined ? undefined : [symbol]}
      aria-selected={selected}
      selected={selected}
      onClick={() => onSelect(index)}
      onKeyDown={(event) => {
        const key = rowActionKey(event)
        if (key !== 'Enter' && key !== ' ') return
        event.preventDefault()
        onSelect(index)
      }}
      sx={{ typography: 'mono', cursor: 'default' }}
    >
      <Box role="gridcell" sx={{ color: selected ? 'primary.main' : 'text.secondary' }}>
        #{index}
      </Box>
      <Box role="gridcell" sx={{ ...cutText, flex: 1 }}>
        {location.symbol}
      </Box>
      <Box role="gridcell" sx={{ color: index === 0 ? STOP_TONE_COLOR[tone] : 'text.secondary' }}>
        {formatAddress(location.address)}
      </Box>
    </DetailRow>
  )
}
