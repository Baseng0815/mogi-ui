import Box from '@mui/material/Box'
import { useState } from 'react'
import type { Breakpoint } from '../model.ts'
import { ColumnNames } from '../shared/ColumnNames.tsx'
import { EmptyState } from '../shared/EmptyState.tsx'
import type { MenuPosition } from '../shared/rowEvents.ts'
import { panelBody } from '../shared/styles.ts'
import { useFocusReturn } from '../shared/useFocusReturn.ts'
import { useRowNavigation } from '../shared/useRowNavigation.ts'
import { BreakpointEntryRow } from './BreakpointEntryRow.tsx'
import { BreakpointMenu } from './BreakpointMenu.tsx'
import { BreakpointRow } from './BreakpointRow.tsx'

const EMPTY_KEY = 'empty'
const COLUMN_NAMES = ['State', 'Location', 'Actions', 'Address']

interface BreakpointsPanelProps {
  breakpoints: readonly Breakpoint[]
  /** Opens a row for the address or symbol of a new breakpoint. */
  adding: boolean
  /** Why the last `onAdd` failed. The entry row stays open and shows it. */
  addError?: string
  onAdd: (expression: string) => void
  onCancelAdd: () => void
  onToggle: (id: string) => void
  onRemove: (id: string) => void
  onReveal: (id: string) => void
}

export function BreakpointsPanel({
  breakpoints,
  adding,
  addError,
  onAdd,
  onCancelAdd,
  onToggle,
  onRemove,
  onReveal,
}: BreakpointsPanelProps) {
  const empty = breakpoints.length === 0
  // The text of an empty list takes the focus of the last removed row, so that the focus stays in the
  // panel.
  const { listProps, rowProps, focusRow } = useRowNavigation(
    empty ? [EMPTY_KEY] : breakpoints.map(({ id }) => id),
  )
  const [menu, setMenu] = useState<{ id: string; position: MenuPosition }>()
  const menuBreakpoint = breakpoints.find(({ id }) => id === menu?.id)

  // The last row is the new breakpoint.
  const returnFocus = useFocusReturn(adding, () =>
    focusRow(Math.max(breakpoints.length - 1, 0)),
  )

  return (
    <Box sx={panelBody}>
      {empty ? (
        <div {...listProps}>
          {!adding && (
            <EmptyState {...rowProps(0)} tabIndex={-1}>
              Add a breakpoint with the plus button, or click beside an instruction in Code.
            </EmptyState>
          )}
        </div>
      ) : (
        <div {...listProps} role="grid" aria-label="Breakpoints">
          <ColumnNames names={COLUMN_NAMES} />
          {breakpoints.map((breakpoint, index) => (
            <BreakpointRow
              key={breakpoint.id}
              {...rowProps(index)}
              breakpoint={breakpoint}
              onToggle={onToggle}
              onRemove={onRemove}
              onReveal={onReveal}
              onOpenMenu={(id, position) => setMenu({ id, position })}
            />
          ))}
        </div>
      )}
      {adding && (
        <BreakpointEntryRow
          error={addError}
          onAdd={(expression) => {
            returnFocus(true)
            onAdd(expression)
          }}
          onCancel={(reason) => {
            returnFocus(reason === 'escape')
            onCancelAdd()
          }}
        />
      )}
      {menu && menuBreakpoint && (
        <BreakpointMenu
          breakpoint={menuBreakpoint}
          position={menu.position}
          onToggle={onToggle}
          onRemove={onRemove}
          onReveal={onReveal}
          onClose={() => setMenu(undefined)}
        />
      )}
    </Box>
  )
}
