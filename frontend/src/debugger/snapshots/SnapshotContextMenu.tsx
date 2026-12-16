import { ActionMenu, ActionMenuItem } from '../shared/ActionMenu.tsx'
import type { MenuPosition } from '../shared/rowEvents.ts'
import { SHORTCUTS } from '../shortcuts.ts'

interface SnapshotContextMenuProps {
  id: string
  position: MenuPosition
  restoreDisabledReason?: string
  onRestore: (id: string) => void
  onRename: (id: string) => void
  onRevealLocation: (id: string) => void
  onDelete: (id: string) => void
  onClose: () => void
}

export function SnapshotContextMenu({
  id,
  position,
  restoreDisabledReason,
  onRestore,
  onRename,
  onRevealLocation,
  onDelete,
  onClose,
}: SnapshotContextMenuProps) {
  return (
    <ActionMenu label={`Actions for ${id}`} anchor={position} onClose={onClose}>
      <ActionMenuItem
        detail={SHORTCUTS.restoreSnapshot}
        disabledReason={restoreDisabledReason}
        onClick={() => onRestore(id)}
      >
        Restore
      </ActionMenuItem>
      <ActionMenuItem detail={SHORTCUTS.edit} onClick={() => onRename(id)}>
        Rename
      </ActionMenuItem>
      <ActionMenuItem onClick={() => onRevealLocation(id)}>Reveal saved PC</ActionMenuItem>
      <ActionMenuItem detail={SHORTCUTS.remove} onClick={() => onDelete(id)}>
        Delete
      </ActionMenuItem>
    </ActionMenu>
  )
}
