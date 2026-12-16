/** Scroll positions can be fractions, but the sizes are whole numbers. */
const ROUNDING_PX = 1

interface ScrollState {
  scrollTop: number
  scrollHeight: number
  clientHeight: number
}

/**
 * Returns whether the list still follows its end. While it does, only the user scrolls up. The
 * distance to the end alone proves nothing, because output can arrive before the scroll event.
 */
export function followsEnd(following: boolean, previousTop: number, now: ScrollState): boolean {
  if (now.scrollHeight - now.clientHeight - now.scrollTop <= ROUNDING_PX) return true
  return following && now.scrollTop >= previousTop
}
