import Box, { type BoxProps } from '@mui/material/Box'
import { type FocusEvent, type KeyboardEvent, type MouseEvent, memo } from 'react'
import { truncating } from '../shared/cutTexts.ts'
import { DATA_ROW_HEIGHT_PX, DenseRow } from '../shared/DenseRow.tsx'
import { InlineEditor } from '../shared/InlineEditor.tsx'
import {
  isFromRow,
  isWithinControl,
  type MenuPosition,
  openMenuAtPointer,
  openMenuOnKey,
} from '../shared/rowEvents.ts'
import { rowActionKey } from '../shared/rowKeys.ts'
import { cutText, visuallyHidden } from '../shared/styles.ts'
import { TextAction } from '../shared/TextAction.tsx'
import { useRowDetails } from '../shared/useRowDetails.tsx'
import type { RowNavigationProps } from '../shared/useRowNavigation.ts'
import { SHORTCUTS } from '../shortcuts.ts'
import { formatCause, formatStop, sameSnapshotRow, type SnapshotRowData } from './snapshotRows.ts'

const SINGLE_CLICK = 1
const ACTION_HEIGHT_PX = 20

/** Positions for `aria-colindex`, because a compact row leaves columns out. */
export const COLUMN = { id: 1, name: 2, cause: 3, stop: 4, actions: 5 } as const
export const WIDE_COLUMNS = '26px minmax(96px, 112fr) minmax(0, 136fr) minmax(0, 178fr) 112px'

export interface SnapshotRowActions {
  onSelect: (id: string) => void
  onTake: () => void
  onRestore: (id: string) => void
  onRestoreUnsaved: () => void
  onKeepUnsaved: () => void
  onStartRename: (id: string) => void
  onRename: (id: string, name: string) => void
  onCancelRename: () => void
  onDelete: (id: string) => void
}

interface SnapshotRowProps extends RowNavigationProps {
  row: SnapshotRowData
  /** Absent when the list does not hold the parent. */
  parentId?: string
  selected: boolean
  renaming: boolean
  /** Shows the cause and the stop in columns of their own. */
  wide: boolean
  /** The space that the branch lines take. */
  linesWidth: number
  takeDisabledReason?: string
  restoreDisabledReason?: string
  /** These functions and `onOpenMenu` keep their identity, so that a step renders only **Now**. */
  actions: SnapshotRowActions
  onOpenMenu: (id: string, position: MenuPosition) => void
}

export const SnapshotRow = memo(function SnapshotRow({
  row,
  parentId,
  selected,
  renaming,
  wide,
  linesWidth,
  takeDisabledReason,
  restoreDisabledReason,
  actions,
  onOpenMenu,
  ...navigation
}: SnapshotRowProps) {
  const { id, name } = row
  const isSnapshot = row.kind === 'snapshot'
  const cause = formatCause(row.cause)
  const stop = formatStop(row.stop)
  // A wide row has a column for each of them.
  const leftOut = [parentId === undefined ? cause : `Since ${parentId}: ${cause}`, stop]
  const { rowProps, tooltip, hide } = useRowDetails({
    details: wide ? undefined : leftOut,
    disabled: renaming,
  })
  const reasons = { takeDisabledReason, restoreDisabledReason }
  const rowAction = renderActions(row, selected, reasons, actions)

  const select = () => {
    if (isSnapshot && !selected) actions.onSelect(id)
  }

  const handleFocus = (event: FocusEvent<HTMLElement>) => {
    rowProps.onFocus(event)
    if (isFromRow(event)) select()
  }

  const openMenu = (position: MenuPosition) => {
    hide()
    onOpenMenu(id, position)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!isSnapshot || renaming || openMenuOnKey(event, openMenu)) return
    const key = rowActionKey(event)
    if (key === SHORTCUTS.edit) {
      actions.onStartRename(id)
    } else if (key === SHORTCUTS.remove) {
      actions.onDelete(id)
    } else if (key === SHORTCUTS.restoreSnapshot && isFromRow(event)) {
      const restorable = selected && !row.live && restoreDisabledReason === undefined
      if (restorable) actions.onRestore(id)
    } else {
      return
    }
    event.preventDefault()
  }

  const handleDoubleClick = (event: MouseEvent) => {
    if (isSnapshot && !isWithinControl(event)) actions.onStartRename(id)
  }

  const handleContextMenu = (event: MouseEvent<HTMLElement>) => {
    if (isSnapshot && !isWithinControl(event)) openMenuAtPointer(event, openMenu)
  }

  return (
    <>
      <DenseRow
        {...navigation}
        {...rowProps}
        role="row"
        aria-selected={isSnapshot ? selected : undefined}
        selected={selected}
        rowHeight={DATA_ROW_HEIGHT_PX}
        onFocus={handleFocus}
        onClick={select}
        onDoubleClick={handleDoubleClick}
        onKeyDown={handleKeyDown}
        onContextMenu={handleContextMenu}
        sx={{
          pl: `${linesWidth}px`,
          pr: 1,
          fontSize: 13,
          cursor: 'default',
          userSelect: 'none',
          ...(wide && { display: 'grid', gridTemplateColumns: WIDE_COLUMNS }),
        }}
      >
        {(isSnapshot || wide) && (
          <Cell
            column={COLUMN.id}
            sx={{
              flex: 'none',
              minWidth: 22,
              overflow: 'visible',
              typography: 'mono',
              color: selected ? 'primary.main' : 'text.secondary',
            }}
          >
            {isSnapshot && id}
          </Cell>
        )}
        <Cell column={COLUMN.name} sx={{ display: 'flex', flex: 1 }}>
          {renaming ? (
            <InlineEditor
              value={name}
              label={`Name of ${id}`}
              required="Enter a name"
              onBlur="commit"
              onCommit={(next) => actions.onRename(id, next)}
              onCancel={actions.onCancelRename}
              sx={{ width: '100%', display: 'flex' }}
            />
          ) : (
            <Box component="span" {...truncating} sx={cutText}>
              {name}
            </Box>
          )}
          <Box component="span" sx={visuallyHidden}>
            {parentId === undefined ? ', no parent' : `, child of ${parentId}`}
          </Box>
        </Cell>
        {(wide || !rowAction) && (
          <Cell
            column={COLUMN.cause}
            {...truncating}
            sx={{
              typography: 'mono',
              whiteSpace: 'pre',
              color: wide ? 'text.secondary' : 'text.faint',
              ...(!wide && { flex: '0 1 auto', maxWidth: '45%' }),
            }}
          >
            {cause}
          </Cell>
        )}
        {wide && (
          <Cell column={COLUMN.stop} {...truncating} sx={{ fontSize: 12, color: 'text.secondary' }}>
            {stop}
          </Cell>
        )}
        {(wide || rowAction) && (
          <Cell
            column={COLUMN.actions}
            onFocus={hide}
            // The second click of a double-click on an action must not open the rename field.
            onDoubleClick={(event) => event.stopPropagation()}
            sx={{
              display: 'flex',
              flex: 'none',
              justifyContent: 'flex-end',
              gap: 0.5,
              overflow: 'visible',
            }}
          >
            {rowAction}
          </Cell>
        )}
      </DenseRow>
      {tooltip}
    </>
  )
}, sameProps)

function sameProps(
  { row, ...props }: SnapshotRowProps,
  { row: nextRow, ...next }: SnapshotRowProps,
) {
  return (
    sameSnapshotRow(row, nextRow) &&
    (Object.keys({ ...props, ...next }) as (keyof typeof next)[]).every(
      (key) => props[key] === next[key],
    )
  )
}

function renderActions(
  row: SnapshotRowData,
  selected: boolean,
  reasons: Pick<SnapshotRowProps, 'takeDisabledReason' | 'restoreDisabledReason'>,
  actions: SnapshotRowActions,
) {
  switch (row.kind) {
    case 'now':
      return (
        <TextAction
          outlined
          shortcut={SHORTCUTS.takeSnapshot}
          disabledReason={reasons.takeDisabledReason}
          onClick={actions.onTake}
          sx={{ height: ACTION_HEIGHT_PX }}
        >
          Take snapshot
        </TextAction>
      )
    case 'unsaved':
      return (
        <>
          <TextAction
            hint="Turn this state into a snapshot"
            aria-label="Keep the state from before the restore"
            onClick={actions.onKeepUnsaved}
          >
            Keep
          </TextAction>
          <TextAction
            aria-label="Restore the state from before the restore"
            disabledReason={reasons.restoreDisabledReason}
            onClick={actions.onRestoreUnsaved}
          >
            Restore
          </TextAction>
        </>
      )
    case 'snapshot':
      if (row.live) {
        return (
          <Box component="span" sx={{ fontSize: 12, color: 'warning.main' }}>
            you are here
          </Box>
        )
      }
      return (
        selected && (
          <TextAction
            outlined
            shortcut={SHORTCUTS.restoreSnapshot}
            aria-label={`Restore ${row.id}`}
            disabledReason={reasons.restoreDisabledReason}
            // The first click of a double-click puts this button under the pointer.
            onClick={({ detail }) => {
              if (detail <= SINGLE_CLICK) actions.onRestore(row.id)
            }}
            sx={{ height: ACTION_HEIGHT_PX }}
          >
            Restore
          </TextAction>
        )
      )
  }
}

function Cell({ column, sx, ...props }: BoxProps & { column: number }) {
  return (
    <Box
      {...props}
      role="gridcell"
      aria-colindex={column}
      sx={[
        cutText,
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    />
  )
}
