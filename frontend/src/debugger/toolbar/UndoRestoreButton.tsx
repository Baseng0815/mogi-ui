import UndoRounded from '@mui/icons-material/UndoRounded'
import { SHORTCUTS, withShortcut } from '../shortcuts.ts'
import { TOOLBAR_ICON_SIZE_PX, ToolbarButton } from './ToolbarButton.tsx'

interface UndoRestoreButtonProps {
  /** What Undo returns to, such as `Page fault, not saved`. */
  destination: string
  onUndo: () => void
}

/** Takes back the last restore. */
export function UndoRestoreButton({ destination, onUndo }: UndoRestoreButtonProps) {
  return (
    <ToolbarButton
      icon={<UndoRounded sx={{ fontSize: TOOLBAR_ICON_SIZE_PX }} />}
      hint={withShortcut(`Go back to: ${destination}`, SHORTCUTS.undoRestore)}
      onClick={onUndo}
    >
      Undo restore
    </ToolbarButton>
  )
}
