import type { Breakpoint } from '../model.ts'
import { ActionMenu, ActionMenuItem } from '../shared/ActionMenu.tsx'
import type { MenuPosition } from '../shared/rowEvents.ts'
import { SHORTCUTS } from '../shortcuts.ts'
import { PENDING_REASON, toggleLabel } from './BreakpointRow.tsx'

interface BreakpointMenuProps {
  breakpoint: Breakpoint
  position: MenuPosition
  onToggle: (id: string) => void
  onRemove: (id: string) => void
  onReveal: (id: string) => void
  onClose: () => void
}

export function BreakpointMenu({
  breakpoint,
  position,
  onToggle,
  onRemove,
  onReveal,
  onClose,
}: BreakpointMenuProps) {
  const { id, enabled, location } = breakpoint

  return (
    <ActionMenu label="Breakpoint actions" anchor={position} onClose={onClose}>
      <ActionMenuItem detail={SHORTCUTS.toggleBreakpoint} onClick={() => onToggle(id)}>
        {toggleLabel(enabled)}
      </ActionMenuItem>
      <ActionMenuItem
        detail={SHORTCUTS.reveal}
        disabledReason={location ? undefined : PENDING_REASON}
        onClick={() => onReveal(id)}
      >
        Show in Code
      </ActionMenuItem>
      <ActionMenuItem detail={SHORTCUTS.remove} onClick={() => onRemove(id)}>
        Remove breakpoint
      </ActionMenuItem>
    </ActionMenu>
  )
}
