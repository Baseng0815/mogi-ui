import CloseRounded from '@mui/icons-material/CloseRounded'
import Box from '@mui/material/Box'
import ButtonBase from '@mui/material/ButtonBase'
import Tooltip from '@mui/material/Tooltip'
import type { KeyboardEvent } from 'react'
import { BreakpointMarker } from '../code/BreakpointMarker.tsx'
import type { Breakpoint } from '../model.ts'
import { ActionIconButton } from '../shared/ActionIconButton.tsx'
import { truncating } from '../shared/cutTexts.ts'
import { DetailRow } from '../shared/DetailRow.tsx'
import {
  isFromRow,
  type MenuPosition,
  openMenuAtPointer,
  openMenuOnKey,
} from '../shared/rowEvents.ts'
import { rowActionKey } from '../shared/rowKeys.ts'
import { cutText } from '../shared/styles.ts'
import type { RowNavigationProps } from '../shared/useRowNavigation.ts'
import { SHORTCUTS, withShortcut } from '../shortcuts.ts'
import { breakpointLabel } from './breakpointLabel.ts'

export const PENDING_REASON = 'The address is not known yet'

const TOGGLE_SIZE_PX = 20
const REMOVE_ICON_SIZE_PX = 14
const TOGGLE_OVERHANG_PX = 5

interface BreakpointRowProps extends RowNavigationProps {
  breakpoint: Breakpoint
  onToggle: (id: string) => void
  onRemove: (id: string) => void
  onReveal: (id: string) => void
  onOpenMenu: (id: string, position: MenuPosition) => void
}

export function BreakpointRow({
  breakpoint,
  onToggle,
  onRemove,
  onReveal,
  onOpenMenu,
  ...navigation
}: BreakpointRowProps) {
  const { id, enabled, location } = breakpoint
  const { name, address, accessibleName } = breakpointLabel(breakpoint)

  const reveal = () => {
    if (location) onReveal(id)
  }

  const openMenu = (position: MenuPosition) => onOpenMenu(id, position)

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (openMenuOnKey(event, openMenu)) return
    const key = rowActionKey(event)
    if (key === SHORTCUTS.toggleBreakpoint) onToggle(id)
    else if (key === SHORTCUTS.remove) onRemove(id)
    else if (key === SHORTCUTS.reveal && isFromRow(event)) reveal()
    else return
    event.preventDefault()
  }

  return (
    <DetailRow
      {...navigation}
      details={location ? undefined : [PENDING_REASON]}
      aria-label={accessibleName}
      aria-keyshortcuts={`${SHORTCUTS.toggleBreakpoint} ${SHORTCUTS.remove}`}
      onClick={reveal}
      onKeyDown={handleKeyDown}
      onContextMenu={(event) => openMenuAtPointer(event, openMenu)}
      sx={{
        typography: 'mono',
        cursor: 'default',
        '&:not(:hover, :focus-within) .remove': { display: 'none' },
      }}
    >
      <Box role="gridcell" sx={{ display: 'flex', mx: `-${TOGGLE_OVERHANG_PX}px` }}>
        <Tooltip describeChild title={withShortcut(toggleLabel(enabled), SHORTCUTS.toggleBreakpoint)}>
          <ButtonBase
            disableRipple
            tabIndex={-1}
            aria-label={`Breakpoint at ${name}`}
            aria-pressed={enabled}
            onClick={(event) => {
              event.stopPropagation()
              onToggle(id)
            }}
            sx={{ width: TOGGLE_SIZE_PX, height: TOGGLE_SIZE_PX }}
          >
            <BreakpointMarker enabled={enabled} />
          </ButtonBase>
        </Tooltip>
      </Box>
      <Box
        role="gridcell"
        {...truncating}
        sx={{ ...cutText, flex: 1, color: enabled ? 'text.primary' : 'text.secondary' }}
      >
        {name}
      </Box>
      {/* Left of the address, so that the address does not move when the action appears. */}
      <Box role="gridcell" className="remove">
        <ActionIconButton
          label="Remove breakpoint"
          shortcut={SHORTCUTS.remove}
          place="row"
          tabIndex={-1}
          onClick={(event) => {
            event.stopPropagation()
            onRemove(id)
          }}
        >
          <CloseRounded sx={{ fontSize: REMOVE_ICON_SIZE_PX }} />
        </ActionIconButton>
      </Box>
      <Box role="gridcell" sx={{ color: 'text.secondary' }}>
        {location ? address : 'pending'}
      </Box>
    </DetailRow>
  )
}

export function toggleLabel(enabled: boolean): string {
  return enabled ? 'Disable breakpoint' : 'Enable breakpoint'
}
