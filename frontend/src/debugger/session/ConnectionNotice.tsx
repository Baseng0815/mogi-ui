import CloudOffRounded from '@mui/icons-material/CloudOffRounded'
import ErrorOutlineRounded from '@mui/icons-material/ErrorOutlineRounded'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import type { ReactNode } from 'react'
import { CutText } from '../shared/CutText.tsx'
import { TextAction } from '../shared/TextAction.tsx'

const ICON_SIZE_PX = 16

export type ConnectionStatus = 'disconnected' | 'resynchronizing' | 'recovery-failed'

interface ConnectionNoticeProps {
  status: ConnectionStatus
  onRetry: () => void
  onRestartSession: () => void
}

const PRESENTATION: Record<ConnectionStatus, { icon: ReactNode; title: string; detail: string }> = {
  disconnected: {
    icon: <CloudOffRounded sx={{ fontSize: ICON_SIZE_PX, color: 'text.secondary' }} />,
    title: 'Disconnected',
    detail: 'This view is stale and commands are disabled.',
  },
  resynchronizing: {
    icon: <CircularProgress aria-hidden size={14} thickness={5} sx={{ m: '1px' }} />,
    title: 'Resynchronizing…',
    detail: 'This view is stale and commands are disabled until it is current.',
  },
  'recovery-failed': {
    icon: <ErrorOutlineRounded sx={{ fontSize: ICON_SIZE_PX, color: 'error.main' }} />,
    title: 'Recovery failed',
    detail: 'This view is stale and commands stay disabled. Restart the session to go on.',
  },
}

/** One line below the toolbar while the view does not show the state of the session. */
export function ConnectionNotice({ status, onRetry, onRestartSession }: ConnectionNoticeProps) {
  const { icon, title, detail } = PRESENTATION[status]

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        height: 30,
        px: 1.5,
        fontSize: 13,
        whiteSpace: 'nowrap',
        bgcolor: 'background.raised',
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      {icon}
      <CutText role="status" sx={{ color: 'text.secondary' }}>
        <Box component="span" sx={{ mr: 1, fontWeight: 600, color: 'text.primary' }}>
          {title}
        </Box>
        {detail}
      </CutText>
      {/* One element for all states keeps the focus when Retry starts the resynchronization. */}
      <TextAction
        disabledReason={status === 'resynchronizing' ? 'A retry is in progress.' : undefined}
        onClick={status === 'recovery-failed' ? onRestartSession : onRetry}
      >
        {status === 'recovery-failed' ? 'Restart session' : 'Retry'}
      </TextAction>
    </Box>
  )
}
