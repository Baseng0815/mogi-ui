import { formatAddress } from '../format.ts'
import type { GuestAddress, Instruction, OperandReference } from '../model.ts'
import { ActionMenu, ActionMenuDivider, ActionMenuItem } from '../shared/ActionMenu.tsx'
import type { MenuPosition } from '../shared/rowEvents.ts'
import { SHORTCUTS } from '../shortcuts.ts'

interface InstructionMenuProps {
  instruction: Instruction
  position: MenuPosition
  onToggleBreakpoint: (address: GuestAddress) => void
  onRunToCursor: (address: GuestAddress) => void
  onFollow: (reference: OperandReference) => void
  onClose: () => void
}

export function InstructionMenu({
  instruction,
  position,
  onToggleBreakpoint,
  onRunToCursor,
  onFollow,
  onClose,
}: InstructionMenuProps) {
  const { address } = instruction.location
  const references = instruction.operands.flatMap(({ reference }) => reference ?? [])

  return (
    <ActionMenu
      label={`Actions for ${formatAddress(address)}`}
      anchor={position}
      onClose={onClose}
    >
      <ActionMenuItem detail={SHORTCUTS.runToCursor} onClick={() => onRunToCursor(address)}>
        Run to cursor
      </ActionMenuItem>
      <ActionMenuItem
        detail={SHORTCUTS.toggleBreakpoint}
        onClick={() => onToggleBreakpoint(address)}
      >
        Toggle breakpoint
      </ActionMenuItem>
      {references.length > 0 && <ActionMenuDivider />}
      {references.map((reference, index) => (
        <ActionMenuItem key={index} onClick={() => onFollow(reference)}>
          {reference.kind === 'code'
            ? `Go to ${formatAddress(reference.address)}`
            : `Show ${formatAddress(reference.address)} in Memory`}
        </ActionMenuItem>
      ))}
    </ActionMenu>
  )
}
