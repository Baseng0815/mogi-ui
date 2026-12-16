import MemoryRounded from '@mui/icons-material/MemoryRounded'
import Box from '@mui/material/Box'
import { ActionMenuDivider, ActionMenuItem } from '../shared/ActionMenu.tsx'
import { cutText } from '../shared/styles.ts'
import { ToolbarMenu } from './ToolbarMenu.tsx'

const TARGET_ICON_SIZE_PX = 20
const PROGRAM_NAME_MAX_WIDTH_PX = 200

interface TargetMenuProps {
  programName: string
  architecture: string
  backend: string
  /** The snapshot that **Start over** restores. */
  entrySnapshotId: string
  onStartOver: () => void
  startOverDisabledReason?: string
  onOpenProgram: () => void
  onEndSession: () => void
}

/** Names the program under test and holds the actions on the whole session. */
export function TargetMenu({
  programName,
  architecture,
  backend,
  entrySnapshotId,
  onStartOver,
  startOverDisabledReason,
  onOpenProgram,
  onEndSession,
}: TargetMenuProps) {
  return (
    <ToolbarMenu
      menuLabel="Target"
      icon={<MemoryRounded color="primary" sx={{ fontSize: TARGET_ICON_SIZE_PX }} />}
      hint={`Target: ${programName}`}
      label={
        <Box
          component="span"
          sx={{ ...cutText, maxWidth: PROGRAM_NAME_MAX_WIDTH_PX, fontWeight: 600 }}
        >
          {programName}
        </Box>
      }
      information={`${architecture} · ${backend}`}
    >
      <ActionMenuItem
        detail={`Restore ${entrySnapshotId}`}
        disabledReason={startOverDisabledReason}
        onClick={onStartOver}
      >
        Start over
      </ActionMenuItem>
      <ActionMenuDivider />
      <ActionMenuItem onClick={onOpenProgram}>Open another program…</ActionMenuItem>
      <ActionMenuItem onClick={onEndSession}>End session</ActionMenuItem>
    </ToolbarMenu>
  )
}
