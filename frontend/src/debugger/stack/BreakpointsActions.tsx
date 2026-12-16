import AddRounded from '@mui/icons-material/AddRounded'
import { ActionIconButton } from '../shared/ActionIconButton.tsx'
import { PanelActions } from '../shared/PanelActions.tsx'

const ADD_ICON_SIZE_PX = 18

export function BreakpointsActions({ onStartAdd }: { onStartAdd: () => void }) {
  return (
    <PanelActions>
      <ActionIconButton place="panel" label="Add breakpoint" onClick={onStartAdd}>
        <AddRounded sx={{ fontSize: ADD_ICON_SIZE_PX }} />
      </ActionIconButton>
    </PanelActions>
  )
}
