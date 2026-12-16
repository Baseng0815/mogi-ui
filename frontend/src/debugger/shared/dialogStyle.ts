import type { SxProps, Theme } from '@mui/material/styles'
import { focusRing } from './styles.ts'

export const dialogPaperSx = {
  border: 1,
  borderColor: 'divider',
  borderRadius: '8px',
} satisfies SxProps<Theme>

export const dialogTitleSx = { px: 2.5, pt: 2, pb: 0.5, fontSize: 16 } satisfies SxProps<Theme>

export const dialogButtonSx = {
  height: 32,
  px: 1.5,
  fontSize: 13,
  borderRadius: '4px',
  '&:focus-visible': focusRing('2px'),
} satisfies SxProps<Theme>
