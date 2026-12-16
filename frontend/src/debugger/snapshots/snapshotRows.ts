import { formatExcerpt } from '../bytes.ts'
import { formatLocation } from '../format.ts'
import type { Snapshot, SnapshotCause, SnapshotPosition, Stop, UnsavedState } from '../model.ts'
import { stopLabel } from '../stop.ts'

/** Rows cut the text much earlier. The limit keeps a large input file out of the document. */
const MAX_CAUSE_BYTES = 64

export interface SnapshotRowData {
  kind: 'snapshot' | 'unsaved' | 'now'
  /** The snapshot id, or the kind of a row that is not a snapshot. */
  id: string
  name: string
  parentId: string | null
  cause: SnapshotCause
  stop: Stop
  /** The live state is at this row. */
  live: boolean
}

export interface LiveState {
  cause: SnapshotCause
  stop: Stop
}

/** Returns the rows oldest first, which is the order that `layoutBranches` takes. */
export function snapshotRows(
  snapshots: readonly Snapshot[],
  unsaved: UnsavedState | undefined,
  live: LiveState,
  { baseId, moved }: SnapshotPosition,
): SnapshotRowData[] {
  const rows: SnapshotRowData[] = snapshots.map((snapshot) => ({
    ...snapshot,
    kind: 'snapshot',
    live: !moved && snapshot.id === baseId,
  }))
  if (unsaved) {
    rows.push({ ...unsaved, kind: 'unsaved', id: 'unsaved', name: 'Before restore', live: false })
  }
  if (moved) {
    rows.push({ ...live, kind: 'now', id: 'now', name: 'Now', parentId: baseId, live: true })
  }
  return rows
}

/** Tells a row that is new only because the live state changed from one with new content. */
export function sameSnapshotRow(a: SnapshotRowData, b: SnapshotRowData): boolean {
  return (Object.keys(a) as (keyof SnapshotRowData)[]).every((key) => a[key] === b[key])
}

/** Returns what led from the parent to the state, such as `→ \x20MOGI` or `ran to input`. */
export function formatCause(cause: SnapshotCause): string {
  switch (cause.kind) {
    case 'program-start':
      return 'program start'
    case 'input':
      return `→ ${formatExcerpt(cause.data, MAX_CAUSE_BYTES)}`
    case 'input-closed':
      return `closed ${cause.channel}`
    case 'edit':
      return cause.change
    case 'ran':
      return `ran to ${cause.to === 'input' ? 'input' : formatLocation(cause.to)}`
  }
}

/** Returns the reason and the place of a stop, such as `Page fault · copy+0xd`. */
export function formatStop({ reason, location }: Stop): string {
  return `${stopLabel(reason)} · ${formatLocation(location)}`
}
