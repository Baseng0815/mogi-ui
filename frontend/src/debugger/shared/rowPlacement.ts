export type RowKey = string | number | bigint

/** Looks at the last known place first, because the rows rarely move. */
export function indexOfRow(
  rowKeys: readonly RowKey[],
  { key, index }: { key: RowKey; index: number },
): number {
  if (rowKeys[index] === key) return index
  const moved = rowKeys.indexOf(key)
  return moved < 0 ? index : moved
}

export function nextRowIndex(key: string, current: number, last: number): number | undefined {
  switch (key) {
    case 'ArrowDown':
      return Math.min(current + 1, last)
    case 'ArrowUp':
      return Math.max(current - 1, 0)
    case 'Home':
      return 0
    case 'End':
      return last
    default:
      return undefined
  }
}
