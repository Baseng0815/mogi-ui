import Box from '@mui/material/Box'
import type { SxProps, Theme } from '@mui/material/styles'

interface ChangeMarkProps {
  /** The value at the previous stop. */
  previous: string
  sx?: SxProps<Theme>
}

/** Marks a value that differs from the previous stop, so that its color is not the only cue. */
export function ChangeMark({ previous, sx }: ChangeMarkProps) {
  return (
    <Box
      component="span"
      role="img"
      aria-label={`Changed, was ${previous}`}
      sx={[{ flex: 'none', color: 'warning.main' }, ...(Array.isArray(sx) ? sx : [sx])]}
    >
      Δ
    </Box>
  )
}

/** The tooltip line for a changed value. */
export function formatPrevious(previous: string): string {
  return `Was ${previous}`
}
