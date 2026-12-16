import { ActionMenu, ActionMenuItem } from '../shared/ActionMenu.tsx'
import type { MenuPosition } from '../shared/rowEvents.ts'
import { SHORTCUTS } from '../shortcuts.ts'

interface RegisterMenuProps {
  name: string
  position: MenuPosition
  editDisabledReason?: string
  onClose: () => void
  onEdit: () => void
  onAddWatch: () => void
  onOpenInMemory: () => void
}

export function RegisterMenu({
  name,
  position,
  editDisabledReason,
  onClose,
  onEdit,
  onAddWatch,
  onOpenInMemory,
}: RegisterMenuProps) {
  return (
    <ActionMenu label={`Actions for ${name}`} anchor={position} onClose={onClose}>
      <ActionMenuItem
        detail={SHORTCUTS.editValue}
        disabledReason={editDisabledReason}
        onClick={onEdit}
      >
        Edit value
      </ActionMenuItem>
      <ActionMenuItem onClick={onAddWatch}>Add watch</ActionMenuItem>
      <ActionMenuItem onClick={onOpenInMemory}>Open in Memory</ActionMenuItem>
    </ActionMenu>
  )
}
