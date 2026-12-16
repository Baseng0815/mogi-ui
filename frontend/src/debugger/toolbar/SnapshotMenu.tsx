import LayersOutlined from '@mui/icons-material/LayersOutlined'
import Box from '@mui/material/Box'
import type { Snapshot, SnapshotPosition } from '../model.ts'
import { ActionMenuDivider, ActionMenuItem } from '../shared/ActionMenu.tsx'
import { SHORTCUTS } from '../shortcuts.ts'
import { TOOLBAR_ICON_SIZE_PX } from './ToolbarButton.tsx'
import { ToolbarMenu } from './ToolbarMenu.tsx'

interface SnapshotMenuProps {
  position: SnapshotPosition
  /** The snapshot that `position` names. */
  base: Snapshot
  lastRestored?: Snapshot
  takeDisabledReason?: string
  restoreDisabledReason?: string
  onTake: () => void
  onRestore: (id: string) => void
  onShowSnapshots: () => void
}

/** Says where the live state is in relation to its snapshot and offers the likely restores. */
export function SnapshotMenu({
  position,
  base,
  lastRestored,
  takeDisabledReason,
  restoreDisabledReason,
  onTake,
  onRestore,
  onShowSnapshots,
}: SnapshotMenuProps) {
  const restorable: Snapshot[] = []
  if (position.moved) restorable.push(base)
  if (lastRestored && lastRestored.id !== base.id) restorable.push(lastRestored)

  return (
    <ToolbarMenu
      menuLabel="Snapshots"
      icon={<LayersOutlined sx={{ fontSize: TOOLBAR_ICON_SIZE_PX, color: 'text.secondary' }} />}
      hint={`${position.moved ? 'Changed since' : 'Same state as'} snapshot ${base.id}, ${base.name}`}
      label={
        <Box component="span" sx={{ color: 'text.secondary' }}>
          {position.moved ? 'After' : 'At'}{' '}
          <Box component="span" sx={{ typography: 'mono', color: 'primary.main' }}>
            {base.id}
          </Box>
        </Box>
      }
    >
      <ActionMenuItem
        detail={SHORTCUTS.takeSnapshot}
        disabledReason={takeDisabledReason}
        onClick={onTake}
      >
        Take snapshot
      </ActionMenuItem>
      {restorable.map(({ id, name }) => (
        <ActionMenuItem
          key={id}
          detail={name}
          disabledReason={restoreDisabledReason}
          onClick={() => onRestore(id)}
        >
          Restore{' '}
          <Box component="span" sx={{ typography: 'mono' }}>
            {id}
          </Box>
        </ActionMenuItem>
      ))}
      <ActionMenuDivider />
      <ActionMenuItem onClick={onShowSnapshots}>Show Snapshots</ActionMenuItem>
    </ToolbarMenu>
  )
}
