import { type RefObject, useCallback, useLayoutEffect, useRef } from 'react'

const PROBE_TAG = 'debugger-attachment-probe'

/** Only a custom element learns that its surroundings came back into the document. */
class AttachmentProbe extends HTMLElement {
  onAttach?: () => void

  connectedCallback() {
    this.onAttach?.()
  }
}

// A hot reload runs this module again, but a tag can have only one definition.
if (!customElements.get(PROBE_TAG)) customElements.define(PROBE_TAG, AttachmentProbe)

/**
 * A layout can take a panel out of the document, for a background tab or on the way to another
 * group. The browser then forgets the scroll position. This restores it before the next paint and
 * then calls `onShown`.
 *
 * Call the returned function before a scroll that can happen in the same action as the return of the
 * panel. It restores the position at once, so that it cannot undo that scroll later.
 */
export function useKeptScroll(
  scroller: RefObject<HTMLElement | null>,
  onShown?: () => void,
): () => void {
  const kept = useRef({ left: 0, top: 0 })
  const lost = useRef(false)
  const latest = useRef(onShown)
  useLayoutEffect(() => {
    latest.current = onShown
  })

  const restore = useCallback(() => {
    const element = scroller.current
    if (!lost.current || !element || element.clientHeight === 0) return
    lost.current = false
    element.scrollTo(kept.current)
  }, [scroller])

  useLayoutEffect(() => {
    const element = scroller.current
    if (!element) return
    lost.current = element.clientHeight === 0

    const remember = () => {
      if (!lost.current) kept.current = { left: element.scrollLeft, top: element.scrollTop }
    }
    const show = () => {
      if (element.clientHeight === 0) {
        lost.current = true
      } else if (lost.current) {
        restore()
        latest.current?.()
      }
    }
    // The observer misses a panel that leaves and returns with the same size in one task.
    const observer = new ResizeObserver(show)
    const probe = document.createElement(PROBE_TAG) as AttachmentProbe
    let frame = 0
    probe.hidden = true
    element.append(probe)
    probe.onAttach = () => {
      lost.current = true
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(show)
    }
    element.addEventListener('scroll', remember, { passive: true })
    observer.observe(element)
    return () => {
      element.removeEventListener('scroll', remember)
      observer.disconnect()
      cancelAnimationFrame(frame)
      probe.remove()
    }
  }, [scroller, restore])

  return restore
}
