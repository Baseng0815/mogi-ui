import Typography, { type TypographyProps } from '@mui/material/Typography'
import { focusRing } from './styles.ts'

/** Says what a panel will show and how to get it. */
export function EmptyState(props: Omit<TypographyProps, 'sx'>) {
  return (
    <Typography
      component="p"
      {...props}
      sx={{
        px: 1.5,
        py: 0.75,
        fontSize: 13,
        color: 'text.faint',
        '&:focus-visible': focusRing(),
      }}
    />
  )
}
