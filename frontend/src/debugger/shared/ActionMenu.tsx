import CheckRounded from '@mui/icons-material/CheckRounded'
import Box from '@mui/material/Box'
import Divider from '@mui/material/Divider'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Tooltip from '@mui/material/Tooltip'
import { createContext, type ReactNode, useContext, useId } from 'react'
import { flushSync } from 'react-dom'
import type { MenuPosition } from './rowEvents.ts'
import { cutText, focusRing } from './styles.ts'

const MIN_WIDTH_PX = 160
const MAX_WIDTH_PX = 420
const MAX_HEIGHT_PX = 420
const VIEWPORT_MARGIN_PX = 8
const CHECK_SIZE_PX = 16

/**
 * Closes the menu of an item and everything around it, such as the overflow menu of the toolbar. It
 * gives the focus back before the action runs, so that the action can move the focus.
 */
export const CloseMenuContext = createContext<() => void>(() => {})

interface ActionMenuProps {
  /** The accessible name. */
  label: string
  /** The button that opened the menu, or a point in the viewport. The menu is closed without it. */
  anchor: HTMLElement | MenuPosition | null | undefined
  /** The edge of the button that the menu lines up with. */
  align?: 'left' | 'right'
  /** The side of the button on which the menu opens. */
  side?: 'above' | 'below'
  /** Facts above the items. They also describe the menu to a screen reader. */
  information?: ReactNode
  onClose: () => void
  /** `ActionMenuItem`, `ActionMenuDivider` and `ActionMenuNote`. */
  children: ReactNode
}

/** A menu below a button or at the pointer. It closes before the action of an item runs. */
export function ActionMenu({
  label,
  anchor,
  align = 'left',
  side = 'below',
  information,
  onClose,
  children,
}: ActionMenuProps) {
  const informationId = useId()
  const closeSurroundings = useContext(CloseMenuContext)
  // Without an exit transition, no one sees the items change after their action.
  if (!anchor) return null

  const closeAll = () => {
    flushSync(onClose)
    closeSurroundings()
  }

  return (
    <Menu
      open
      onClose={onClose}
      // Some systems send the event when the key that opened this menu is released.
      onContextMenu={(event) => event.preventDefault()}
      {...(anchor instanceof HTMLElement
        ? {
            anchorEl: anchor,
            anchorOrigin: { vertical: side === 'below' ? 'bottom' : 'top', horizontal: align },
            transformOrigin: { vertical: side === 'below' ? 'top' : 'bottom', horizontal: align },
          }
        : { anchorReference: 'anchorPosition', anchorPosition: anchor })}
      marginThreshold={VIEWPORT_MARGIN_PX}
      transitionDuration={0}
      slotProps={{
        paper: {
          sx: {
            minWidth: MIN_WIDTH_PX,
            maxWidth: MAX_WIDTH_PX,
            maxHeight: `min(${MAX_HEIGHT_PX}px, calc(100% - ${2 * VIEWPORT_MARGIN_PX}px))`,
            bgcolor: 'background.raised',
            backgroundImage: 'none',
            border: 1,
            borderColor: 'divider',
            borderRadius: '6px',
          },
        },
        list: {
          'aria-label': label,
          'aria-describedby': information ? informationId : undefined,
          // Otherwise the arrow keys skip disabled items and their reasons.
          disabledItemsFocusable: true,
          sx: { p: 0.5 },
        },
      }}
    >
      <CloseMenuContext value={closeAll}>
        {information && <ActionMenuNote id={informationId}>{information}</ActionMenuNote>}
        {information && <ActionMenuDivider />}
        {children}
      </CloseMenuContext>
    </Menu>
  )
}

/** `menuitemradio` is one of several values, and `menuitemcheckbox` switches a setting. */
type ItemKind =
  | { role?: 'menuitem'; checked?: undefined }
  | { role: 'menuitemradio' | 'menuitemcheckbox'; checked: boolean }

type ActionMenuItemProps = ItemKind & {
  children: ReactNode
  /** Sits at the right edge, such as a shortcut or a name. */
  detail?: ReactNode
  /** Disables the action. The tooltip gives this reason. */
  disabledReason?: string
  /** Runs after the menu closed. A `menuitemradio` runs it only for a new value. */
  onClick: () => void
}

/** An item that stays focusable while disabled, so that its tooltip can say why. */
export function ActionMenuItem({
  children,
  detail,
  disabledReason,
  role = 'menuitem',
  checked,
  onClick,
}: ActionMenuItemProps) {
  const close = useContext(CloseMenuContext)
  const disabled = disabledReason !== undefined

  function closeAndRun() {
    close()
    if (role !== 'menuitemradio' || !checked) onClick()
  }

  return (
    <Tooltip describeChild placement="left" title={disabledReason ?? ''}>
      <MenuItem
        role={role}
        aria-checked={checked}
        // The menu opens with the focus on the current value.
        selected={role === 'menuitemradio' && checked}
        aria-disabled={disabled}
        disableRipple
        onClick={disabled ? undefined : closeAndRun}
        sx={{
          gap: 3,
          minHeight: 'auto',
          px: 1.25,
          py: 0.625,
          borderRadius: '4px',
          fontSize: 13,
          lineHeight: 1.35,
          '&:hover, &.Mui-focusVisible': { bgcolor: 'row.selected' },
          '&.Mui-selected:not(:hover, .Mui-focusVisible)': { bgcolor: 'transparent' },
          '&:focus-visible': focusRing(),
          '&[aria-disabled="true"]': { cursor: 'default' },
          '&[aria-disabled="true"] > *': { opacity: 0.38 },
        }}
      >
        <Box component="span" sx={{ ...cutText, flex: '1 0 auto', maxWidth: '100%' }}>
          {children}
        </Box>
        {detail && (
          <Box component="span" sx={{ ...cutText, fontSize: 12, color: 'text.secondary' }}>
            {detail}
          </Box>
        )}
        {role !== 'menuitem' && (
          <CheckRounded
            aria-hidden
            sx={{
              fontSize: CHECK_SIZE_PX,
              ml: -1.5,
              color: 'primary.main',
              visibility: checked ? undefined : 'hidden',
            }}
          />
        )}
      </MenuItem>
    </Tooltip>
  )
}

/** A line that is not an action, such as a heading or the reason for an empty list. */
export function ActionMenuNote({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <Box
      component="li"
      role="presentation"
      id={id}
      sx={{ px: 1.25, py: 0.625, fontSize: 12, lineHeight: 1.35, color: 'text.secondary' }}
    >
      {children}
    </Box>
  )
}

export function ActionMenuDivider() {
  // The doubled selector wins over the margin that a menu item gives to the divider after it.
  return <Divider component="li" sx={{ '&&&': { my: 0.5 } }} />
}
