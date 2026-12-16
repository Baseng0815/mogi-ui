import EditOutlined from '@mui/icons-material/EditOutlined'
import Box from '@mui/material/Box'
import { memo, useMemo } from 'react'
import { formatExcerpt } from '../bytes.ts'
import { formatByteCount } from '../format.ts'
import type { TranscriptEntry } from '../model.ts'
import { ColumnNames } from '../shared/ColumnNames.tsx'
import { DenseRow } from '../shared/DenseRow.tsx'
import { EmptyState } from '../shared/EmptyState.tsx'
import { TextAction } from '../shared/TextAction.tsx'
import { type RowNavigationProps, useRowNavigation } from '../shared/useRowNavigation.ts'
import { useStableCallbacks } from '../shared/useStableCallbacks.ts'
import { formatOutputLines } from './transcriptText.ts'
import { useFollowEnd } from './useFollowEnd.ts'

const ROW_HEIGHT_PX = 21
const COLUMN_NAMES = ['Direction', 'Data', 'Details']
const INPUT_EXCERPT_BYTES = 256
const RETRY_HINT = 'Return to the state before this input and change the input'
const RETRY_EXPIRED = 'The session no longer keeps the state before this input'

type InputEntry = Extract<TranscriptEntry, { kind: 'input' }>

interface TranscriptRow {
  key: string
  entry: TranscriptEntry
  text: string
}

interface IoTranscriptProps {
  entries: readonly TranscriptEntry[]
  onEditAndRetry: (id: string) => void
}

/** Shows what the program read and wrote on the current branch, one row for each line. */
export function IoTranscript({ entries, ...callbacks }: IoTranscriptProps) {
  const { onEditAndRetry } = useStableCallbacks(callbacks)
  const rows = useMemo(() => entries.flatMap(cachedRowsOf), [entries])
  const { listProps, rowProps } = useRowNavigation(
    rows.map(({ key }) => key),
    rows.length - 1,
  )
  const { containerRef, contentRef, handleScroll, handleWheel } = useFollowEnd(rows)

  return (
    <Box
      ref={containerRef}
      onScroll={handleScroll}
      onWheel={handleWheel}
      sx={{ position: 'relative', height: '100%', overflow: 'auto' }}
    >
      <Box ref={contentRef} sx={{ py: '5px' }}>
        {rows.length === 0 ? (
          <EmptyState>Output and input of the program appear here.</EmptyState>
        ) : (
          <div {...listProps} role="grid" aria-label="Input and output">
            <ColumnNames names={COLUMN_NAMES} />
            {rows.map(({ key, entry, text }, index) => (
              <EntryRow
                key={key}
                {...rowProps(index)}
                entry={entry}
                text={text}
                onEditAndRetry={onEditAndRetry}
              />
            ))}
          </div>
        )}
      </Box>
    </Box>
  )
}

interface EntryRowProps extends RowNavigationProps {
  entry: TranscriptEntry
  text: string
  onEditAndRetry: (id: string) => void
}

/** Fast output adds many rows, so the others must not render again. */
const EntryRow = memo(function EntryRow({
  entry,
  text,
  onEditAndRetry,
  ...navigation
}: EntryRowProps) {
  return (
    <DenseRow
      {...navigation}
      role="row"
      sx={{
        alignItems: 'baseline',
        height: 'auto',
        minHeight: ROW_HEIGHT_PX,
        lineHeight: `${ROW_HEIGHT_PX}px`,
        bgcolor: isFromUser(entry) ? 'background.raised' : undefined,
      }}
    >
      <Box role="gridcell" sx={{ flex: 'none', width: 14 }}>
        <Direction entry={entry} />
      </Box>
      <Box
        role="gridcell"
        sx={{
          flex: 1,
          minWidth: 0,
          typography: 'mono',
          lineHeight: 'inherit',
          whiteSpace: 'pre-wrap',
          overflowWrap: 'anywhere',
          color: isQueued(entry) ? 'text.faint' : 'text.primary',
        }}
      >
        {text}
      </Box>
      <Box
        role="gridcell"
        sx={{
          flex: 'none',
          display: 'flex',
          alignItems: 'baseline',
          gap: 1,
          fontSize: 12,
          color: 'text.faint',
        }}
      >
        {entry.kind === 'output' && entry.stream === 'stderr' && 'stderr'}
        {entry.kind === 'input' && (
          <InputDetails
            input={entry}
            tabIndex={navigation.tabIndex}
            onEditAndRetry={() => onEditAndRetry(entry.id)}
          />
        )}
      </Box>
    </DenseRow>
  )
})

function Direction({ entry }: { entry: TranscriptEntry }) {
  switch (entry.kind) {
    case 'input':
    case 'input-closed':
      return (
        <Box
          component="span"
          role="img"
          aria-label="To the program"
          sx={{ color: isQueued(entry) ? 'text.faint' : 'primary.main' }}
        >
          →
        </Box>
      )
    case 'output':
      return (
        <Box component="span" role="img" aria-label="From the program" sx={{ color: 'text.faint' }}>
          ←
        </Box>
      )
    case 'edit':
      return (
        <EditOutlined
          titleAccess="Edited state"
          sx={{ fontSize: 13, verticalAlign: '-2px', color: 'text.faint' }}
        />
      )
  }
}

interface InputDetailsProps {
  input: InputEntry
  /** Follows the row, so that the list keeps one tab stop. */
  tabIndex: number
  onEditAndRetry: () => void
}

function InputDetails({ input, tabIndex, onEditAndRetry }: InputDetailsProps) {
  return (
    <>
      {input.queued && <span>queued</span>}
      <span>{formatByteCount(input.data.length)}</span>
      <TextAction
        tabIndex={tabIndex}
        hint={RETRY_HINT}
        disabledReason={input.retryable ? undefined : RETRY_EXPIRED}
        onClick={onEditAndRetry}
      >
        Edit and retry
      </TextAction>
    </>
  )
}

/** New output must not format all earlier output again. */
const rowsByEntry = new WeakMap<TranscriptEntry, TranscriptRow[]>()

function cachedRowsOf(entry: TranscriptEntry): TranscriptRow[] {
  const rows = rowsByEntry.get(entry) ?? rowsOf(entry)
  rowsByEntry.set(entry, rows)
  return rows
}

function rowsOf(entry: TranscriptEntry): TranscriptRow[] {
  switch (entry.kind) {
    case 'output':
      return formatOutputLines(entry.data).map((text, line) => ({ key: `${entry.id}:${line}`, entry, text }))
    case 'input':
      return [{ key: entry.id, entry, text: formatExcerpt(entry.data, INPUT_EXCERPT_BYTES) }]
    case 'input-closed':
      return [{ key: entry.id, entry, text: `${entry.channel} closed` }]
    case 'edit':
      return [{ key: entry.id, entry, text: entry.change }]
  }
}

function isFromUser({ kind }: TranscriptEntry): boolean {
  return kind === 'input' || kind === 'input-closed'
}

function isQueued(entry: TranscriptEntry): boolean {
  return entry.kind === 'input' && entry.queued
}
