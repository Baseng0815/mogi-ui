import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import { focusRing } from './styles.ts'

interface SegmentedControlProps<Value extends string> {
  /** The accessible name. */
  label: string
  value: Value
  options: Readonly<Record<Value, string>>
  /** Draws a frame and fills the current value. A tab bar shows only the color. */
  outlined?: boolean
  onChange: (value: Value) => void
}

const OUTLINED_HEIGHT_PX = 28
const PLAIN_HEIGHT_PX = 24

/** Selects one of a few values that are all visible. */
export function SegmentedControl<Value extends string>({
  label,
  value,
  options,
  outlined = false,
  onChange,
}: SegmentedControlProps<Value>) {
  return (
    <ToggleButtonGroup
      exclusive
      aria-label={label}
      value={value}
      onChange={(_, next: Value | null) => next && onChange(next)}
      sx={{
        flex: 'none',
        '& .MuiToggleButton-root': {
          px: 1,
          py: 0,
          height: outlined ? OUTLINED_HEIGHT_PX : PLAIN_HEIGHT_PX,
          fontSize: 12,
          fontWeight: 400,
          color: 'text.secondary',
          '&.Mui-selected, &.Mui-selected:hover': { fontWeight: 600 },
          '&.Mui-focusVisible': focusRing(),
        },
        ...(outlined ? outlinedStyles : plainStyles),
      }}
    >
      {(Object.keys(options) as Value[]).map((option) => (
        <ToggleButton key={option} value={option} disableRipple>
          {options[option]}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  )
}

const outlinedStyles = {
  '&& .MuiToggleButton-root': {
    borderColor: 'divider',
    '&:first-of-type': { borderRadius: '4px 0 0 4px' },
    '&:last-of-type': { borderRadius: '0 4px 4px 0' },
    '&.Mui-selected, &.Mui-selected:hover': { bgcolor: 'row.selected', color: 'text.primary' },
  },
}

const plainStyles = {
  '&& .MuiToggleButton-root': {
    m: 0,
    border: 0,
    borderRadius: '4px',
    '&:hover': { bgcolor: 'transparent', color: 'text.primary' },
    '&.Mui-selected, &.Mui-selected:hover': { bgcolor: 'transparent', color: 'primary.main' },
  },
}
