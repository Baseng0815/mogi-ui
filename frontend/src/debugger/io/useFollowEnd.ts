import { useCallback, useEffect, useLayoutEffect, useRef, type WheelEvent } from 'react'
import { useKeptScroll } from '../shared/useKeptScroll.ts'
import { followsEnd } from './followEnd.ts'

/**
 * Keeps a scroll container at its end while `content` changes or the container changes its size. It
 * stops when the user scrolls up and resumes when the user returns to the end.
 */
export function useFollowEnd(content: unknown) {
  const containerRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const following = useRef(true)
  const lastTop = useRef(0)

  const setFollowing = useCallback((container: HTMLElement, value: boolean) => {
    following.current = value
    // The browser holds the text in place when rows above it go away. While the list follows its
    // end, that would look like a user who scrolls up.
    container.style.overflowAnchor = value ? 'none' : 'auto'
  }, [])

  const stayAtEnd = useCallback(() => {
    const container = containerRef.current
    if (!container || container.clientHeight === 0) return
    restoreScroll()
    // The user can have scrolled since the last event.
    setFollowing(container, followsEnd(following.current, lastTop.current, container))
    // A relative scroll does not stop a smooth scroll that the user has just started.
    if (following.current) container.scrollBy(0, container.scrollHeight)
    lastTop.current = container.scrollTop
  }, [setFollowing])
  const restoreScroll = useKeptScroll(containerRef, stayAtEnd)

  useLayoutEffect(stayAtEnd, [stayAtEnd, content])
  useEffect(() => {
    const observer = new ResizeObserver(stayAtEnd)
    for (const { current } of [containerRef, contentRef]) if (current) observer.observe(current)
    return () => observer.disconnect()
  }, [stayAtEnd])

  function handleScroll() {
    const container = containerRef.current
    if (!container || container.clientHeight === 0) return
    restoreScroll()
    setFollowing(container, followsEnd(following.current, lastTop.current, container))
    lastTop.current = container.scrollTop
  }

  /** Output can arrive between the wheel and the first step of its smooth scroll. */
  function handleWheel({ deltaY }: WheelEvent) {
    const container = containerRef.current
    if (container && deltaY < 0 && container.scrollTop > 0) setFollowing(container, false)
  }

  return { containerRef, contentRef, handleScroll, handleWheel }
}
