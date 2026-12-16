import type { StopReason } from './model.ts'

/** The color role of a stop. The live PC, its register and its frame all share it. */
export type StopTone = 'live' | 'waiting' | 'fault'

export const STOP_TONE_COLOR: Record<StopTone, string> = {
  live: 'warning.main',
  waiting: 'primary.main',
  fault: 'error.main',
}

export const STOP_TONE_ROW_COLOR: Record<StopTone, string> = {
  live: 'row.live',
  waiting: 'row.selected',
  fault: 'row.fault',
}

export function stopTone(reason: StopReason): StopTone {
  switch (reason.kind) {
    case 'fault':
      return 'fault'
    case 'input-wait':
      return 'waiting'
    default:
      return 'live'
  }
}

/** Returns what `stopLabel` leaves out: the channel, the faulting access or the exit status. */
export function stopDetail(reason: StopReason): string | undefined {
  switch (reason.kind) {
    case 'input-wait':
      return reason.channel || undefined
    case 'fault':
      return reason.detail || undefined
    case 'exit':
      return reason.status || undefined
    default:
      return undefined
  }
}

/** A short name for lists, such as `Input wait`. */
export function stopLabel(reason: StopReason): string {
  switch (reason.kind) {
    case 'entry':
      return 'Entry'
    case 'breakpoint':
      return 'Breakpoint'
    case 'step':
      return 'Step'
    case 'pause':
      return 'Paused'
    case 'input-wait':
      return 'Input wait'
    case 'fault':
      return reason.summary
    case 'exit':
      return 'Exited'
  }
}
