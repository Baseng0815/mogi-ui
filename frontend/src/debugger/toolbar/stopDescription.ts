import { formatLocation } from '../format.ts'
import type { Stop, StopReason } from '../model.ts'
import { stopDetail, stopLabel } from '../stop.ts'

/** Names the reason for the one line of the toolbar, where a wait reads as an ongoing state. */
export function stopTitle(reason: StopReason): string {
  return reason.kind === 'input-wait' ? 'Waiting for input' : stopLabel(reason)
}

/** The sentence that a screen reader speaks at a stop. */
export function stopAnnouncement({ reason, location }: Stop): string {
  const detail = stopDetail(reason)
  const title = detail ? `${stopTitle(reason)}, ${detail}` : stopTitle(reason)
  return `${title}, at ${formatLocation(location)}`
}
