import type { StopRecord } from '../model.ts'

export function newestFirst(records: readonly StopRecord[]): StopRecord[] {
  return [...records].sort((a, b) => b.number - a.number)
}

/** Returns a note such as `took S3` or `restored S2, deleted`. */
export function snapshotNote({ snapshot }: StopRecord): string | undefined {
  if (!snapshot) return undefined
  const verb = snapshot.action === 'taken' ? 'took' : 'restored'
  return `${verb} ${snapshot.id}${snapshot.deleted ? ', deleted' : ''}`
}
