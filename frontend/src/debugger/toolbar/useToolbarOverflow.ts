import { type RefObject, useLayoutEffect, useState } from 'react'
import { chooseOverflow, type ToolbarOverflow } from './toolbarOverflow.ts'

interface ToolbarParts {
  bar: RefObject<HTMLElement | null>
  /** Holds everything that never moves. Its `min-content` width is its narrowest readable form. */
  primary: RefObject<HTMLElement | null>
  snapshots: HTMLElement
  secondary: HTMLElement
  separatorWidth: number
  overflowButtonWidth: number
}

/**
 * Measures the bar and its content and chooses the parts to move.
 *
 * It measures only widths that no move changes, so the choice cannot oscillate.
 */
export function useToolbarOverflow({
  bar,
  primary,
  snapshots,
  secondary,
  separatorWidth,
  overflowButtonWidth,
}: ToolbarParts): ToolbarOverflow {
  const [overflow, setOverflow] = useState<ToolbarOverflow>('none')

  useLayoutEffect(() => {
    const barElement = bar.current
    const primaryElement = primary.current
    if (!barElement || !primaryElement) return

    const measure = () => {
      setOverflow(
        chooseOverflow(contentWidth(barElement), {
          primary: minContentWidth(primaryElement),
          snapshots: snapshots.offsetWidth,
          separator: separatorWidth,
          secondary: secondary.offsetWidth,
          overflowButton: overflowButtonWidth,
        }),
      )
    }

    const resizes = new ResizeObserver(measure)
    for (const element of [barElement, snapshots, secondary, ...primaryElement.children]) {
      resizes.observe(element)
    }
    // A new stop can need more room while the cut status keeps its width.
    const changes = new MutationObserver(measure)
    changes.observe(primaryElement, { subtree: true, childList: true, characterData: true })

    return () => {
      resizes.disconnect()
      changes.disconnect()
    }
  }, [bar, primary, snapshots, secondary, separatorWidth, overflowButtonWidth])

  return overflow
}

/** Applies `min-content` for the measurement only. The browser does not paint in between. */
function minContentWidth(element: HTMLElement): number {
  const { flex, width } = element.style
  element.style.flex = 'none'
  element.style.width = 'min-content'
  const result = element.offsetWidth
  element.style.flex = flex
  element.style.width = width
  return result
}

function contentWidth(element: HTMLElement): number {
  const { paddingLeft, paddingRight } = getComputedStyle(element)
  return element.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight)
}
