import Box, { type BoxProps } from '@mui/material/Box'
import Tooltip from '@mui/material/Tooltip'
import { type MouseEvent, useState } from 'react'
import { isCut } from './cutTexts.ts'
import { cutText } from './styles.ts'

/** A text outside a list that shows itself in a tooltip when it does not fit. */
export function CutText({ children, sx, ...props }: BoxProps<'span'>) {
  const [cut, setCut] = useState(false)

  return (
    <Tooltip title={cut ? children : ''}>
      <Box
        component="span"
        {...props}
        onMouseOver={({ currentTarget }: MouseEvent<HTMLElement>) => setCut(isCut(currentTarget))}
        sx={[
          cutText,
          { display: 'block', whiteSpace: 'nowrap' },
          ...(Array.isArray(sx) ? sx : [sx]),
        ]}
      >
        {children}
      </Box>
    </Tooltip>
  )
}
