import { useLayoutEffect, useRef } from 'react'

/**
 * Moves the focus on after a control disappears that its own action closes, such as an editor or
 * **Follow PC**. Call the returned function before the action, with whether the control keeps the
 * focus until then. After a click elsewhere, the focus belongs to the click.
 */
export function useFocusReturn(controlPresent: boolean, focusNext: () => void) {
  const heldFocus = useRef(false)

  useLayoutEffect(() => {
    if (controlPresent || !heldFocus.current) return
    heldFocus.current = false
    if (document.activeElement === document.body) focusNext()
  })

  return (holdsFocus: boolean) => {
    heldFocus.current = holdsFocus
  }
}
