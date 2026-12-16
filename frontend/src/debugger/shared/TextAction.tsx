import ButtonBase, { type ButtonBaseProps } from '@mui/material/ButtonBase'
import Tooltip from '@mui/material/Tooltip'
import { withShortcut } from '../shortcuts.ts'

interface TextActionProps extends Omit<ButtonBaseProps, 'disabled' | 'title'> {
  /** Explains the action. */
  hint?: string
  /** Follows the hint in the tooltip. */
  shortcut?: string
  /** Disables the action. The tooltip gives this reason in place of the hint. */
  disabledReason?: string
  /** Looks like a button. Use it for the main action of a row or a form. */
  outlined?: boolean
}

/** A quiet action inside a row or a footer, such as **Edit and retry**. */
export function TextAction({
  hint,
  shortcut,
  disabledReason,
  outlined = false,
  onClick,
  sx,
  ...props
}: TextActionProps) {
  const disabled = disabledReason !== undefined

  return (
    <Tooltip
      describeChild
      title={disabledReason ?? (hint ? withShortcut(hint, shortcut) : (shortcut ?? ''))}
    >
      <ButtonBase
        {...props}
        aria-disabled={disabled}
        disableRipple
        onClick={disabled ? undefined : onClick}
        sx={[
          {
            flex: 'none',
            px: 0.75,
            py: '1px',
            borderRadius: '4px',
            typography: 'body2',
            fontSize: 12,
            lineHeight: 1.35,
            color: 'primary.main',
            '&:hover, &:focus-visible': { bgcolor: 'row.selected' },
            '&[aria-disabled="true"]': {
              color: 'text.faint',
              cursor: 'default',
              bgcolor: 'transparent',
            },
          },
          outlined && {
            px: 1,
            py: 0,
            border: 1,
            borderColor: 'divider',
            fontWeight: 600,
            '&:not([aria-disabled="true"])': { color: 'text.primary' },
          },
          ...(Array.isArray(sx) ? sx : [sx]),
        ]}
      />
    </Tooltip>
  )
}
