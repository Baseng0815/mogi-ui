import Box from '@mui/material/Box'
import { memo, useMemo } from 'react'
import { formatAddress, formatSymbol } from '../format.ts'
import type { StopRecord } from '../model.ts'
import { ColumnNames } from '../shared/ColumnNames.tsx'
import { truncating } from '../shared/cutTexts.ts'
import { DetailRow } from '../shared/DetailRow.tsx'
import { EmptyState } from '../shared/EmptyState.tsx'
import { rowActionKey } from '../shared/rowKeys.ts'
import { cutText, panelBody } from '../shared/styles.ts'
import { type RowNavigationProps, useRowNavigation } from '../shared/useRowNavigation.ts'
import { useStableCallbacks } from '../shared/useStableCallbacks.ts'
import { STOP_TONE_COLOR, STOP_TONE_ROW_COLOR, stopDetail, stopLabel, stopTone } from '../stop.ts'
import { newestFirst, snapshotNote } from './stopHistory.ts'

const ROW_HEIGHT_PX = 23
const COLUMN_NAMES = ['Stop', 'Reason', 'Task', 'Location', 'Snapshot']
const COLUMN_WIDTHS = '11ch 12ch 7ch minmax(0, 1fr) 20ch'
/** Below this width the list scrolls sideways, so that the location stays legible. */
const MIN_WIDTH_PX = 500

interface StopHistoryPanelProps {
  records: readonly StopRecord[]
  currentNumber: number
  onReveal: (number: number) => void
}

/** Where the program stopped before, newest first. Selecting a stop only reveals its location. */
export function StopHistoryPanel({ records, currentNumber, ...callbacks }: StopHistoryPanelProps) {
  const { onReveal } = useStableCallbacks(callbacks)
  const rows = useMemo(() => newestFirst(records), [records])
  const currentIndex = rows.findIndex(({ number }) => number === currentNumber)
  const { listProps, rowProps } = useRowNavigation(
    rows.map(({ number }) => number),
    currentIndex,
  )

  if (rows.length === 0) {
    return (
      <EmptyState>
        Each stop of the program appears here. Selecting a row shows its location in Code and never
        changes the program.
      </EmptyState>
    )
  }

  return (
    <Box sx={panelBody}>
      <Box
        role="grid"
        aria-label="Stop history"
        {...listProps}
        sx={{ typography: 'mono', minWidth: MIN_WIDTH_PX }}
      >
        <ColumnNames names={COLUMN_NAMES} />
        {rows.map((record, index) => (
          <StopRow
            key={record.number}
            {...rowProps(index)}
            record={record}
            current={index === currentIndex}
            onReveal={onReveal}
          />
        ))}
      </Box>
    </Box>
  )
}

interface StopRowProps extends RowNavigationProps {
  record: StopRecord
  current: boolean
  onReveal: (number: number) => void
}

/** Each step adds a row, so the others must not render again. */
const StopRow = memo(function StopRow({ record, current, onReveal, ...navigation }: StopRowProps) {
  const { reason, location } = record.stop
  const tone = stopTone(reason)
  const symbol = formatSymbol(location)
  const detail = stopDetail(reason)

  return (
    <DetailRow
      {...navigation}
      rowHeight={ROW_HEIGHT_PX}
      details={detail ? [`${stopLabel(reason)}: ${detail}`] : undefined}
      aria-current={current || undefined}
      onClick={() => onReveal(record.number)}
      onKeyDown={(event) => {
        if (rowActionKey(event) !== 'Enter') return
        event.preventDefault()
        onReveal(record.number)
      }}
      sx={{
        display: 'grid',
        gridTemplateColumns: COLUMN_WIDTHS,
        cursor: 'pointer',
        ...(current && {
          bgcolor: STOP_TONE_ROW_COLOR[tone],
          '&:hover': { bgcolor: STOP_TONE_ROW_COLOR[tone] },
        }),
      }}
    >
      <Box role="gridcell" sx={{ color: current ? STOP_TONE_COLOR[tone] : 'text.secondary' }}>
        {record.number}
        {current && ' current'}
      </Box>
      <Box
        role="gridcell"
        {...truncating}
        sx={{ ...cutText, color: tone === 'fault' ? STOP_TONE_COLOR.fault : 'text.primary' }}
      >
        {stopLabel(reason)}
      </Box>
      <Box role="gridcell" sx={{ color: 'text.secondary' }}>
        task {record.taskId}
      </Box>
      <Box role="gridcell" {...truncating} sx={cutText}>
        {formatAddress(location.address)}
        {symbol && (
          <Box component="span" sx={{ color: 'text.secondary' }}>
            {` ${symbol}`}
          </Box>
        )}
      </Box>
      <Box role="gridcell" {...truncating} sx={{ ...cutText, color: 'text.secondary' }}>
        {snapshotNote(record)}
      </Box>
    </DetailRow>
  )
})
