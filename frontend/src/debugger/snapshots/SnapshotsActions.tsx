import AddRounded from '@mui/icons-material/AddRounded'
import FilterNoneRounded from '@mui/icons-material/FilterNoneRounded'
import WebAssetRounded from '@mui/icons-material/WebAssetRounded'
import { ActionIconButton } from '../shared/ActionIconButton.tsx'
import { PanelActions } from '../shared/PanelActions.tsx'
import { SHORTCUTS } from '../shortcuts.ts'

const ADD_ICON_SIZE_PX = 18
const LAYOUT_ICON_SIZE_PX = 16

interface SnapshotsActionsProps {
  /** The panel is in a window of its own instead of the layout. */
  floating: boolean
  takeDisabledReason?: string
  onTake: () => void
  onFloatingChange: (floating: boolean) => void
}

export function SnapshotsActions({
  floating,
  takeDisabledReason,
  onTake,
  onFloatingChange,
}: SnapshotsActionsProps) {
  return (
    <PanelActions>
      <ActionIconButton
        place="panel"
        label="Take snapshot"
        shortcut={SHORTCUTS.takeSnapshot}
        disabledReason={takeDisabledReason}
        onClick={onTake}
      >
        <AddRounded sx={{ fontSize: ADD_ICON_SIZE_PX }} />
      </ActionIconButton>
      <ActionIconButton
        place="panel"
        label={floating ? 'Dock Snapshots' : 'Float Snapshots'}
        onClick={() => onFloatingChange(!floating)}
      >
        {floating ? (
          // Upside down, the title bar of the window becomes the bottom area of the layout.
          <WebAssetRounded sx={{ fontSize: LAYOUT_ICON_SIZE_PX, transform: 'scaleY(-1)' }} />
        ) : (
          <FilterNoneRounded sx={{ fontSize: LAYOUT_ICON_SIZE_PX }} />
        )}
      </ActionIconButton>
    </PanelActions>
  )
}
