import type { KeyboardEvent } from 'react'
import type { GuestAddress, OperandReference } from '../model.ts'
import { isFromRow } from '../shared/rowEvents.ts'
import { rowActionKey } from '../shared/rowKeys.ts'
import { SHORTCUTS } from '../shortcuts.ts'
import { moveBetweenOperands } from './OperandText.tsx'

/** What a user can do with an instruction in every listing. */
export interface InstructionActions {
  onSelect: (address: GuestAddress | undefined) => void
  onToggleBreakpoint: (address: GuestAddress) => void
  onFollow: (reference: OperandReference) => void
  /** Shows all operations at the address. */
  onShowJir: (address: GuestAddress) => void
}

interface InstructionKeys {
  onToggleSelection: () => void
  onToggleBreakpoint: () => void
  onRunToCursor?: () => void
}

/** Handles the keys of the row of an instruction. */
export function handleInstructionKey(event: KeyboardEvent<HTMLElement>, actions: InstructionKeys) {
  const key = rowActionKey(event)
  if (key === SHORTCUTS.toggleBreakpoint) {
    actions.onToggleBreakpoint()
  } else if (key === SHORTCUTS.runToCursor && actions.onRunToCursor) {
    actions.onRunToCursor()
  } else if (key === 'Enter' && isFromRow(event)) {
    actions.onToggleSelection()
  } else {
    moveBetweenOperands(event)
    return
  }
  event.preventDefault()
}
