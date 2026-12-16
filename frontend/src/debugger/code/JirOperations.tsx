import Box from '@mui/material/Box'
import type { JirOperation } from '../model.ts'
import { TextAction } from '../shared/TextAction.tsx'

const TARGET_MIN_WIDTH_PX = 62

interface JirOperationsProps {
  operations: readonly JirOperation[]
  /** Shows only this many operations, then a link with the number of the others. */
  limit: number
  lineHeight: number
  /** The tab index of the row, so that the list keeps one tab stop. */
  tabIndex: number
  onShowAll: () => void
}

/** Lists the operations of one instruction. The tooltip of each line holds the raw form. */
export function JirOperations({
  operations,
  limit,
  lineHeight,
  tabIndex,
  onShowAll,
}: JirOperationsProps) {
  const hiddenCount = Math.max(operations.length - limit, 0)

  return (
    <Box sx={{ typography: 'mono', lineHeight: `${lineHeight}px`, whiteSpace: 'pre' }}>
      {operations.slice(0, limit).map((operation, index) => (
        <Box key={index} title={operation.raw}>
          <Box
            component="span"
            sx={{
              display: 'inline-block',
              minWidth: TARGET_MIN_WIDTH_PX,
              // Keeps a long target apart from the equals sign.
              pr: '1ch',
              color: 'syntax.register',
            }}
          >
            {operation.target}
          </Box>
          = {operation.expression}
        </Box>
      ))}
      {hiddenCount > 0 && (
        <TextAction tabIndex={tabIndex} onClick={onShowAll} sx={{ ml: -0.75 }}>
          {hiddenCount} more in JIR
        </TextAction>
      )}
    </Box>
  )
}
