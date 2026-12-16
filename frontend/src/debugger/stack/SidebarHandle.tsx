import ButtonBase from '@mui/material/ButtonBase'
import { type MouseEvent, type PointerEvent, useRef, useState } from 'react'
import { ActionMenu, ActionMenuItem } from '../shared/ActionMenu.tsx'
import { focusRing } from '../shared/styles.ts'

const GRIP_WIDTH_PX = 36
const GRIP_HEIGHT_PX = 3
const GRIP_TOP_PX = 3
const HIT_WIDTH_PX = 56
const HIT_HEIGHT_PX = 12
const DRAG_THRESHOLD_PX = 4
const PRIMARY_MOUSE_BUTTON = 0

type Side = 'left' | 'right'

interface SidebarHandleProps {
  /** Where the sidebar is now. */
  side: Side
  /** Gets the first pointer move of a drag. The handle holds the pointer capture. */
  onDragStart: (event: PointerEvent<HTMLElement>) => void
  onMove: (side: Side) => void
}

/** The grip that moves the whole column. Its container needs a `position`. */
export function SidebarHandle({ side, onDragStart, onMove }: SidebarHandleProps) {
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null)
  const press = useRef<{ x: number; y: number }>(undefined)
  const dragged = useRef(false)
  const otherSide = side === 'left' ? 'right' : 'left'

  const startPress = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== PRIMARY_MOUSE_BUTTON) return
    dragged.current = false
    press.current = { x: event.clientX, y: event.clientY }
    // The grip is so low that the pointer leaves it before the drag starts.
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const startDragPastThreshold = (event: PointerEvent<HTMLElement>) => {
    if (!press.current) return
    const distance = Math.hypot(event.clientX - press.current.x, event.clientY - press.current.y)
    if (distance < DRAG_THRESHOLD_PX) return
    press.current = undefined
    dragged.current = true
    onDragStart(event)
  }

  const endPress = () => {
    press.current = undefined
  }

  const openMenu = (event: MouseEvent<HTMLElement>) => {
    event.preventDefault()
    // The browser also reports a click at the end of a drag. A click from the keyboard has no detail.
    if (event.type === 'click' && event.detail > 0 && dragged.current) return
    setMenuAnchor(event.currentTarget)
  }

  return (
    <>
      <ButtonBase
        disableRipple
        aria-label="Move sidebar"
        aria-haspopup="menu"
        aria-expanded={menuAnchor !== null}
        title="Drag to move the sidebar"
        onPointerDown={startPress}
        onPointerMove={startDragPastThreshold}
        onPointerUp={endPress}
        onPointerCancel={endPress}
        onClick={openMenu}
        onContextMenu={openMenu}
        sx={{
          position: 'absolute',
          zIndex: 2,
          top: 0,
          left: '50%',
          width: HIT_WIDTH_PX,
          height: HIT_HEIGHT_PX,
          ml: `-${HIT_WIDTH_PX / 2}px`,
          pt: `${GRIP_TOP_PX}px`,
          alignItems: 'flex-start',
          borderRadius: '4px',
          cursor: 'grab',
          touchAction: 'none',
          '&:active': { cursor: 'grabbing' },
          '&:focus-visible': focusRing('0px'),
          '&::before': {
            content: '""',
            width: GRIP_WIDTH_PX,
            height: GRIP_HEIGHT_PX,
            borderRadius: '2px',
            bgcolor: 'text.faint',
            opacity: 0.55,
          },
          '&:hover::before, &:focus-visible::before': { opacity: 1 },
        }}
      />
      <ActionMenu label="Sidebar" anchor={menuAnchor} onClose={() => setMenuAnchor(null)}>
        <ActionMenuItem onClick={() => onMove(otherSide)}>
          Move sidebar to the {otherSide}
        </ActionMenuItem>
      </ActionMenu>
    </>
  )
}
