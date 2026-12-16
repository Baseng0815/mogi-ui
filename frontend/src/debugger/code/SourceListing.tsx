import Box from '@mui/material/Box'
import { memo, useRef } from 'react'
import { focusRing } from '../shared/styles.ts'
import { STOP_TONE_COLOR, STOP_TONE_ROW_COLOR, type StopTone } from '../stop.ts'
import { POSITION_BAR_WIDTH_PX } from './codeMetrics.ts'
import { useRevealRow } from './useRevealRow.ts'

const LINE_HEIGHT_PX = 20
const MIN_NUMBER_WIDTH_PX = 47
const NUMBER_PADDING_PX = 12

interface SourceListingProps {
  fileName: string
  lines: readonly string[]
  /** Counts from 1. */
  currentLine?: number
  tone: StopTone
  /** Change it to scroll to the same line again, such as after a stop at the same place. */
  revealRequest?: number
}

/** Shows the source file of the program counter. */
export function SourceListing({
  fileName,
  lines,
  currentLine,
  tone,
  revealRequest = 0,
}: SourceListingProps) {
  const container = useRef<HTMLDivElement>(null)
  useRevealRow(container, currentLine?.toString(), `${fileName} ${revealRequest}`)

  return (
    <Box
      ref={container}
      role="region"
      aria-label={`Source of ${fileName}`}
      tabIndex={0}
      sx={{
        height: '100%',
        overflow: 'auto',
        py: 0.5,
        typography: 'mono',
        lineHeight: `${LINE_HEIGHT_PX}px`,
        '&:focus-visible': focusRing(),
        '& .line': { display: 'flex', minHeight: LINE_HEIGHT_PX, whiteSpace: 'pre' },
        '& .number': {
          flex: 'none',
          boxSizing: 'border-box',
          width: `max(${MIN_NUMBER_WIDTH_PX}px, calc(${String(lines.length).length}ch + ${2 * NUMBER_PADDING_PX}px))`,
          pr: `${NUMBER_PADDING_PX}px`,
          textAlign: 'right',
          color: 'text.faint',
          userSelect: 'none',
        },
        '& .line[aria-current]': {
          bgcolor: STOP_TONE_ROW_COLOR[tone],
          '& .number': {
            color: STOP_TONE_COLOR[tone],
            borderLeft: `${POSITION_BAR_WIDTH_PX}px solid`,
          },
        },
      }}
    >
      <Box sx={{ width: 'max-content', minWidth: '100%' }}>
        {lines.map((text, index) => (
          <SourceLine
            key={index}
            number={index + 1}
            text={text}
            current={index + 1 === currentLine}
          />
        ))}
      </Box>
    </Box>
  )
}

interface SourceLineProps {
  number: number
  text: string
  current: boolean
}

const SourceLine = memo(function SourceLine({ number, text, current }: SourceLineProps) {
  return (
    <div className="line" data-reveal-key={number} aria-current={current ? 'location' : undefined}>
      <span className="number">{number}</span>
      {/* A copied selection would lose an empty line without the line break. */}
      <span>{text || '\n'}</span>
    </div>
  )
})
