import Box from '@mui/material/Box'
import { visuallyHidden } from './styles.ts'

interface ColumnNamesProps {
  names: readonly string[]
  /** The class of a column that the grid can hide, by its name. */
  classNames?: Readonly<Record<string, string>>
}

/**
 * Names the columns of a grid for assistive technology. The data identifies them on the screen.
 * The grid needs a `position`, so that the hidden row scrolls with it.
 */
export function ColumnNames({ names, classNames = {} }: ColumnNamesProps) {
  return (
    <Box role="row" sx={visuallyHidden}>
      {names.map((name) => (
        <span key={name} role="columnheader" className={classNames[name]}>
          {name}
        </span>
      ))}
    </Box>
  )
}
