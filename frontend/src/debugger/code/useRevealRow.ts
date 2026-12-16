import { type RefObject, useLayoutEffect, useRef } from 'react'
import { useKeptScroll } from '../shared/useKeptScroll.ts'

const REVEALED_ROW_POSITION = 0.35

/**
 * Scrolls the row with `data-reveal-key={rowKey}` into view, once for each `rowKey` and `request`.
 * The row can arrive later than its key, and the panel can be hidden. A row that is already visible
 * does not move, so that stepping keeps the listing still.
 */
export function useRevealRow(
  container: RefObject<HTMLElement | null>,
  rowKey: string | undefined,
  request: string | number = '',
) {
  const revealed = useRef<string>(undefined)

  function reveal() {
    const target = rowKey && `${request} ${rowKey}`
    if (target === revealed.current) return
    // A row that is missing now must scroll when it arrives, even if it was the last revealed one.
    revealed.current = undefined
    const list = container.current
    const row = rowKey && list?.querySelector(`[data-reveal-key="${CSS.escape(rowKey)}"]`)
    // A hidden list has no size, so every row would count as visible.
    if (!list || !row || list.clientHeight === 0) return
    revealed.current = target
    restoreScroll()
    const visible = list.getBoundingClientRect()
    const bounds = row.getBoundingClientRect()
    if (bounds.top < visible.top || bounds.bottom > visible.bottom) {
      list.scrollTop += bounds.top - visible.top - list.clientHeight * REVEALED_ROW_POSITION
    }
  }

  const restoreScroll = useKeptScroll(container, reveal)
  useLayoutEffect(reveal)
}
