import Box from '@mui/material/Box'
import type { ReactNode } from 'react'

interface IoPanelProps {
  transcript: ReactNode
  composer: ReactNode
}

/** Gives the transcript the space that the composer leaves, so that the composer stays visible. */
export function IoPanel({ transcript, composer }: IoPanelProps) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <Box sx={{ flex: 1, minHeight: 0 }}>{transcript}</Box>
      <Box sx={{ flex: 'none', borderTop: 1, borderColor: 'divider' }}>{composer}</Box>
    </Box>
  )
}
