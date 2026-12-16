import { type RefObject, useLayoutEffect, useState } from 'react'

/** Returns whether the element is at least `minWidth` pixels wide. The viewport does not matter. */
export function useMinWidth(ref: RefObject<HTMLElement | null>, minWidth: number): boolean {
  const [matches, setMatches] = useState(false)

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const measure = () => setMatches(element.offsetWidth >= minWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref, minWidth])

  return matches
}
