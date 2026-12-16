/** Which parts are in the overflow menu. The snapshots follow only when moving `secondary` is not enough. */
export type ToolbarOverflow = 'none' | 'secondary' | 'secondary-and-snapshots'

interface PartWidths {
  primary: number
  snapshots: number
  separator: number
  secondary: number
  overflowButton: number
}

export function chooseOverflow(available: number, widths: PartWidths): ToolbarOverflow {
  const required = widths.primary + widths.snapshots
  if (required + widths.separator + widths.secondary <= available) return 'none'
  if (required + widths.overflowButton <= available) return 'secondary'
  return 'secondary-and-snapshots'
}
