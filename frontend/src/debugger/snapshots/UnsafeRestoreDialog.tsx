import type { Snapshot } from '../model.ts'
import { ConfirmDialog } from '../shared/ConfirmDialog.tsx'

interface UnsafeRestoreDialogProps {
  open: boolean
  target: Snapshot
  /** Why the current state could not be captured. */
  reason: string
  onConfirm: () => void
  onCancel: () => void
}

/** Asks before a restore that cannot be undone, because the capture of the current state failed. */
export function UnsafeRestoreDialog({
  open,
  target,
  reason,
  onConfirm,
  onCancel,
}: UnsafeRestoreDialogProps) {
  return (
    <ConfirmDialog
      open={open}
      title={`Restore ${target.id} and lose the current state?`}
      confirmLabel={`Restore ${target.id} anyway`}
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      <span>MOGI could not save the current state: {reason}</span>
      <span>
        Restoring {target.id} ({target.name}) discards the registers, memory, input and output since
        the last snapshot. You cannot undo this restore.
      </span>
    </ConfirmDialog>
  )
}
