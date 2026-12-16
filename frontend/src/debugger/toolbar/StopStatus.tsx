import Box from '@mui/material/Box'
import ButtonBase from '@mui/material/ButtonBase'
import Popover from '@mui/material/Popover'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { type ReactNode, useState } from 'react'
import { formatAddress, formatByteCount, formatSymbol } from '../format.ts'
import type { ExecutionState, Stop } from '../model.ts'
import { CutText } from '../shared/CutText.tsx'
import { TextAction } from '../shared/TextAction.tsx'
import { cutText, focusRing, visuallyHidden } from '../shared/styles.ts'
import { STOP_TONE_COLOR, stopDetail, stopTone } from '../stop.ts'
import { stopAnnouncement, stopTitle } from './stopDescription.ts'
import { useTextFit } from './useTextFit.ts'

/** A detail up to this length counts in full when the toolbar decides what to move away. */
const FULL_DETAIL_CHARACTERS = 24
const MIN_DETAIL_CHARACTERS = 5
/** The parts give up their width in this order: the symbol, then the detail and the queue, then the action. */
const SYMBOL_SHRINK_FACTOR = 1e10
const DETAIL_SHRINK_FACTOR = 1e5
const GAP_PX = 14
const POPOVER_MAX_WIDTH_PX = 480

/**
 * Lets a text shrink to nothing without adding to the minimum width of the toolbar.
 * With `overflow` alone, the whole text would count and the toolbar would collapse too early.
 */
const SHRINKING_TEXT = { display: 'grid', gridTemplateColumns: 'minmax(0, max-content)' } as const

interface StopStatusProps {
  state: ExecutionState
  /** Input that the program has not read yet. */
  queuedByteCount?: number
  /** Advances the virtual clock to the pending timer. */
  onSkipToTimer?: () => void
}

/** One line that says why and where the program stopped. While it runs, the last stop stays, dimmed. */
export function StopStatus({ state, queuedByteCount = 0, onSkipToTimer }: StopStatusProps) {
  const running = state.kind === 'running'
  const stop = running ? state.lastStop : state.stop
  const { reason, location } = stop
  const detail = stopDetail(reason)
  const symbol = formatSymbol(location)
  const canSkip = !running && reason.kind === 'input-wait' && reason.timerPending

  return (
    <Box
      sx={{
        position: 'relative',
        display: 'flex',
        alignItems: 'baseline',
        gap: `${GAP_PX}px`,
        minWidth: 0,
        fontSize: 13,
        whiteSpace: 'nowrap',
        color: running ? 'text.faint' : 'text.primary',
      }}
    >
      {/* Empty while running, so that a second stop at the same place is announced again. */}
      <Box component="span" role="status" sx={visuallyHidden}>
        {running ? '' : stopAnnouncement(stop)}
      </Box>
      {running && (
        <Box component="span" sx={visuallyHidden}>
          Running. Last stop:
        </Box>
      )}
      <Box
        component="span"
        sx={{
          flex: 'none',
          fontWeight: 600,
          color: running ? undefined : STOP_TONE_COLOR[stopTone(reason)],
        }}
      >
        {stopTitle(reason)}
      </Box>
      {detail && <StopDetail stop={stop} detail={detail} />}
      <Box component="span" sx={{ flex: 'none', typography: 'mono' }}>
        {formatAddress(location.address)}
      </Box>
      {symbol && <StopSymbol symbol={symbol} dimmed={running} />}
      {queuedByteCount > 0 && (
        <CutText
          sx={{
            flexShrink: DETAIL_SHRINK_FACTOR,
            color: running ? undefined : 'text.secondary',
          }}
        >
          {`${formatByteCount(queuedByteCount)} queued`}
        </CutText>
      )}
      {canSkip && onSkipToTimer && (
        <TextAction
          hint="Skip to timer: advance the virtual clock to the pending timer"
          onClick={onSkipToTimer}
          sx={{ flexShrink: 1, minWidth: '4ch' }}
        >
          <Box component="span" sx={cutText}>
            Skip to timer
          </Box>
        </TextAction>
      )}
    </Box>
  )
}

function StopSymbol({ symbol, dimmed }: { symbol: string; dimmed: boolean }) {
  const [textRef, fit] = useTextFit(symbol)

  return (
    <Tooltip title={fit === 'whole' ? '' : symbol}>
      <Box
        component="span"
        sx={{
          ...SHRINKING_TEXT,
          flexShrink: SYMBOL_SHRINK_FACTOR,
          minWidth: 0,
          // The gap is part of the text, so that a symbol without room leaves no second gap.
          ml: `-${GAP_PX}px`,
          textIndent: GAP_PX,
          typography: 'mono',
          color: dimmed ? undefined : 'text.secondary',
        }}
      >
        <Box
          component="span"
          ref={textRef}
          sx={{ ...cutText, visibility: fit === 'sliver' ? 'hidden' : undefined }}
        >
          {symbol}
        </Box>
      </Box>
    </Tooltip>
  )
}

/** Becomes a button that opens the whole text while the line has no room for it. */
function StopDetail({ stop, detail }: { stop: Stop; detail: string }) {
  const [textRef, fit] = useTextFit(detail)
  const text = (
    <Box component="span" ref={textRef} sx={cutText}>
      {detail}
    </Box>
  )

  return fit === 'whole' ? (
    <Box component="span" sx={detailLayout(stop, detail)}>
      {text}
    </Box>
  ) : (
    <CutDetail stop={stop} detail={detail}>
      {text}
    </CutDetail>
  )
}

interface CutDetailProps {
  stop: Stop
  detail: string
  children: ReactNode
}

function CutDetail({ stop, detail, children }: CutDetailProps) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)

  return (
    <>
      <ButtonBase
        disableRipple
        aria-haspopup="dialog"
        aria-expanded={Boolean(anchor)}
        onClick={event => setAnchor(event.currentTarget)}
        sx={{
          ...detailLayout(stop, detail),
          justifyContent: 'start',
          textAlign: 'start',
          borderRadius: '4px',
          '&:hover, &[aria-expanded="true"]': { bgcolor: 'row.selected' },
          '&:focus-visible': focusRing('2px'),
        }}
      >
        {children}
      </ButtonBase>
      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{
          paper: {
            role: 'dialog',
            'aria-label': 'Stop details',
            sx: { mt: 0.75, px: 1.5, py: 1.25, maxWidth: POPOVER_MAX_WIDTH_PX, borderRadius: '6px' },
          },
        }}
      >
        <Typography
          sx={{ fontSize: 13, fontWeight: 600, color: STOP_TONE_COLOR[stopTone(stop.reason)] }}
        >
          {stopTitle(stop.reason)}
        </Typography>
        <Box
          component="p"
          sx={{ ...detailTypography(stop), m: 0, mt: 0.5, overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }}
        >
          {detail}
        </Box>
      </Popover>
    </>
  )
}

function detailTypography({ reason }: Stop) {
  return reason.kind === 'fault' ? { typography: 'mono' } : { fontSize: 13 }
}

function detailLayout(stop: Stop, detail: string) {
  return {
    ...(detail.length > FULL_DETAIL_CHARACTERS ? SHRINKING_TEXT : { display: 'flex' }),
    ...detailTypography(stop),
    flexShrink: DETAIL_SHRINK_FACTOR,
    minWidth: detail.length > MIN_DETAIL_CHARACTERS ? `${MIN_DETAIL_CHARACTERS}ch` : 'auto',
  }
}
