import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { StopReason } from '../model.ts'
import { stopAnnouncement, stopTitle } from './stopDescription.ts'

const WAIT: StopReason = { kind: 'input-wait', channel: 'stdin', timerPending: false }
const FAULT: StopReason = { kind: 'fault', summary: 'Page fault', detail: 'read at 0x404000' }

test('titles a wait as an ongoing state and other stops by their short name', () => {
  assert.equal(stopTitle(WAIT), 'Waiting for input')
  assert.equal(stopTitle({ kind: 'breakpoint' }), 'Breakpoint')
  assert.equal(stopTitle(FAULT), 'Page fault')
})

test('announces the symbol, or the address when there is no symbol', () => {
  const location = { address: 0x401030n, symbol: 'copy', offset: 0xd }
  assert.equal(
    stopAnnouncement({ reason: FAULT, location }),
    'Page fault, read at 0x404000, at copy+0xd',
  )
  assert.equal(
    stopAnnouncement({ reason: { kind: 'pause' }, location: { address: 0x401030n } }),
    'Paused, at 0x401030',
  )
})
