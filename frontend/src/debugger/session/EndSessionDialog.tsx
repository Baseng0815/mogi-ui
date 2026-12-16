import { ConfirmDialog } from '../shared/ConfirmDialog.tsx'

interface EndSessionDialogProps {
  open: boolean
  programName: string
  snapshotCount: number
  onConfirm: () => void
  onCancel: () => void
}

/** Confirms the end of a session, because its snapshots end with it. */
export function EndSessionDialog({
  open,
  programName,
  snapshotCount,
  onConfirm,
  onCancel,
}: EndSessionDialogProps) {
  return (
    <ConfirmDialog
      open={open}
      title={`End the session of ${programName}?`}
      confirmLabel="End session"
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      <span>
        The program stops{snapshotCount > 0 && ` and ${formatSnapshotCount(snapshotCount)} will be lost`}.
      </span>
    </ConfirmDialog>
  )
}

function formatSnapshotCount(count: number): string {
  return count === 1 ? '1 snapshot' : `${count} snapshots`
}
