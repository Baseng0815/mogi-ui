import { type MouseEvent, useState } from 'react'

/**
 * Connects a button to its `ActionMenu`. Spread `triggerProps` on the button and `menuProps` on
 * the menu.
 */
export function useMenuAnchor() {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const open = anchor !== null

  return {
    open,
    triggerProps: {
      'aria-haspopup': 'menu',
      'aria-expanded': open,
      onClick: (event: MouseEvent<HTMLElement>) => setAnchor(event.currentTarget),
    } as const,
    menuProps: { anchor, onClose: () => setAnchor(null) },
  }
}
