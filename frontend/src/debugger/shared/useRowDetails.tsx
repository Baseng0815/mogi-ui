import Box from '@mui/material/Box'
import Tooltip from '@mui/material/Tooltip'
import {
  type FocusEvent,
  type MouseEvent,
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { findCutTexts } from './cutTexts.ts'
import { hasOwnHint, isFromRow } from './rowEvents.ts'
import { useCloseWhenHidden } from './useCloseWhenHidden.ts'

const OPEN_DELAY_MS = 400

interface RowDetailsOptions {
  /** Facts that the row itself does not show. */
  details?: readonly string[]
  /** Keeps the tooltip closed, such as during an edit. */
  disabled?: boolean
}

/**
 * Gives a row one tooltip for everything that it cannot show: the texts marked with `truncating` that
 * do not fit, and `details`. It opens on hover and on keyboard focus, but not over a part of the row
 * with a tooltip of its own.
 *
 * Spread `rowProps` on the row and render `tooltip` beside it. A closed tooltip renders nothing,
 * because a list can hold hundreds of rows.
 */
export function useRowDetails({ details = [], disabled = false }: RowDetailsOptions = {}) {
  const [row, setRow] = useState<HTMLElement>()
  const [cutTexts, setCutTexts] = useState<readonly string[]>([])
  const timer = useRef<number>(undefined)
  const tooltipId = useId()
  const lines = [...cutTexts, ...details]
  const open = row !== undefined && lines.length > 0 && !disabled

  // The values can change while the tooltip is open, such as during a step.
  useLayoutEffect(() => {
    if (!row) return
    const current = findCutTexts(row)
    if (current.join('\n') !== cutTexts.join('\n')) setCutTexts(current)
  })
  useEffect(() => () => window.clearTimeout(timer.current), [])
  useCloseWhenHidden(row !== undefined, () => row, hide)

  function hide() {
    window.clearTimeout(timer.current)
    timer.current = undefined
    setRow(undefined)
  }

  const rowProps = {
    'aria-describedby': open ? tooltipId : undefined,
    onMouseOver: (event: MouseEvent<HTMLElement>) => {
      if (hasOwnHint(event)) {
        hide()
      } else if (!row && timer.current === undefined) {
        const { currentTarget } = event
        timer.current = window.setTimeout(() => setRow(currentTarget), OPEN_DELAY_MS)
      }
    },
    onMouseLeave: hide,
    onFocus: (event: FocusEvent<HTMLElement>) => {
      if (isFromRow(event) && event.currentTarget.matches(':focus-visible')) {
        setRow(event.currentTarget)
      }
    },
    onBlur: hide,
  }

  const tooltip: ReactNode = open && (
    <Tooltip
      open
      id={tooltipId}
      title={lines.map((line, index) => (
        <Box key={index} sx={{ overflowWrap: 'anywhere' }}>
          {line}
        </Box>
      ))}
      slotProps={{ popper: { anchorEl: row } }}
    >
      <span hidden />
    </Tooltip>
  )

  return { rowProps, tooltip, hide }
}
