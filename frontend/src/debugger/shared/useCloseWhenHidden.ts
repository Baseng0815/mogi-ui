import { useEffect, useLayoutEffect, useRef } from 'react'

/**
 * Closes a tooltip when its panel leaves the screen. A shortcut can hide a panel without any pointer
 * or focus event, and the tooltip would then stay above the next panel.
 */
export function useCloseWhenHidden(
  open: boolean,
  anchor: () => HTMLElement | null | undefined,
  close: () => void,
) {
  const latest = useRef({ anchor, close })
  useLayoutEffect(() => {
    latest.current = { anchor, close }
  })

  useEffect(() => {
    const element = open && latest.current.anchor()
    if (!element) return
    const observer = new ResizeObserver(() => {
      if (element.offsetHeight === 0) latest.current.close()
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [open])
}
