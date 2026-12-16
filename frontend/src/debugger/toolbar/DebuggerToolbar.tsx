import MoreHorizRounded from '@mui/icons-material/MoreHorizRounded'
import Box from '@mui/material/Box'
import Popover from '@mui/material/Popover'
import { type ReactNode, useCallback, useRef, useState } from 'react'
import { createPortal, flushSync } from 'react-dom'
import { ActionIconButton } from '../shared/ActionIconButton.tsx'
import { CloseMenuContext } from '../shared/ActionMenu.tsx'
import { HiddenPartContext } from './ToolbarButton.tsx'
import { useToolbarOverflow } from './useToolbarOverflow.ts'

const TOOLBAR_HEIGHT_PX = 40
const SEPARATOR_WIDTH_PX = 25
const TIGHT_SEPARATOR_WIDTH_PX = 9
const OVERFLOW_BUTTON_WIDTH_PX = 32
const OVERFLOW_LABEL = 'More actions'

interface DebuggerToolbarProps {
  target: ReactNode
  controls: ReactNode
  status: ReactNode
  /** Moves into the overflow menu last, when the bar cannot show the status otherwise. */
  snapshots: ReactNode
  /** Moves into the overflow menu when the bar is narrow. */
  secondary: ReactNode
}

/** The bar above the workspace. It stays on one line at every width. */
export function DebuggerToolbar({
  target,
  controls,
  status,
  snapshots,
  secondary,
}: DebuggerToolbarProps) {
  const bar = useRef<HTMLElement>(null)
  const primary = useRef<HTMLDivElement>(null)
  // React would remount a part under a new parent and lose its state. The element of the part moves instead.
  const [snapshotsHost] = useState(createHost)
  const [secondaryHost] = useState(createHost)
  const overflow = useToolbarOverflow({
    bar,
    primary,
    snapshots: snapshotsHost,
    secondary: secondaryHost,
    separatorWidth: SEPARATOR_WIDTH_PX,
    overflowButtonWidth: OVERFLOW_BUTTON_WIDTH_PX,
  })
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  // Otherwise the menu would open by itself when the bar becomes narrow again.
  if (overflow === 'none' && anchor) setAnchor(null)

  const open = overflow !== 'none' && Boolean(anchor)
  const tight = overflow === 'secondary-and-snapshots'

  // An action can move the focus to a panel, which the open menu would take back.
  function closeOverflow() {
    if (anchor) flushSync(() => setAnchor(null))
  }

  return (
    <Box
      component="header"
      ref={bar}
      sx={{
        position: 'relative',
        display: 'flex',
        flex: 'none',
        alignItems: 'center',
        boxSizing: 'border-box',
        height: TOOLBAR_HEIGHT_PX,
        pl: 1.5,
        pr: 1,
        overflow: 'hidden',
        whiteSpace: 'nowrap',
        fontSize: 13,
        bgcolor: 'background.paper',
      }}
    >
      <Box ref={primary} sx={{ display: 'flex', flex: 1, alignItems: 'center', minWidth: 0 }}>
        <Slot>{target}</Slot>
        <Separator tight={tight} />
        <Slot>{controls}</Slot>
        <Separator tight={tight} />
        <Slot grow>{status}</Slot>
      </Box>
      {!(tight && open) && <HostSlot host={snapshotsHost} hidden={tight} />}
      {overflow === 'none' && <Separator />}
      {!open && <HostSlot host={secondaryHost} hidden={overflow !== 'none'} />}
      {overflow !== 'none' && (
        <ActionIconButton
          label={OVERFLOW_LABEL}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={(event) => setAnchor(event.currentTarget)}
          sx={{ flex: 'none', width: OVERFLOW_BUTTON_WIDTH_PX }}
        >
          <MoreHorizRounded fontSize="small" />
        </ActionIconButton>
      )}
      <Popover
        open={open}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        // The content returns to the bar at once, so a fade would show an empty box.
        transitionDuration={0}
        slotProps={{
          paper: {
            role: 'dialog',
            'aria-label': OVERFLOW_LABEL,
            sx: { display: 'flex', gap: 0.5, p: 0.75, fontSize: 13, borderRadius: '6px' },
          },
        }}
      >
        {tight && <HostSlot host={snapshotsHost} />}
        <HostSlot host={secondaryHost} />
      </Popover>
      <CloseMenuContext value={closeOverflow}>
        <HiddenPartContext value={tight && !open}>
          {createPortal(snapshots, snapshotsHost)}
        </HiddenPartContext>
        <HiddenPartContext value={overflow !== 'none' && !open}>
          {createPortal(secondary, secondaryHost)}
        </HiddenPartContext>
      </CloseMenuContext>
    </Box>
  )
}

function createHost(): HTMLElement {
  const host = document.createElement('div')
  Object.assign(host.style, {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    width: 'max-content',
  })
  return host
}

/** Takes the host from wherever it was. A hidden slot keeps the width of the host measurable. */
function HostSlot({ host, hidden = false }: { host: HTMLElement; hidden?: boolean }) {
  const hold = useCallback(
    (slot: HTMLElement | null) => {
      slot?.append(host)
    },
    [host],
  )

  return (
    <Box
      ref={hold}
      sx={hidden ? { position: 'absolute', right: 0, visibility: 'hidden' } : { flex: 'none' }}
    />
  )
}

function Slot({ grow = false, children }: { grow?: boolean; children: ReactNode }) {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 0.5,
        ...(grow ? { flex: 1, minWidth: 0, pr: 1, overflowX: 'clip' } : { flex: 'none' }),
      }}
    >
      {children}
    </Box>
  )
}

/** A tight separator shrinks instead of taking a smaller width, which would change the measurement. */
function Separator({ tight = false }: { tight?: boolean }) {
  return (
    <Box
      aria-hidden
      sx={{
        display: 'flex',
        justifyContent: 'center',
        flex: 'none',
        flexShrink: tight ? 1 : 0,
        width: SEPARATOR_WIDTH_PX,
        minWidth: TIGHT_SEPARATOR_WIDTH_PX,
        '&::before': { content: '""', width: '1px', height: 22, bgcolor: 'divider' },
      }}
    />
  )
}
