import { type FocusEvent, type KeyboardEvent, useLayoutEffect, useRef, useState } from 'react'
import { indexOfRow, nextRowIndex, type RowKey } from './rowPlacement.ts'

const ROW_KEY_ATTRIBUTE = 'data-row-key'

/**
 * Gives a list one tab stop and moves the focus between its rows with the arrow keys, Home and End.
 * Spread `listProps` on the container and `rowProps(index)` on each row.
 *
 * `rowKeys` identifies the rows, because they can come and go while the list has the focus. The focus
 * stays with its row when the index changes. When React removes the focused element, such as an
 * editor, its row takes the focus. When the row itself is gone, the row in its place does.
 *
 * `initialIndex` is the row that takes the tab stop until the user moves it, usually the selection.
 */
export function useRowNavigation(rowKeys: readonly RowKey[], initialIndex = 0) {
  const listRef = useRef<HTMLDivElement>(null)
  const [focused, setFocused] = useState<{ key: RowKey; index: number }>()
  // Differs from `focused` while the focus moves between two rows.
  const holdsFocus = useRef(false)

  const lastIndex = Math.max(rowKeys.length - 1, 0)
  const focusedIndex = focused && indexOfRow(rowKeys, focused)
  const tabStop = Math.min(Math.max(focusedIndex ?? initialIndex, 0), lastIndex)

  function focusRow(index: number) {
    const key = CSS.escape(String(rowKeys[index]))
    listRef.current?.querySelector<HTMLElement>(`[${ROW_KEY_ATTRIBUTE}="${key}"]`)?.focus()
  }

  useLayoutEffect(() => {
    // React reports no blur for an element that it removes, and the browser then focuses the body.
    // The body also has the focus between two elements, but there the blur came first.
    if (holdsFocus.current && document.activeElement === document.body) focusRow(tabStop)
  })

  const listProps = {
    ref: listRef,
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      if (isEditable(event.target) || event.ctrlKey || event.altKey || event.metaKey) return
      const next = nextRowIndex(event.key, tabStop, lastIndex)
      if (next === undefined) return
      event.preventDefault()
      focusRow(next)
    },
    // One handler for all rows, so that `rowProps` holds only values and the rows can use `memo`.
    onFocus: ({ target }: FocusEvent<HTMLElement>) => {
      const row = target.closest<HTMLElement>(`[${ROW_KEY_ATTRIBUTE}]`)
      if (!row || !listRef.current?.contains(row)) return
      const attribute = row.getAttribute(ROW_KEY_ATTRIBUTE)
      const index = rowKeys.findIndex((key) => String(key) === attribute)
      if (index < 0) return
      holdsFocus.current = true
      setFocused({ key: rowKeys[index], index })
    },
    onBlur: ({ currentTarget, relatedTarget }: FocusEvent<HTMLElement>) => {
      holdsFocus.current = false
      if (!currentTarget.contains(relatedTarget)) setFocused(undefined)
    },
  }

  // The key instead of the index, so that a new first row does not render all others.
  const rowProps = (index: number): RowNavigationProps => ({
    [ROW_KEY_ATTRIBUTE]: String(rowKeys[index]),
    tabIndex: index === tabStop ? 0 : -1,
  })

  return { listProps, rowProps, focusRow }
}

export interface RowNavigationProps {
  [ROW_KEY_ATTRIBUTE]: string
  tabIndex: number
}

function isEditable(target: EventTarget): boolean {
  return target instanceof HTMLElement && target.matches('input, textarea, select')
}
