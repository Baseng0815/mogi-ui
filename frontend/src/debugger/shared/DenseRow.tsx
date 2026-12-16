import Box, { type BoxProps } from '@mui/material/Box'
import { focusRing } from './styles.ts'

const LIST_ROW_HEIGHT_PX = 24
export const DATA_ROW_HEIGHT_PX = 25

interface DenseRowProps extends BoxProps {
  selected?: boolean
  rowHeight?: number
}

/** One line of a list. Give it a role and the props of `useRowNavigation` when the list is navigable. */
export function DenseRow({
  selected = false,
  rowHeight = LIST_ROW_HEIGHT_PX,
  sx,
  ...props
}: DenseRowProps) {
  return (
    <Box
      {...props}
      sx={[
        {
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          height: rowHeight,
          px: 1.5,
          whiteSpace: 'nowrap',
          bgcolor: selected ? 'row.selected' : undefined,
          '&:hover': selected ? undefined : { bgcolor: 'background.raised' },
          '&:focus-visible': focusRing(),
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    />
  )
}
