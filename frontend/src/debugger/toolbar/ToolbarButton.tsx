import KeyboardArrowDownRounded from '@mui/icons-material/KeyboardArrowDownRounded'
import ButtonBase, { type ButtonBaseProps } from '@mui/material/ButtonBase'
import Tooltip from '@mui/material/Tooltip'
import { createContext, type MouseEvent, type ReactNode, useContext, useState } from 'react'
import { CloseMenuContext } from '../shared/ActionMenu.tsx'
import { focusRing } from '../shared/styles.ts'

export const TOOLBAR_ICON_SIZE_PX = 18
const CHEVRON_SIZE_PX = 16

/**
 * Tells the buttons that the toolbar moved them to a hidden place. They get no pointer or focus event
 * then, which would close their tooltip.
 */
export const HiddenPartContext = createContext(false)

interface ToolbarButtonProps extends Omit<ButtonBaseProps, 'disabled' | 'sx' | 'title'> {
  icon?: ReactNode
  /** Explains the button in its tooltip. */
  hint?: string
  /** Adds the chevron that marks a menu. */
  hasMenu?: boolean
}

/** A button with a text label in the toolbar. */
export function ToolbarButton({
  icon,
  hint = '',
  hasMenu = false,
  children,
  onClick,
  ...props
}: ToolbarButtonProps) {
  const closeOverflow = useContext(CloseMenuContext)
  const hidden = useContext(HiddenPartContext)
  const [hintOpen, setHintOpen] = useState(false)
  if (hidden && hintOpen) setHintOpen(false)

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    if (!hasMenu) closeOverflow()
    onClick?.(event)
  }

  return (
    <Tooltip
      describeChild
      title={hint}
      open={hintOpen}
      onOpen={() => setHintOpen(true)}
      onClose={() => setHintOpen(false)}
    >
      <ButtonBase
        {...props}
        disableRipple
        onClick={handleClick}
        sx={{
          flex: 'none',
          gap: '7px',
          height: 28,
          px: 1,
          borderRadius: '4px',
          typography: 'body2',
          fontSize: 13,
          lineHeight: 1.35,
          whiteSpace: 'nowrap',
          '&:hover, &[aria-expanded="true"]': { bgcolor: 'row.selected' },
          '&:focus-visible': focusRing(),
        }}
      >
        {icon}
        {children}
        {hasMenu && <KeyboardArrowDownRounded sx={{ fontSize: CHEVRON_SIZE_PX }} />}
      </ButtonBase>
    </Tooltip>
  )
}
