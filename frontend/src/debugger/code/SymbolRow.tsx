import Box from '@mui/material/Box'
import { memo } from 'react'
import { CODE_ROW_HEIGHT_PX, GUTTER_WIDTH_PX, POSITION_BAR_WIDTH_PX } from './codeMetrics.ts'

/** Separates the instructions of one function from those of the previous one. */
export const SymbolRow = memo(function SymbolRow({ symbol }: { symbol: string }) {
  return (
    <div role="row">
      <Box
        role="rowheader"
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          height: CODE_ROW_HEIGHT_PX,
          pl: `${GUTTER_WIDTH_PX + POSITION_BAR_WIDTH_PX}px`,
          pr: 1.75,
          typography: 'mono',
          fontWeight: 600,
          '&::after': { content: '""', flex: 1, height: '1px', bgcolor: 'divider' },
        }}
      >
        {symbol}
      </Box>
    </div>
  )
})
