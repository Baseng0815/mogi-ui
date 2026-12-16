import CloseRounded from '@mui/icons-material/CloseRounded'
import Box from '@mui/material/Box'
import { type KeyboardEvent, useLayoutEffect, useState } from 'react'
import type { Watch } from '../model.ts'
import { ActionIconButton } from '../shared/ActionIconButton.tsx'
import { ActionMenu, ActionMenuItem } from '../shared/ActionMenu.tsx'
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
import { scrollIntoContainer } from '../shared/scrollIntoContainer.ts'
import { type RowNavigationProps, useRowNavigation } from '../shared/useRowNavigation.ts'
import { SHORTCUTS } from '../shortcuts.ts'
import { ValueGrid } from './ValueGrid.tsx'
import { ValueRow } from './ValueRow.tsx'

const COLUMN_COUNT = 3
const ROW_ICON_SIZE_PX = 15
const ADD_ROW_KEY = 'add'

interface WatchesPanelProps {
  watches: readonly Watch[]
  onAdd: (expression: string) => void
  onEdit: (id: string, expression: string) => void
  onRemove: (id: string) => void
  onOpenInMemory: (id: string) => void
}

/** Expressions with their values at the current stop. The last row adds an expression. */
export function WatchesPanel({
  watches,
  onAdd,
  onEdit,
  onRemove,
  onOpenInMemory,
}: WatchesPanelProps) {
  const [editingId, setEditingId] = useState<string>()
  const [adding, setAdding] = useState(false)
  // A new key gives the entry row an empty editor after each commit.
  const [entryKey, setEntryKey] = useState(0)
  const [menu, setMenu] = useState<{ id: string; position: MenuPosition }>()

  const addRowIndex = watches.length
  const { listProps, rowProps } = useRowNavigation([...watches.map(({ id }) => id), ADD_ROW_KEY])
  const { ref: listRef } = listProps
  const menuWatch = watches.find(({ id }) => id === menu?.id)

  useLayoutEffect(() => {
    // The row of an added watch pushes the open entry row out of a full panel.
    const list = listRef.current
    if (!adding || !list?.parentElement || !list.lastElementChild) return
    scrollIntoContainer(list.parentElement, list.lastElementChild)
  }, [adding, listRef, watches.length])

  function handleWatchKeyDown(event: KeyboardEvent<HTMLElement>, id: string) {
    if (openMenuOnKey(event, (position) => setMenu({ id, position })) || !isFromRow(event)) return
    const key = rowActionKey(event)
    if (key === SHORTCUTS.editValue || key === SHORTCUTS.edit) setEditingId(id)
    else if (key === SHORTCUTS.remove) onRemove(id)
    else return
    event.preventDefault()
  }

  return (
    <>
      <ValueGrid label="Watches" nameColumn="Expression" {...listProps}>
        {watches.map(({ id, expression, evaluation }, index) =>
          id === editingId ? (
            <EditorRow
              key={id}
              {...rowProps(index)}
              label={`Expression ${expression}`}
              value={expression}
              onCommit={(next) => {
                setEditingId(undefined)
                if (next !== expression) onEdit(id, next)
              }}
              onCancel={() => setEditingId(undefined)}
            />
          ) : (
            <ValueRow
              key={id}
              {...rowProps(index)}
              name={expression}
              evaluation={evaluation}
              selected={id === menu?.id}
              onDoubleClick={(event) => {
                if (!isWithinControl(event)) setEditingId(id)
              }}
              onKeyDown={(event) => handleWatchKeyDown(event, id)}
              onContextMenu={(event) =>
                openMenuAtPointer(event, (position) => setMenu({ id, position }))
              }
              action={
                <ActionIconButton
                  place="row"
                  label="Remove"
                  shortcut={SHORTCUTS.remove}
                  onClick={() => onRemove(id)}
                >
                  <CloseRounded sx={{ fontSize: ROW_ICON_SIZE_PX }} />
                </ActionIconButton>
              }
            />
          ),
        )}
        {adding ? (
          <EditorRow
            key={`entry-${entryKey}`}
            {...rowProps(addRowIndex)}
            label="New expression"
            placeholder="Such as $rdi or frame[0]"
            value=""
            onCommit={(expression) => {
              setEntryKey(entryKey + 1)
              onAdd(expression)
            }}
            onCancel={() => setAdding(false)}
          />
        ) : (
          <DenseRow
            key={ADD_ROW_KEY}
            role="row"
            {...rowProps(addRowIndex)}
            rowHeight={DATA_ROW_HEIGHT_PX}
            onClick={() => setAdding(true)}
            onKeyDown={(event) => {
              if (rowActionKey(event) !== 'Enter') return
              event.preventDefault()
              setAdding(true)
            }}
            sx={{ color: 'text.faint', cursor: 'pointer', '&:hover': { color: 'text.secondary' } }}
          >
            <span role="gridcell" aria-colspan={COLUMN_COUNT}>
              Add expression
            </span>
          </DenseRow>
        )}
      </ValueGrid>
      {menu && menuWatch && (
        <ActionMenu
          label={`Actions for ${menuWatch.expression}`}
          anchor={menu.position}
          onClose={() => setMenu(undefined)}
        >
          <ActionMenuItem detail={SHORTCUTS.edit} onClick={() => setEditingId(menu.id)}>
            Edit
          </ActionMenuItem>
          <ActionMenuItem onClick={() => onOpenInMemory(menu.id)}>Open in Memory</ActionMenuItem>
          <ActionMenuItem detail={SHORTCUTS.remove} onClick={() => onRemove(menu.id)}>
            Remove
          </ActionMenuItem>
        </ActionMenu>
      )}
    </>
  )
}

interface EditorRowProps extends RowNavigationProps {
  label: string
  value: string
  placeholder?: string
  /** Receives the expression without surrounding spaces. */
  onCommit: (expression: string) => void
  onCancel: () => void
}

function EditorRow({ label, value, placeholder, onCommit, onCancel, ...props }: EditorRowProps) {
  return (
    <DenseRow role="row" {...props} rowHeight={DATA_ROW_HEIGHT_PX} sx={{ px: 1 }}>
      <Box role="gridcell" aria-colspan={COLUMN_COUNT} sx={{ display: 'flex', flex: 1 }}>
        <InlineEditor
          label={label}
          value={value}
          placeholder={placeholder}
          required="Enter an expression"
          onCommit={onCommit}
          onCancel={onCancel}
          sx={{ flex: 1 }}
        />
      </Box>
    </DenseRow>
  )
}
