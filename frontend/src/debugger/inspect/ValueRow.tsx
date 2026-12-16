import Box from '@mui/material/Box'
import type { ComponentProps, ReactNode } from 'react'
import type { Evaluation } from '../model.ts'
import { ChangeMark, formatPrevious } from '../shared/ChangeMark.tsx'
import { truncating } from '../shared/cutTexts.ts'
import { DATA_ROW_HEIGHT_PX } from '../shared/DenseRow.tsx'
import { DetailRow } from '../shared/DetailRow.tsx'
import { cutText } from '../shared/styles.ts'

/** Makes the name give way completely before the value starts to shrink. */
const NAME_SHRINK_FACTOR = 10_000
const MIN_NAME_WIDTH = '6ch'

interface ValueRowProps extends Omit<ComponentProps<typeof DetailRow>, 'children' | 'details'> {
  name: string
  evaluation: Evaluation
  /** A button that appears while the row is hovered or has the focus. */
  action: ReactNode
}

/** A name on the left and its value on the right. */
export function ValueRow({ name, evaluation, action, ...props }: ValueRowProps) {
  const previous = evaluation.kind === 'value' ? evaluation.previous : undefined

  return (
    <DetailRow
      rowHeight={DATA_ROW_HEIGHT_PX}
      details={previous === undefined ? undefined : [formatPrevious(previous)]}
      {...props}
    >
      <Box
        role="gridcell"
        {...truncating}
        sx={{
          ...cutText,
          flex: `1 ${NAME_SHRINK_FACTOR} auto`,
          minWidth: MIN_NAME_WIDTH,
          color: 'text.secondary',
        }}
      >
        {name}
      </Box>
      <Box role="gridcell" sx={{ display: 'flex', gap: 1, minWidth: 0 }}>
        <EvaluationText evaluation={evaluation} />
      </Box>
      <Box
        role="gridcell"
        sx={{
          display: 'none',
          flex: 'none',
          mr: -0.75,
          '[role="row"]:hover > &, [role="row"]:focus-within > &': { display: 'flex' },
        }}
      >
        {action}
      </Box>
    </DetailRow>
  )
}

function EvaluationText({ evaluation }: { evaluation: Evaluation }) {
  if (evaluation.kind === 'unavailable') {
    return (
      <Box component="span" {...truncating} sx={{ ...cutText, color: 'text.faint' }}>
        {evaluation.reason}
      </Box>
    )
  }

  const { text, previous } = evaluation
  const changed = previous !== undefined
  return (
    <>
      {changed && <ChangeMark previous={previous} />}
      <Box
        component="span"
        {...truncating}
        sx={{ ...cutText, color: changed ? 'warning.main' : 'text.primary' }}
      >
        {text}
      </Box>
    </>
  )
}
