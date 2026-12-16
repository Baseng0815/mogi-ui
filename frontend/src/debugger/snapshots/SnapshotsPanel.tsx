import Box from '@mui/material/Box'
import { useCallback, useRef, useState } from 'react'
import type { Snapshot, SnapshotPosition, UnsavedState } from '../model.ts'
import { DATA_ROW_HEIGHT_PX } from '../shared/DenseRow.tsx'
import { EmptyState } from '../shared/EmptyState.tsx'
import type { MenuPosition } from '../shared/rowEvents.ts'
import { visuallyHidden } from '../shared/styles.ts'
import { useRowNavigation } from '../shared/useRowNavigation.ts'
import { useStableCallbacks } from '../shared/useStableCallbacks.ts'
import { layoutBranches } from './branchLayout.ts'
import { BranchLines } from './BranchLines.tsx'
import { SnapshotContextMenu } from './SnapshotContextMenu.tsx'
import { COLUMN, SnapshotRow, type SnapshotRowActions, WIDE_COLUMNS } from './SnapshotRow.tsx'
import { type LiveState, type SnapshotRowData, snapshotRows } from './snapshotRows.ts'
import { useMinWidth } from './useMinWidth.ts'

const WIDE_PANEL_MIN_WIDTH_PX = 500
const HEADING_HEIGHT_PX = 26
const EMPTY_KEY = 'empty'

interface SnapshotsPanelProps extends SnapshotRowActions {
  /** Oldest first, as the session creates them. */
  snapshots: readonly Snapshot[]
  unsaved?: UnsavedState
  /** Describes the **Now** row, which appears once `position.moved` is set. */
  live: LiveState
  position: SnapshotPosition
  selectedId?: string
  renamingId?: string
  takeDisabledReason?: string
  restoreDisabledReason?: string
  onRevealLocation: (id: string) => void
}

/** The snapshots of the session, newest first, with lines to their parents. */
export function SnapshotsPanel({
  snapshots,
  unsaved,
  live,
  position,
  selectedId,
  renamingId,
  takeDisabledReason,
  restoreDisabledReason,
  onRevealLocation,
  ...callbacks
}: SnapshotsPanelProps) {
  const actions: SnapshotRowActions = useStableCallbacks(callbacks)
  const panelRef = useRef<HTMLDivElement>(null)
  const wide = useMinWidth(panelRef, WIDE_PANEL_MIN_WIDTH_PX)
  const [menu, setMenu] = useState<{ id: string; position: MenuPosition }>()

  const openMenu = useCallback(
    (id: string, position: MenuPosition) => setMenu({ id, position }),
    [],
  )

  const oldestFirst = snapshotRows(snapshots, unsaved, live, position)
  const layout = layoutBranches(oldestFirst, DATA_ROW_HEIGHT_PX)
  const rows = oldestFirst.toReversed()
  const ids = rows.map(({ id }) => id)
  const empty = rows.length === 0
  // The text of an empty list takes the focus of the last deleted row, so that the focus stays in the
  // panel.
  const { listProps, rowProps } = useRowNavigation(
    empty ? [EMPTY_KEY] : ids,
    ids.indexOf(selectedId ?? ''),
  )

  const menuTargetIsLive = rows.some(({ id, live: here }) => here && id === menu?.id)

  return (
    <Box
      ref={panelRef}
      sx={{
        height: '100%',
        overflow: 'auto',
        scrollPaddingTop: wide ? HEADING_HEIGHT_PX : 0,
      }}
    >
      {empty ? (
        <div {...listProps}>
          <EmptyState {...rowProps(0)} tabIndex={-1}>
            Take a snapshot to return to this state later.
          </EmptyState>
        </div>
      ) : (
        <Box {...listProps} role="grid" aria-label="Snapshots" aria-colcount={COLUMN.actions}>
          <Headings wide={wide} linesWidth={layout.width} />
          <Box role="rowgroup" sx={{ position: 'relative', mt: wide ? 0 : 0.5, mb: 0.5 }}>
            {rows.map((row, index) => (
              <SnapshotRow
                key={row.id}
                {...rowProps(index)}
                row={row}
                parentId={parentIdOf(row, snapshots)}
                selected={row.id === selectedId}
                renaming={row.id === renamingId}
                wide={wide}
                linesWidth={layout.width}
                takeDisabledReason={takeDisabledReason}
                restoreDisabledReason={restoreDisabledReason}
                actions={actions}
                onOpenMenu={openMenu}
              />
            ))}
            <BranchLines layout={layout} rows={rows} height={rows.length * DATA_ROW_HEIGHT_PX} />
          </Box>
        </Box>
      )}
      {menu && (
        <SnapshotContextMenu
          {...menu}
          restoreDisabledReason={
            menuTargetIsLive ? `You are already at ${menu.id}.` : restoreDisabledReason
          }
          onRestore={actions.onRestore}
          onRename={actions.onStartRename}
          onRevealLocation={onRevealLocation}
          onDelete={actions.onDelete}
          onClose={() => setMenu(undefined)}
        />
      )}
    </Box>
  )
}

/** Returns `undefined` when the list does not hold the parent. */
function parentIdOf({ parentId }: SnapshotRowData, snapshots: readonly Snapshot[]) {
  return snapshots.find(({ id }) => id === parentId)?.id
}

const HEADINGS: readonly { column: number; text: string; hidden?: boolean }[] = [
  { column: COLUMN.id, text: 'ID', hidden: true },
  { column: COLUMN.name, text: 'Name' },
  { column: COLUMN.cause, text: 'Since parent' },
  { column: COLUMN.stop, text: 'Stopped at' },
  { column: COLUMN.actions, text: 'Actions', hidden: true },
]

/** The column headings. A narrow panel has no room for them, so only assistive technology reads them. */
function Headings({ wide, linesWidth }: { wide: boolean; linesWidth: number }) {
  const headings = wide ? HEADINGS : HEADINGS.filter(({ column }) => column !== COLUMN.stop)

  return (
    <Box
      role="row"
      sx={
        wide
          ? {
              position: 'sticky',
              top: 0,
              zIndex: 1,
              display: 'grid',
              gridTemplateColumns: WIDE_COLUMNS,
              alignItems: 'center',
              gap: 1,
              height: HEADING_HEIGHT_PX,
              pl: `${linesWidth}px`,
              pr: 1,
              fontSize: 12,
              whiteSpace: 'nowrap',
              color: 'text.faint',
              '& > *': { overflow: 'hidden', textOverflow: 'ellipsis' },
              bgcolor: 'background.paper',
            }
          : visuallyHidden
      }
    >
      {headings.map(({ column, text, hidden }) => (
        <span key={column} role="columnheader" aria-colindex={column}>
          {hidden ? <span style={visuallyHidden}>{text}</span> : text}
        </span>
      ))}
    </Box>
  )
}
