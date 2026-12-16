import Box from '@mui/material/Box'
import type { ReactNode } from 'react'

/** Holds the controls at the right end of a tab bar. It fills the height of the bar. */
export function PanelActions({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        // The last control stays in place when another one opens, closes or changes its width.
        justifyContent: 'flex-end',
        gap: 0.5,
        minWidth: 0,
        maxWidth: '100%',
        height: '100%',
        pr: 0.5,
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </Box>
  )
}
