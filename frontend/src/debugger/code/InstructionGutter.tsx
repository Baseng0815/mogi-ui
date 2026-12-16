import { createSvgIcon } from '@mui/material/utils'
import Box from '@mui/material/Box'
import ButtonBase from '@mui/material/ButtonBase'
import { formatAddress } from '../format.ts'
import type { Breakpoint, GuestAddress } from '../model.ts'
import { STOP_TONE_COLOR, type StopTone } from '../stop.ts'
import { BreakpointMarker } from './BreakpointMarker.tsx'
import { GUTTER_WIDTH_PX } from './codeMetrics.ts'

const ExecutionArrow = createSvgIcon(<path d="M2 9h10V4l10 8-10 8v-5H2z" />, 'ExecutionArrow')

interface InstructionGutterProps {
  address: GuestAddress
  breakpoint?: Breakpoint
  /** Present on the next instruction to run. It colors the arrow. */
  currentTone?: StopTone
  onToggleBreakpoint: (address: GuestAddress) => void
}

/** Holds the breakpoint of an instruction and the arrow at the program counter. */
export function InstructionGutter({
  address,
  breakpoint,
  currentTone,
  onToggleBreakpoint,
}: InstructionGutterProps) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: '5px', width: GUTTER_WIDTH_PX, pl: '7px' }}>
      <ButtonBase
        disableRipple
        tabIndex={-1}
        aria-label={`Breakpoint at ${formatAddress(address)}`}
        aria-pressed={breakpoint?.enabled ?? false}
        onClick={(event) => {
          event.stopPropagation()
          onToggleBreakpoint(address)
        }}
        sx={{
          width: 12,
          height: 18,
          '& > .unset': { opacity: 0 },
          '&:hover > .unset': { opacity: 1 },
        }}
      >
        <span className={breakpoint ? undefined : 'unset'}>
          <BreakpointMarker enabled={breakpoint?.enabled ?? false} />
        </span>
      </ButtonBase>
      {currentTone && (
        <ExecutionArrow
          titleAccess="Next instruction"
          sx={{ fontSize: 15, color: STOP_TONE_COLOR[currentTone] }}
        />
      )}
    </Box>
  )
}
