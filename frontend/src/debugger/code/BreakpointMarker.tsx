import Box from '@mui/material/Box'

const MARKER_SIZE_PX = 10

/** A filled dot for an enabled breakpoint and a hollow dot for a disabled one. */
export function BreakpointMarker({ enabled }: { enabled: boolean }) {
  return (
    <Box
      component="span"
      aria-hidden
      sx={{
        display: 'block',
        flex: 'none',
        boxSizing: 'border-box',
        width: MARKER_SIZE_PX,
        height: MARKER_SIZE_PX,
        borderRadius: '50%',
        border: enabled ? 0 : '1.6px solid',
        borderColor: 'text.faint',
        bgcolor: enabled ? 'error.main' : undefined,
      }}
    />
  )
}
