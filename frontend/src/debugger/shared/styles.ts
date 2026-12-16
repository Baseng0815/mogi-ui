/** Styles for text that only assistive technology reads. */
export const visuallyHidden = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
} as const

/**
 * Cuts a text that does not fit. Show the whole text with `truncating` in a row and with `CutText`
 * elsewhere.
 */
export const cutText = { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' } as const

/** The body of a panel fills its parent and scrolls by itself. */
export const panelBody = {
  // Contains the absolutely positioned column names.
  position: 'relative',
  boxSizing: 'border-box',
  height: '100%',
  overflow: 'auto',
  py: 0.5,
} as const

/** A negative offset keeps the ring inside an element that a scrolling parent would cut. */
export function focusRing(offset: '-2px' | '-1px' | '0px' | '1px' | '2px' = '-2px') {
  return { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: offset } as const
}
