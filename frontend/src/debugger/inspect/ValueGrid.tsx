import Box, { type BoxProps } from '@mui/material/Box'
import { ColumnNames } from '../shared/ColumnNames.tsx'
import { panelBody } from '../shared/styles.ts'

interface ValueGridProps extends BoxProps {
  label: string
  nameColumn: string
}

/** The scrolling body of a panel that consists of `ValueRow`s. */
export function ValueGrid({ label, nameColumn, children, ...props }: ValueGridProps) {
  return (
    <Box sx={panelBody}>
      <Box role="grid" aria-label={label} {...props} sx={{ typography: 'mono' }}>
        <ColumnNames names={[nameColumn, 'Value', 'Actions']} />
        {children}
      </Box>
    </Box>
  )
}
