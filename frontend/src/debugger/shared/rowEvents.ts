import type { KeyboardEvent, MouseEvent, SyntheticEvent } from 'react'

/** A point in the viewport at which a context menu opens. */
export interface MenuPosition {
  left: number
  top: number
}

type OpenMenu = (position: MenuPosition) => void

/** Tells the keys and the focus of a row from those of a control inside it. */
export function isFromRow({ target, currentTarget }: SyntheticEvent): boolean {
  return target === currentTarget
}

/** Also covers the tooltip of the control, whose events React passes on to the row. */
export function isWithinControl({ target, currentTarget }: SyntheticEvent): boolean {
  return (
    target instanceof Element &&
    (target.closest('button, input') !== null || !currentTarget.contains(target))
  )
}

/** Tells whether the pointer is over a part of the row that has a tooltip of its own. */
export function hasOwnHint(event: SyntheticEvent): boolean {
  const { target } = event
  return isWithinControl(event) || (target instanceof Element && target.closest('[title]') !== null)
}

/** Opens the menu of a row for the Menu key. Returns whether it was that key. */
export function openMenuOnKey(event: KeyboardEvent<HTMLElement>, open: OpenMenu): boolean {
  if (!isMenuKey(event)) return false
  event.preventDefault()
  open(positionBelow(event.currentTarget))
  return true
}

/** Handles `contextmenu`. The row takes the focus, so that it gets the focus back from the menu. */
export function openMenuAtPointer(event: MouseEvent<HTMLElement>, open: OpenMenu) {
  event.preventDefault()
  event.currentTarget.focus()
  open(positionOf(event))
}

/** Not every browser turns these keys into a `contextmenu` event. */
function isMenuKey({ key, shiftKey }: KeyboardEvent): boolean {
  return key === 'ContextMenu' || (key === 'F10' && shiftKey)
}

/**
 * Returns the pointer position. Some browsers also send `contextmenu` for a key, with a position that
 * can be anywhere. The menu then opens below the row.
 */
function positionOf({ clientX, clientY, currentTarget }: MouseEvent<HTMLElement>): MenuPosition {
  const { left, right, top, bottom } = currentTarget.getBoundingClientRect()
  const isOverRow = clientX >= left && clientX <= right && clientY >= top && clientY <= bottom
  return isOverRow ? { left: clientX, top: clientY } : positionBelow(currentTarget)
}

function positionBelow(row: HTMLElement): MenuPosition {
  const { left, bottom } = row.getBoundingClientRect()
  return { left, top: bottom }
}
