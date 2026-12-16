import CloseFullscreenRounded from '@mui/icons-material/CloseFullscreenRounded'
import OpenInFullRounded from '@mui/icons-material/OpenInFullRounded'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import type { IDockviewHeaderActionsProps } from 'dockview-react'
import type { ReactNode } from 'react'
import { useGroupMaximization } from './groupMaximization.ts'

const MAXIMIZE_LABEL = 'Maximize (double-click a tab)'
const RESTORE_LABEL = 'Restore the other views (double-click a tab)'

export function MaximizeGroupButton({ api, containerApi }: IDockviewHeaderActionsProps) {
  const { isMaximized, canMaximize } = useGroupMaximization(containerApi, api)

  if (isMaximized) {
    return (
      <HeaderActionArea key="restore">
        <Tooltip title={RESTORE_LABEL}>
          <Button
            size="small"
            color="primary"
            startIcon={<CloseFullscreenRounded sx={{ fontSize: 16 }} />}
            onClick={() => api.exitMaximized()}
            sx={(theme) => ({
              height: 26,
              px: 1.25,
              fontSize: 13,
              bgcolor: theme.alpha(theme.vars.palette.primary.main, 0.1),
              '&:hover': { bgcolor: theme.alpha(theme.vars.palette.primary.main, 0.18) },
            })}
          >
            Restore
          </Button>
        </Tooltip>
      </HeaderActionArea>
    )
  }

  if (!canMaximize) {
    return null
  }

  return (
    <HeaderActionArea key="maximize">
      <Tooltip title={MAXIMIZE_LABEL}>
        <IconButton
          size="small"
          aria-label="Maximize"
          onClick={() => api.maximize()}
          sx={{ color: 'text.secondary' }}
        >
          <OpenInFullRounded sx={{ fontSize: 16 }} />
        </IconButton>
      </Tooltip>
    </HeaderActionArea>
  )
}

function HeaderActionArea({ children }: { children: ReactNode }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', height: '100%', px: 0.75 }}>{children}</Box>
  )
}
