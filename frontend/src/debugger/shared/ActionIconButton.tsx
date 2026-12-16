import IconButton, { type IconButtonProps } from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import { withShortcut } from '../shortcuts.ts'

/** The toolbar, the right side of a tab bar, and a row of a list. */
const SIZE = {
  toolbar: { width: 32, height: 28 },
  panel: { width: 28, height: 24 },
  row: { width: 20, height: 20 },
} as const

interface ActionIconButtonProps
  extends Omit<IconButtonProps, 'aria-label' | 'disabled' | 'size' | 'title'> {
  /** The accessible name and the tooltip. */
  label: string
  shortcut?: string
  /** Disables the action. The tooltip gives this reason in place of the label. */
  disabledReason?: string
  place?: keyof typeof SIZE
}

/** An icon button that stays focusable while disabled, so that its tooltip can say why. */
export function ActionIconButton({
  label,
  shortcut,
  disabledReason,
  place = 'toolbar',
  onClick,
  sx,
  ...props
}: ActionIconButtonProps) {
  const disabled = disabledReason !== undefined

  return (
    <Tooltip describeChild title={disabledReason ?? withShortcut(label, shortcut)}>
      <IconButton
        size="small"
        {...props}
        aria-label={label}
        aria-disabled={disabled}
        disableRipple={disabled}
        onClick={disabled ? undefined : onClick}
        sx={[
          {
            ...SIZE[place],
            flex: 'none',
            p: 0,
            borderRadius: '4px',
            color: 'text.secondary',
            '&:hover': { bgcolor: 'row.selected', color: 'text.primary' },
            '&[aria-disabled="true"]': {
              opacity: 0.38,
              cursor: 'default',
              bgcolor: 'transparent',
              color: 'text.secondary',
            },
          },
          ...(Array.isArray(sx) ? sx : [sx]),
        ]}
      />
    </Tooltip>
  )
}
