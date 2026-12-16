import { type RefCallback, useCallback, useState } from 'react'

/** `sliver` is a cut text with no room for a readable part of it. */
type TextFit = 'whole' | 'cut' | 'sliver'

const SLIVER_WIDTH_PX = 36

/** Reports how much of `text` the element with the returned ref shows before its ellipsis. */
export function useTextFit(text: string): [RefCallback<HTMLElement>, TextFit] {
  const [fit, setFit] = useState<TextFit>('whole')

  const ref = useCallback(
    (element: HTMLElement | null) => {
      if (!element) return
      const observer = new ResizeObserver(() => setFit(measureFit(element)))
      observer.observe(element)
      return () => observer.disconnect()
    },
    // A new text can be cut in a box of the same size. A new observer always reports once.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [text],
  )

  return [ref, fit]
}

function measureFit({ scrollWidth, clientWidth }: HTMLElement): TextFit {
  if (scrollWidth <= clientWidth) return 'whole'
  return clientWidth < SLIVER_WIDTH_PX ? 'sliver' : 'cut'
}
